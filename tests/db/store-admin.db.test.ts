import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { legalTemplates } from "@/config/legal-templates";
import type { StaffActor } from "@/domain/staff";
import { contactSchema, promoSchema, zoneSchema } from "@/domain/store-content";
import { db, expectDbError, makeProduct, poolOrderId, resetData, seedOrderPool } from "./helpers";

// What staff edit besides orders and products (ADR 0047): promo codes, shipping, legal texts, contact and newsletter.
vi.mock("@/server/security/rate-limit/limiter", () => ({
  getLimiter: () => ({
    hit: async () => ({ allowed: true, retryAfterSec: 60, unavailable: false }),
  }),
}));
vi.mock("@/server/services/after-response", () => ({ dispatchAfterResponse: () => undefined }));
const store = await import("@/server/services/admin-store.service");
const legal = await import("@/server/services/legal.service");
const contact = await import("@/server/services/contact.service");
const people = await import("@/server/services/admin-people.service");
const content = await import("@/server/services/content.service");
const builder = await import("@/server/services/builder.service");
const { saveSerials, listAdminOrders } = await import("@/server/services/admin-order.service");
const { sendLowStockDigest } = await import("@/server/services/admin-stock.service");
const { updateProfile } = await import("@/server/services/account.service");

const NOW = new Date("2026-12-28T10:00:00Z");
const day = (n: number) => new Date(NOW.getTime() + n * 86_400_000);
let actor: StaffActor;

async function person(createdAt = NOW, email = `${randomUUID().slice(0, 8)}@example.test`) {
  return db().user.create({
    data: {
      name: "Sara Ali",
      email,
      emailVerified: true,
      firstName: "Sara",
      lastName: "Ali",
      phone: "+201012345678",
      termsAcceptedAt: createdAt,
      termsVersion: "t",
      privacyAcceptedAt: createdAt,
      privacyVersion: "t",
      createdAt,
      updatedAt: createdAt,
    },
  });
}
beforeEach(async () => {
  await resetData();
  legal.clearLegalCache();
  actor = { id: (await person()).id, label: "Sara Ali" };
});
const actions = async () =>
  (await db().auditLog.findMany({ orderBy: { createdAt: "asc" } })).map((a) => a.action);

describe("promo codes", () => {
  const input = (over: object = {}) =>
    promoSchema.parse({
      id: null,
      code: "save10",
      description: "Launch",
      kind: "PERCENT",
      percent: "10",
      amount: "",
      minOrder: "500",
      maxDiscount: "200",
      startsAt: "2026-12-01T00:00",
      expiresAt: "",
      usageLimit: "",
      perUserLimit: "1",
      isActive: true,
      categoryIds: [],
      ...over,
    });
  it("saves a code in its stored form, refuses a second one with the same name, and logs it", async () => {
    await store.savePromo(input(), actor, NOW);
    const [p] = await store.listPromos();
    expect(p).toMatchObject({
      code: "SAVE10",
      value: 1000,
      minOrder: 500_00,
      maxDiscount: 200_00,
      uses: 0,
      perUserLimit: 1,
    });
    await expect(store.savePromo(input({ code: " Save10 " }), actor, NOW)).rejects.toMatchObject({
      details: { field: "code", issue: "taken" },
    });
    expect(await actions()).toEqual(["promo.created"]);
  });
  it("fixes the value of a used code but still lets it be switched off", async () => {
    await seedOrderPool(2);
    await store.savePromo(input(), actor, NOW);
    const { id } = (await store.listPromos())[0]!;
    await db().promoRedemption.create({
      data: {
        promoCodeId: id,
        orderId: poolOrderId(),
        amount: 50_00,
        redeemedAt: NOW,
      },
    });
    await expect(store.savePromo(input({ id, percent: "20" }), actor, NOW)).rejects.toMatchObject({
      details: { issue: "promo_used" },
    });
    await store.savePromo(input({ id, isActive: false }), actor, NOW);
    expect((await store.listPromos())[0]).toMatchObject({
      isActive: false,
      uses: 1,
      given: 50_00,
      value: 1000,
    });
  });
});

describe("shipping", () => {
  const zone = (over: object = {}) =>
    zoneSchema.parse({
      id: null,
      nameEn: "Greater Cairo",
      nameAr: "القاهرة الكبرى",
      fee: "60",
      etaMinDays: "1",
      etaMaxDays: "3",
      isActive: true,
      governorates: ["cairo", "giza"],
      ...over,
    });
  it("moves a governorate to the zone it is chosen in and reports the ones left out", async () => {
    await store.saveZone(zone(), actor, NOW);
    await store.saveZone(zone({ nameEn: "Giza", governorates: ["giza"], fee: "70.5" }), actor, NOW);
    const { zones, uncovered } = await store.getShippingAdmin();
    expect(zones.map((z) => [z.code, z.fee, z.governorates])).toEqual([
      ["greater-cairo", 60_00, ["cairo"]],
      ["giza", 70_50, ["giza"]],
    ]);
    expect(uncovered).toHaveLength(25);
  });
});

