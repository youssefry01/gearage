import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { registerSchema } from "@/domain/auth";
import { defaultProtectionSettings } from "@/domain/protection";
import { policies } from "@/domain/rate-limit";
import { db, makeProduct, resetData } from "./helpers";

// A group of robots, each with a connection, a mailbox and a phone of its own, against the real limiter (ADR 0063).
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/server", async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  after: () => undefined,
}));
vi.mock("@/server/security/timing", () => ({
  withMinimumDuration: async <T>(_ms: number, fn: () => Promise<T>) => fn(),
}));
vi.mock("@/server/services/password-policy.service", () => ({
  assessPassword: async () => ({ ok: true, breachCheck: "skipped" }),
}));
vi.mock("@/server/services/after-response", () => ({ dispatchAfterResponse: () => undefined }));

const auth = await import("@/server/services/auth.service");
const cart = await import("@/server/services/cart.service");
const orders = await import("@/server/services/order.service");
const contact = await import("@/server/services/contact.service");
const protection = await import("@/server/services/protection.service");
const staff = await import("@/server/services/admin-protection.service");
const { saveSetting } = await import("@/server/services/admin-store.service");
const { getLimiter, setLimiterForTests } = await import("@/server/security/rate-limit/limiter");

const ROBOTS = Number(process.env.ROBOTS ?? 150);
const NOW = new Date();
const ME = { id: randomUUID(), label: "Owner" };
const protect = (over: object) =>
  saveSetting("protection", { ...defaultProtectionSettings, ...over }, ME);
const issues = (all: PromiseSettledResult<unknown>[]) => [
  ...new Set(
    all.flatMap((r) =>
      r.status === "rejected"
        ? [String(r.reason?.details?.issue ?? r.reason?.details?.reason ?? r.reason)]
        : [],
    ),
  ),
];
async function atOnce<T>(n: number, run: (i: number) => Promise<T>) {
  const out: PromiseSettledResult<T>[] = [];
  for (let i = 0; i < n; i += 10)
    out.push(
      ...(await Promise.allSettled(
        Array.from({ length: Math.min(10, n - i) }, (_, k) => run(i + k)),
      )),
    );
  return out;
}

beforeEach(async () => {
  await resetData();
  await db().rateLimitCounter.deleteMany();
  setLimiterForTests(undefined);
  await protect({});
  await saveSetting("contact", { email: "owner@example.test" }, ME);
});

async function signUp(i: number, email: string) {
  const ip = `10.${i >> 16}.${(i >> 8) & 255}.${i & 255}`;
  expect((await getLimiter().hit(policies.registerIp, ip)).allowed).toBe(true);
  return auth.register(
    registerSchema.parse({
      firstName: "Robot",
      lastName: "Robot",
      email,
      phone: "010 1234 5678",
      password: "correct-horse-battery-91",
      marketingConsent: false,
      acceptTerms: true,
    }),
    "en",
  );
}

describe("a wave of sign-ups", () => {
  it("stops at the store's hourly share, leaves the mail plan alone and tells the owner once", async () => {
    const all = await atOnce(ROBOTS, (i) => signUp(i, `robot${i}@gmail.com`));
    expect(all.filter((r) => r.status === "fulfilled")).toHaveLength(30);
    expect(issues(all)).toEqual(["busy"]);
    expect(await db().user.count()).toBe(30);
    expect(await db().emailOutbox.count({ where: { toEmail: "owner@example.test" } })).toBe(1);
    expect(await db().emailOutbox.count()).toBe(31);
  }, 60_000);

  it("counts one mailbox as one, and all addresses of a private domain together", async () => {
    const dots = ["mona", "m.ona", "mo.na+1", "mon.a+2", "mona+3", "m.o.n.a", "mona+4"];
    const same = await atOnce(7, (i) => signUp(i, `${dots[i]}@gmail.com`));
    expect(same.filter((r) => r.status === "fulfilled")).toHaveLength(5);
    const domain = await atOnce(24, (i) => signUp(100 + i, `x${i}@evil.example`));
    expect(domain.filter((r) => r.status === "fulfilled")).toHaveLength(20);
  }, 60_000);
});