describe("legal texts", () => {
  const draft = (over: object = {}) => ({
    type: "TERMS" as const,
    bodyEn: "## One\nHello {brand}",
    bodyAr: "## واحد\nأهلا",
    summaryEn: "",
    summaryAr: "",
    material: false,
    ...over,
  });
  it("shows the built-in draft until a version is published, then that version, which nobody can change", async () => {
    expect(await legal.getPublicLegal("TERMS", "en", NOW)).toMatchObject({
      draft: true,
      version: null,
    });
    await legal.saveLegalDraft(draft(), actor, NOW);
    expect((await legal.getPublicLegal("TERMS", "en", NOW)).draft).toBe(true);
    await legal.publishLegal("TERMS", NOW, actor, NOW);
    const live = await legal.getPublicLegal("TERMS", "en", NOW);
    expect(live).toMatchObject({ draft: false, version: 1 });
    expect(live.body).not.toContain("{brand}");
    const row = await db().legalVersion.findFirstOrThrow();
    await expectDbError(
      db().legalVersion.update({ where: { id: row.id }, data: { bodyEn: "x" } }),
      /./,
    );
    await expectDbError(db().legalVersion.delete({ where: { id: row.id } }), /./);
    expect(await actions()).toEqual(["legal.draft_saved", "legal.published"]);
  });
  it("needs a summary for every change and two weeks' notice for an important one", async () => {
    await expect(legal.publishLegal("TERMS", NOW, actor, NOW)).rejects.toMatchObject({
      details: { issue: "no_draft" },
    });
    await legal.saveLegalDraft(draft(), actor, NOW);
    await legal.publishLegal("TERMS", NOW, actor, NOW);
    await legal.saveLegalDraft(draft({ bodyEn: "New", material: true }), actor, day(1));
    await expect(legal.publishLegal("TERMS", day(30), actor, day(1))).rejects.toMatchObject({
      details: { issue: "summary_required" },
    });
    await legal.saveLegalDraft(
      draft({ bodyEn: "New", material: true, summaryEn: "Fees", summaryAr: "رسوم" }),
      actor,
      day(1),
    );
    await expect(legal.publishLegal("TERMS", day(5), actor, day(1))).rejects.toMatchObject({
      details: { issue: "notice_period" },
    });
    await legal.publishLegal("TERMS", day(20), actor, day(1));
    expect(await legal.getPublicLegal("TERMS", "ar", day(2))).toMatchObject({
      version: 1,
      next: { summary: "رسوم" },
    });
    expect(await legal.getPublicLegal("TERMS", "en", day(21))).toMatchObject({
      version: 2,
      body: "New",
      next: null,
    });
  });
  it("asks everyone who joined earlier to agree again to every new version, important or not", async () => {
    vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
    try {
      const at = (date: Date) => {
        vi.setSystemTime(date);
        legal.clearLegalCache();
      };
      const early = await person(day(-10));
      const pending = () => legal.pendingAcceptance(early.id);
      const profile = {
        firstName: "Mona",
        lastName: "Ali",
        phone: "01012345678",
        dateOfBirth: "",
        gender: "",
      } as unknown as Parameters<typeof updateProfile>[1];
      expect(await pending()).toEqual([]);

      // The first published version replaces the draft they signed up under.
      await legal.saveLegalDraft(draft(), actor, NOW);
      await legal.publishLegal("TERMS", NOW, actor, NOW);
      at(NOW);
      expect(await pending()).toEqual(["TERMS"]);
      await expect(updateProfile(early.id, profile)).rejects.toMatchObject({
        details: { issue: "terms_update" },
      });
      await legal.recordAcceptance(early.id, "PROMPT");
      await legal.recordAcceptance(early.id, "PROMPT");
      expect(await pending()).toEqual([]);

      // A small change, in force at once, needs a new agreement too. Cookie texts only inform.
      const change = { bodyEn: "New", summaryEn: "Wording", summaryAr: "صياغة" };
      await legal.saveLegalDraft(draft(change), actor, day(1));
      await legal.publishLegal("TERMS", day(1), actor, day(1));
      await legal.saveLegalDraft({ ...draft(), type: "COOKIES" }, actor, day(1));
      await legal.publishLegal("COOKIES", day(1), actor, day(1));
      at(day(1));
      expect(await pending()).toEqual(["TERMS"]);
      expect(await legal.pendingAcceptance((await person(day(2))).id)).toEqual([]);
      await legal.recordAcceptance(early.id, "CHECKOUT");
      expect(await pending()).toEqual([]);

      // An important one is announced first and asks only once it applies.
      await legal.saveLegalDraft(
        draft({ ...change, bodyEn: "Newer", material: true }),
        actor,
        day(3),
      );
      await legal.publishLegal("TERMS", day(20), actor, day(3));
      expect(await legal.sendLegalNotices(day(4))).toBe(3);
      expect(await legal.sendLegalNotices(day(5))).toBe(0);
      at(day(5));
      expect(await pending()).toEqual([]);
      at(day(21));
      expect(await pending()).toEqual(["TERMS"]);

      const proofs = await db().legalAcceptance.findMany({
        where: { userId: early.id },
        orderBy: { acceptedAt: "asc" },
        include: { version: true },
      });
      expect(proofs.map((p) => [p.version.version, p.source])).toEqual([
        [1, "PROMPT"],
        [2, "CHECKOUT"],
      ]);
      for (const p of proofs) expect(p.contentHash).toBe(p.version.contentHash);
    } finally {
      vi.useRealTimers();
    }
  });
  it("ships a draft for every document in both languages", () => {
    for (const t of Object.values(legalTemplates))
      for (const body of [t.bodyEn, t.bodyAr]) expect(body.length).toBeGreaterThan(200);
  });
});

describe("contact and newsletter", () => {
  const message = (over: object = {}) =>
    contactSchema.parse({
      name: "Omar",
      email: " Omar@Example.test ",
      topic: "ORDER",
      orderNumber: "1001",
      body: "Where is my order?",
      locale: "ar",
      website: "",
      ...over,
    });
  it("stores a message and answers the sender; a robot gets nothing", async () => {
    const { number } = await contact.sendContactMessage(message(), NOW);
    expect(await contact.sendContactMessage(message({ website: "http://spam" }), NOW)).toEqual({
      number: null,
    });
    const { rows } = await people.listMessages({});
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      number,
      email: "omar@example.test",
      status: "NEW",
      orderNumber: 1001,
    });
    expect(
      await db().emailOutbox.findMany({ where: { template: "contact-received" } }),
    ).toHaveLength(1);
    await people.updateMessage(number!, { status: "CLOSED", staffNote: "Called" }, actor, NOW);
    expect((await people.listMessages({})).rows).toEqual([]);
    expect((await people.listMessages({ status: "CLOSED" })).rows).toHaveLength(1);
  });
  it("adds an address only after its owner confirms, and lets them leave", async () => {
    await contact.subscribe("Mona@Example.test", "ar", NOW);
    expect((await people.listSubscribers({})).total).toBe(0);
    const mail = await db().emailOutbox.findFirstOrThrow({
      where: { template: "newsletter-confirm" },
    });
    const token = /#token=([\w-]+)/.exec(JSON.stringify(mail.payload))![1]!;
    expect(JSON.stringify(await db().newsletterSubscriber.findMany())).not.toContain(token);
    await expect(
      contact.useNewsletterToken("wrong-token-wrong", "confirm", NOW),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await contact.useNewsletterToken(token, "confirm", NOW);
    await contact.subscribe("mona@example.test", "ar", NOW);
    expect(await db().emailOutbox.count({ where: { template: "newsletter-confirm" } })).toBe(1);
    expect(await people.exportSubscribers(actor, NOW)).toContain("mona@example.test");
    await contact.useNewsletterToken(token, "unsubscribe", NOW);
    expect(await people.exportSubscribers(actor, NOW)).not.toContain("mona@example.test");
    expect(await actions()).toEqual(["newsletter.exported", "newsletter.exported"]);
    await contact.pruneContactData(day(366));
    expect(await db().newsletterSubscriber.count()).toBe(0);
  });
});