let phones = 0;
async function shopper(over: { phone?: string } = {}) {
  phones += 1;
  const phone = over.phone ?? `+2010${String(10_000_000 + phones)}`;
  const user = await db().user.create({
    data: {
      name: "R R",
      email: `${randomUUID()}@gmail.com`,
      emailVerified: true,
      firstName: "R",
      lastName: "R",
      phone,
      termsAcceptedAt: NOW,
      termsVersion: "t",
      privacyAcceptedAt: NOW,
      privacyVersion: "t",
      createdAt: NOW,
      updatedAt: NOW,
    },
  });
  const address = await db().address.create({
    data: {
      userId: user.id,
      label: "Home",
      recipientName: "R R",
      phone,
      governorate: "cairo",
      city: "C",
      area: "A",
      street: "S",
      building: "1",
      isDefault: true,
      createdAt: NOW,
      updatedAt: NOW,
    },
  });
  return { user, address };
}
async function order(s: Awaited<ReturnType<typeof shopper>>, productId: string, quantity = 1) {
  await cart.addToCart(s.user.id, { productId, quantity, seenPrice: null });
  const seen = await cart.getCartView({
    userId: s.user.id,
    guestLines: [],
    governorate: "cairo",
    promoCode: null,
  });
  return orders.placeCodOrder({
    userId: s.user.id,
    addressId: s.address.id,
    idempotencyKey: randomUUID(),
    acceptedTerms: true,
    paymentMethod: "COD",
    promoCode: null,
    locale: "en",
    expectedTotal: seen.totals.goodsTotal,
  });
}
async function shop(onHand: number, price = 1000_00) {
  const zone = await db().shippingZone.create({
    data: {
      code: "z",
      nameEn: "Z",
      nameAr: "ز",
      fee: 0,
      etaMinDays: 1,
      etaMaxDays: 2,
      createdAt: NOW,
      updatedAt: NOW,
    },
  });
  await db().shippingZoneGovernorate.create({ data: { governorate: "cairo", zoneId: zone.id } });
  return makeProduct({ onHand, price });
}
const left = async (productId: string) =>
  (await db().inventory.findUniqueOrThrow({ where: { productId } })).onHand;

describe("a wave of unpaid orders", () => {
  it("takes a bounded part of the stock, while a known customer still orders", async () => {
    const product = await shop(200);
    const regular = await shopper();
    await order(regular, product.id);
    await db().order.updateMany({ data: { status: "DELIVERED" } });

    const robots = await Promise.all(Array.from({ length: 40 }, () => shopper()));
    const all = await atOnce(40, (i) => order(robots[i]!, product.id, 5));
    expect(all.filter((r) => r.status === "fulfilled")).toHaveLength(15);
    expect(issues(all)).toEqual(["pay_later_busy"]);
    expect(await left(product.id)).toBe(200 - 1 - 15 * 5);
    expect(await db().emailOutbox.count({ where: { template: "attack-notify" } })).toBe(1);
    await order(regular, product.id);
  }, 60_000);

  it("stops entirely when the owner switches to under attack", async () => {
    const product = await shop(50);
    await protect({ underAttack: true });
    const robots = await Promise.all(Array.from({ length: 10 }, () => shopper()));
    const all = await atOnce(10, (i) => order(robots[i]!, product.id, 5));
    expect(issues(all)).toEqual(["prepaid_only"]);
    expect(await left(product.id)).toBe(50);
  });

  it("stops one phone behind many accounts, and a first order above the owner's amount", async () => {
    const product = await shop(50, 20_000_00);
    const robots = await Promise.all(
      Array.from({ length: 6 }, () => shopper({ phone: "+201099999999" })),
    );
    const all = await atOnce(6, (i) => order(robots[i]!, product.id));
    expect(all.filter((r) => r.status === "fulfilled")).toHaveLength(3);
    expect(issues(all)).toEqual(["open_orders"]);
    await expect(order(await shopper(), product.id, 3)).rejects.toMatchObject({
      details: { issue: "first_order_max" },
    });
  });
});