describe("questions", () => {
  it("shows the built-in answers until staff take them over", async () => {
    const before = await content.listPublicFaq();
    await content.adoptDefaultFaq(actor, NOW);
    await content.adoptDefaultFaq(actor, NOW);
    expect(await content.listFaq()).toHaveLength(before.length);
    const first = (await content.listFaq())[0]!;
    await content.saveFaq(
      {
        id: first.id,
        topic: first.topic,
        questionEn: first.questionEn,
        questionAr: first.questionAr,
        answerEn: first.answerEn,
        answerAr: first.answerAr,
        sortOrder: 0,
        isActive: false,
        showOnProducts: first.showOnProducts,
      },
      actor,
      NOW,
    );
    expect(await content.listPublicFaq()).toHaveLength(before.length - 1);
  });

  it("puts the ticked ones on product pages, and gift cards show only their own", async () => {
    const shown = async (gift: number) =>
      (await content.listProductFaq(gift)).map((f) => f.questionEn);
    const builtIn = [await shown(0), await shown(1)];
    await content.adoptDefaultFaq(actor, NOW);
    expect([(await shown(0)).toSorted(), (await shown(1)).toSorted()]).toEqual(
      builtIn.map((list) => list.toSorted()),
    );
    const add = (topic: "PRODUCTS" | "GIFT_CARDS", question: string, onProducts: boolean) =>
      content.saveFaq(
        {
          id: null,
          topic,
          questionEn: question,
          questionAr: question,
          answerEn: "Yes.",
          answerAr: "نعم.",
          sortOrder: 0,
          isActive: true,
          showOnProducts: onProducts,
        },
        actor,
        NOW,
      );
    await add("PRODUCTS", "Ticked?", true);
    await add("PRODUCTS", "Not ticked?", false);
    await add("GIFT_CARDS", "About a card?", true);
    const [goods, cards] = [await shown(0), await shown(1)];
    expect(goods).toContain("Ticked?");
    expect(cards).toContain("About a card?");
    expect([...goods, ...cards]).not.toContain("Not ticked?");
    expect(goods.filter((q) => cards.includes(q))).toEqual([]);
  });
});

describe("PC Builder", () => {
  it("lists buyable parts of a role first and sends only the specs it checks", async () => {
    await makeProduct({ slug: "cpu-sold-out", price: 10_00, onHand: 0, specs: { socket: "AM5" } });
    await makeProduct({
      slug: "cpu-dear",
      price: 900_00,
      onHand: 5,
      specs: { socket: "AM5", tdp_w: 65, cores: 8 },
    });
    await makeProduct({
      slug: "cpu-cheap",
      price: 500_00,
      onHand: 5,
      categoryPath: "components/cpus/intel",
      specs: { socket: "LGA1700", tdp_w: 60 },
    });
    await makeProduct({ slug: "cpu-hidden", status: "DRAFT", onHand: 5 });
    await makeProduct({ slug: "fan", categoryPath: "components/cooling/case-fans", onHand: 5 });
    const cpus = await builder.listParts("cpu");
    expect(cpus.map((p) => p.slug)).toEqual(["cpu-cheap", "cpu-dear", "cpu-sold-out"]);
    expect(cpus[1]!.specs).toEqual({ socket: "AM5", tdp_w: 65 });
    expect(await builder.listParts("cooler")).toEqual([]);
    const build = await builder.getBuild({
      cpu: [{ slug: "cpu-dear", quantity: 1 }],
      gpu: [{ slug: "cpu-cheap", quantity: 1 }],
      ram: [{ slug: "nope", quantity: 1 }],
    });
    expect(build.parts.map((p) => p.slug)).toEqual(["cpu-dear"]);
    expect(build.missing).toBe(2);
  });
});

describe("the low stock email", () => {
  it("goes to the store once, and again only when another product runs low", async () => {
    await store.saveSetting("contact", { email: "store@example.test" }, actor, NOW);
    const sent = () => db().emailOutbox.count({ where: { template: "low-stock" } });
    await makeProduct({ onHand: 50 });
    await sendLowStockDigest(NOW);
    expect(await sent()).toBe(0);
    await makeProduct({ onHand: 1 });
    await sendLowStockDigest(NOW);
    await sendLowStockDigest(day(1));
    expect(await sent()).toBe(1);
    await makeProduct({ onHand: 2 });
    await sendLowStockDigest(day(2));
    expect(await sent()).toBe(2);
  });
});

describe("serial numbers", () => {
  it("are kept per unit, found by search, and refused when wrong or already sent", async () => {
    await seedOrderPool(2);
    const [a, b] = await db().order.findMany({
      orderBy: { number: "asc" },
      include: { items: { include: { components: true } } },
    });
    const partOf = (o: typeof a) => o!.items[0]!.components[0]!;
    await saveSerials(a!.number, partOf(a).id, "sn-0001", actor, NOW);
    expect((await listAdminOrders({ q: "SN-0001" })).rows.map((r) => r.number)).toEqual([
      a!.number,
    ]);
    const refused = (text: string, number = b!.number, id = partOf(b).id) =>
      saveSerials(number, id, text, actor, NOW).then(
        () => "saved",
        (e: { details?: { issue?: string }; code?: string }) => e.details?.issue ?? e.code,
      );
    expect(await refused("SN-0001")).toBe("serial_used");
    expect(await refused("SN-2\nSN-3")).toBe("serial_too_many");
    expect(await refused("SN-0002", a!.number)).toBe("NOT_FOUND"); // a part of another order
    expect(await refused("SN-0002")).toBe("saved");
    await saveSerials(a!.number, partOf(a).id, "", actor, NOW); // cleared: the unit went back
    expect(await refused("SN-0001")).toBe("saved");
    expect(await actions()).toEqual(Array(4).fill("order.serials_saved"));
  });
});