describe("an ordinary customer", () => {
  it("may always pay now, however many orders are still on the way, and is told beforehand", async () => {
    const product = await shop(50);
    const s = await shopper();
    expect(await protection.getPayLater(s.user.id, true)).toEqual({ issue: null, max: 50_000_00 });
    for (let i = 0; i < 3; i++) await order(s, product.id);
    expect(await protection.getPayLater(s.user.id, true)).toMatchObject({ issue: "open_orders" });
    await expect(order(s, product.id)).rejects.toMatchObject({ details: { issue: "open_orders" } });
    const paying = { userId: s.user.id, phone: s.address.phone, blocked: false, cardOffered: true };
    await db().$transaction((tx) =>
      protection.guardOrder(tx, { ...paying, method: "CARD", total: 90_000_00, now: new Date() }),
    );
    await db().order.updateMany({ data: { status: "DELIVERED" } });
    expect(await protection.getPayLater(s.user.id, true)).toEqual({ issue: null, max: null });
  });

  it("can write to the store and get a new password while sign-ups are full", async () => {
    await atOnce(40, (i) => signUp(i, `robot${i}@gmail.com`));
    const before = await db().emailOutbox.count();
    const sent = await contact.sendContactMessage({
      name: "Mona",
      email: "mona@example.test",
      topic: "ORDER",
      body: "Where is my order?",
      locale: "en",
    } as never);
    expect(sent.number).toEqual(expect.any(Number));
    expect(await db().contactMessage.count()).toBe(1);
    expect(await db().emailOutbox.count()).toBe(before);
    const customer = await shopper();
    await auth.requestPasswordReset(customer.user.email, "en");
    expect(await db().emailOutbox.count({ where: { toEmail: customer.user.email } })).toBe(1);
  }, 60_000);

  it("can sign up again soon after the owner raised the limit or the attack is over", async () => {
    await protect({ underAttack: true });
    const during = await atOnce(12, (i) => signUp(i, `a${i}@gmail.com`));
    expect(during.filter((r) => r.status === "fulfilled")).toHaveLength(10);
    await protect({ underAttack: false });
    await expect(signUp(50, "person@gmail.com")).resolves.toMatchObject({ status: "check-email" });
  }, 60_000);
});

describe("cleaning up", () => {
  it("cancels fake orders together, gives the stock back, tells nobody and stops the accounts", async () => {
    const product = await shop(30);
    const robots = await Promise.all(Array.from({ length: 4 }, () => shopper()));
    for (const r of robots) await order(r, product.id, 5);
    const rows = await db().order.findMany({ orderBy: { number: "asc" } });
    await db().order.update({ where: { id: rows[3]!.id }, data: { status: "SHIPPED" } });
    const mails = await db().emailOutbox.count();

    const numbers = rows.map((r) => r.number);
    expect(await staff.cancelFakeOrders(numbers, { block: true }, ME)).toEqual({
      done: 3,
      kept: 1,
    });
    expect(await left(product.id)).toBe(25);
    expect(await db().emailOutbox.count()).toBe(mails);
    expect(await db().auditLog.count({ where: { action: "order.cancelled" } })).toBe(3);
    await expect(order(robots[0]!, product.id)).rejects.toMatchObject({
      details: { issue: "orders_blocked" },
    });
    await staff.setCustomerOrdering(robots[0]!.user.id, true, ME);
    await order(robots[0]!, product.id);
    expect(await staff.cancelFakeOrders(numbers, { block: true }, ME)).toEqual({
      done: 0,
      kept: 4,
    });
  });

  it("never cancels a paid order this way, and never stops staff", async () => {
    const product = await shop(5);
    const s = await shopper();
    const { number } = await order(s, product.id);
    await db().order.updateMany({ data: { paymentStatus: "PAID" } });
    expect(await staff.cancelFakeOrders([number], { block: true }, ME)).toEqual({
      done: 0,
      kept: 1,
    });
    await db().user.update({ where: { id: s.user.id }, data: { role: "STAFF" } });
    await expect(staff.setCustomerOrdering(s.user.id, false, ME)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});
