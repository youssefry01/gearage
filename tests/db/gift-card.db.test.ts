import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GatewayEvent } from "@/domain/payment";
import { PAYMENT_SETTINGS_KEY } from "@/domain/payment-settings";
import { GIFT_SETTINGS_KEY } from "@/domain/gift-settings";
import { db, expectDbError, makeProduct, onHandOf, resetData } from "./helpers";

// Real PostgreSQL: the codes, the money and the stock must agree whatever happens (ADR 0059).
vi.mock("@/server/security/rate-limit/limiter", () => ({
  getLimiter: () => ({
    hit: async () => ({ allowed: true, retryAfterSec: 60, unavailable: false }),
  }),
}));
vi.mock("@/server/services/after-response", () => ({ dispatchAfterResponse: () => undefined }));

const cart = await import("@/server/services/cart.service");
const orders = await import("@/server/services/order.service");
const payments = await import("@/server/services/payment.service");
const codes = await import("@/server/services/gift-code.service");
const staff = await import("@/server/services/gift-code-staff.service");
const { confirmTransfer } = await import("@/server/services/transfer.service");
const returns = await import("@/server/services/return-staff.service");
const { getReturnView, requestReturn } = await import("@/server/services/return.service");
const { loadLedger } = await import("@/server/repositories/return.repository");
const { balanceOf } = await import("@/server/services/return-ledger");

// The real time: the database frees a hold by its own clock.
const NOW = new Date();
const at = (seconds: number) => new Date(NOW.getTime() + seconds * 1000);
const clock = (seconds = 0) => ({ now: () => at(seconds) });
const ACTOR = { id: randomUUID(), label: "Owner" };
let n = 0;

async function makeUser() {
  n += 1;
  return db().user.create({
    data: {
      name: "Mona Hassan",
      email: `gift${n}-${randomUUID().slice(0, 6)}@example.test`,
      emailVerified: true,
      firstName: "Mona",
      lastName: "Hassan",
      phone: "+201012345678",
      termsAcceptedAt: NOW,
      termsVersion: "test",
      privacyAcceptedAt: NOW,
      privacyVersion: "test",
      createdAt: NOW,
      updatedAt: NOW,
    },
  });
}

/** A gift card with `count` codes: `C<n>-1-XXXX`, `C<n>-2-XXXX`... in the order they will be sold. */
async function makeCard(count: number, price = 500_00) {
  n += 1;
  const p = await makeProduct({ type: "GIFT_CARD", price, categoryPath: "gift-cards" });
  const list = Array.from({ length: count }, (_, i) => `C${n}-${i + 1}-SECRETCODE`);
  if (count > 0)
    expect(
      await staff.uploadCodes({ productId: p.id, text: list.join("\n"), batch: "B" }, ACTOR, NOW),
    ).toEqual({ ok: true, added: count });
  return { ...p, list };
}

const setting = (key: string, value: object) =>
  db().storeSetting.upsert({ where: { key }, create: { key, value }, update: { value } });
const withTransfers = () =>
  setting(PAYMENT_SETTINGS_KEY, {
    transfer: true,
    transferNote: { en: "Send to 010", ar: "حوّل إلى 010" },
    transferHours: 5,
  });

async function place(
  userId: string,
  card: { id: string },
  qty: number,
  method: "CARD" | "TRANSFER" = "CARD",
  over: object = {},
) {
  await cart.addToCart(userId, { productId: card.id, quantity: qty, seenPrice: null });
  const view = await cart.getCartView({ userId, guestLines: [], governorate: null, kind: "codes" });
  const input = {
    userId,
    kind: "codes" as const,
    addressId: null,
    promoCode: null,
    expectedTotal: view.totals.goodsTotal,
    idempotencyKey: randomUUID(),
    locale: "en" as const,
    acceptedTerms: true,
    acceptedCodeTerms: true,
    ...over,
  };
  return method === "CARD"
    ? orders.placeCardOrder({ ...input, paymentMethod: "CARD" }, clock())
    : orders.placeTransferOrder({ ...input, paymentMethod: "TRANSFER" }, clock());
}

async function pay(userId: string, orderId: string, seconds = 20) {
  const started = await payments.startCardPayment(userId, orderId, clock(10));
  const p = await db().payment.findUniqueOrThrow({ where: { id: started.paymentId } });
  const event: GatewayEvent = {
    provider: "mock",
    eventId: `tx-${p.id}:SUCCEEDED`,
    kind: "SUCCEEDED",
    providerRef: p.providerRef!,
    merchantReference: p.id,
    transactionId: `tx-${p.id}`,
    amount: p.amount,
    currency: "EGP",
  };
  return { event, result: await payments.applyGatewayEvent(event, clock(seconds)) };
}

const order = (id: string) => db().order.findUniqueOrThrow({ where: { id } });
const codeRows = (productId: string) =>
  db().giftCode.findMany({ where: { productId }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] });
const mails = (template: string) => db().emailOutbox.findMany({ where: { template } });
const idsOf = async (userId: string, orderId: string) =>
  [...(await codes.getOrderCodes(userId, orderId)).values()].flat().map((c) => c.id);

async function buy(count = 2, stock = 3) {
  const [user, card] = [await makeUser(), await makeCard(stock)];
  const placed = await place(user.id, card, count);
  await pay(user.id, placed.orderId);
  return { user, card, orderId: placed.orderId, ids: await idsOf(user.id, placed.orderId) };
}

beforeEach(resetData);

describe("uploading codes", () => {
  it("stores them encrypted, counts them as stock and never writes one down in the clear", async () => {
    const card = await makeCard(3);
    expect(await onHandOf(card.id)).toBe(3);
    const rows = await codeRows(card.id);
    expect(rows.map((r) => r.reference).sort()).toEqual(["B-1", "B-2", "B-3"]);
    const everything = JSON.stringify([rows, await db().auditLog.findMany()]);
    expect(everything).not.toContain("SECRET");
    expect(new Set(rows.map((r) => r.sealed)).size).toBe(3);
  });

  it("refuses a code or a reference it already has, and then stores nothing of the list", async () => {
    const card = await makeCard(2);
    const other = await makeCard(0);
    const again = { productId: other.id, text: `NEW1-CODE,x\n\n${card.list[0]},y`, batch: "Z" };
    expect(await staff.uploadCodes(again, ACTOR, NOW)).toEqual({
      ok: false,
      problems: [{ line: 3, issue: "known_code" }],
    });
    expect(await onHandOf(other.id)).toBe(0);
    expect(
      await staff.uploadCodes({ productId: card.id, text: "FRESH-1,B-1", batch: "Z" }, ACTOR, NOW),
    ).toEqual({ ok: false, problems: [{ line: 1, issue: "known_reference" }] });
    expect(await onHandOf(card.id)).toBe(2);
  });

  it("stores one of two uploads of the same list sent at the same moment", async () => {
    const card = await makeCard(0);
    const send = (batch: string) =>
      staff.uploadCodes(
        { productId: card.id, text: "SAME-CODE-1\nSAME-CODE-2", batch },
        ACTOR,
        NOW,
      );
    const done = await Promise.all([send("a"), send("b")]);
    expect(done.filter((d) => d.ok)).toHaveLength(1);
    expect(await onHandOf(card.id)).toBe(2);
  });

  it("only takes codes for gift cards", async () => {
    const part = await makeProduct();
    await expect(
      staff.uploadCodes({ productId: part.id, text: "ABCDE", batch: "x" }, ACTOR, NOW),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("paying by card", () => {
  it("gives the oldest codes to the order, delivers it and says so by email without a code", async () => {
    const { user, card, orderId, ids } = await buy(2, 3);
    expect(await order(orderId)).toMatchObject({
      digital: true,
      status: "DELIVERED",
      paymentStatus: "PAID",
      shipName: null,
      shippingFee: 0,
      total: 1000_00,
    });
    expect(ids).toHaveLength(2);
    expect(await onHandOf(card.id)).toBe(1);
    const shown = await Promise.all(ids.map((id) => codes.revealCode(user.id, id, at(60))));
    expect(shown.map((s) => s.code)).toEqual(card.list.slice(0, 2));
    const [mail] = await mails("codes-ready");
    expect(mail?.toEmail).toBe(user.email);
    expect(JSON.stringify(mail)).not.toContain("SECRET");
    expect(await mails("order-placed")).toHaveLength(0);
    expect(await db().invoice.count({ where: { orderId } })).toBe(1);
  });

  it("changes nothing when the gateway reports the same payment twice", async () => {
    const [user, card] = [await makeUser(), await makeCard(3)];
    const placed = await place(user.id, card, 1);
    const { event } = await pay(user.id, placed.orderId);
    expect(await payments.applyGatewayEvent(event, clock(30))).toEqual({ outcome: "duplicate" });
    expect(await idsOf(user.id, placed.orderId)).toHaveLength(1);
    expect(await onHandOf(card.id)).toBe(2);
  });

  it("holds the codes while paying, and frees them when nobody pays", async () => {
    const [a, b, card] = [await makeUser(), await makeUser(), await makeCard(2)];
    const placed = await place(a.id, card, 2);
    await expect(
      cart.addToCart(b.id, { productId: card.id, quantity: 1, seenPrice: null }),
    ).rejects.toMatchObject({ details: { issue: "out_of_stock" } });
    await orders.expireUnpaidCardOrders(clock(3 * 3600));
    expect((await order(placed.orderId)).status).toBe("CANCELLED");
    expect((await codeRows(card.id)).every((c) => c.status === "AVAILABLE")).toBe(true);
  });

  it("never gives one code to two buyers who pay at the same moment", async () => {
    const card = await makeCard(6);
    const users = await Promise.all(Array.from({ length: 6 }, makeUser));
    const placed = await Promise.all(users.map((u) => place(u.id, card, 1)));
    await Promise.all(users.map((u, i) => pay(u.id, placed[i]!.orderId)));
    const sold = await codeRows(card.id);
    expect(new Set(sold.map((c) => c.orderItemId)).size).toBe(6);
    expect(await onHandOf(card.id)).toBe(0);
  });
});

describe("what a shopper may do", () => {
  it("needs the terms for codes, a way to pay in advance, and stays under the daily limit", async () => {
    const [user, card] = [await makeUser(), await makeCard(9)];
    await expect(
      place(user.id, card, 1, "CARD", { acceptedCodeTerms: false }),
    ).rejects.toMatchObject({ details: { issue: "code_terms_not_accepted" } });
    await expect(place(user.id, card, 0 + 1, "TRANSFER")).rejects.toMatchObject({
      details: { issue: "method_unavailable" },
    });
    await expect(
      orders.placeCodOrder(
        {
          userId: user.id,
          kind: "codes",
          addressId: null,
          promoCode: null,
          expectedTotal: 1,
          idempotencyKey: randomUUID(),
          locale: "en",
          acceptedTerms: true,
          acceptedCodeTerms: true,
          paymentMethod: "COD",
        },
        clock(),
      ),
    ).rejects.toMatchObject({ details: { issue: "method_unavailable" } });
    await setting(GIFT_SETTINGS_KEY, { dailyLimit: 2 });
    await db().cartItem.deleteMany();
    await place(user.id, card, 2);
    await expect(place(user.id, card, 1)).rejects.toMatchObject({
      details: { issue: "code_limit", limit: 2 },
    });
  });

  it("orders only the gift cards of a mixed cart and leaves the parts in it", async () => {
    const [user, card, part] = [
      await makeUser(),
      await makeCard(2),
      await makeProduct({ onHand: 4 }),
    ];
    await cart.addToCart(user.id, { productId: part.id, quantity: 2, seenPrice: null });
    const placed = await place(user.id, card, 1);
    const view = await cart.getCartView({ userId: user.id, guestLines: [], governorate: null });
    expect(view.lines.map((l) => l.productId)).toEqual([part.id]);
    expect(view.kinds).toEqual({ goods: 2, codes: 0 });
    expect(await db().orderItem.count({ where: { orderId: placed.orderId } })).toBe(1);
  });

  it("sees codes only in their own delivered order, and every look is counted", async () => {
    const { user, ids, orderId } = await buy(1);
    const stranger = await makeUser();
    await expect(codes.revealCode(stranger.id, ids[0]!)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect((await codes.getOrderCodes(stranger.id, orderId)).size).toBe(0);
    const first = await codes.revealCode(user.id, ids[0]!, at(60));
    const second = await codes.revealCode(user.id, ids[0]!, at(90));
    expect(second).toEqual(first);
    expect(await db().giftCode.findUnique({ where: { id: ids[0]! } })).toMatchObject({
      viewCount: 2,
      firstViewedAt: at(60),
    });
  });

  it("cannot cancel or return an order whose codes were delivered", async () => {
    const { user, orderId } = await buy(1);
    await expect(orders.cancelOrderByCustomer(user.id, orderId)).rejects.toMatchObject({
      details: { issue: "not_cancellable" },
    });
    expect((await getReturnView(user.id, orderId, clock(60))).reasons).toEqual([]);
    const component = await db().orderItemComponent.findFirstOrThrow({
      where: { orderItem: { orderId } },
    });
    await expect(
      requestReturn(
        {
          userId: user.id,
          orderId,
          reason: "CHANGE_OF_MIND",
          note: null,
          selection: [{ componentId: component.id, quantity: 1 }],
          idempotencyKey: randomUUID(),
          locale: "en",
        },
        clock(60),
      ),
    ).rejects.toMatchObject({ details: { issue: "not_returnable" } });
    await expect(
      returns.advanceOrder((await order(orderId)).number, "CONFIRMED", { actor: ACTOR }),
    ).rejects.toMatchObject({ details: { issue: "order_state" } });
  });
});

describe("transfers confirmed by staff", () => {
  it("waits with the codes held, tells the buyer where to pay, and delivers when the money is confirmed", async () => {
    await withTransfers();
    const [user, card] = [await makeUser(), await makeCard(2)];
    const placed = await place(user.id, card, 2, "TRANSFER");
    expect(await order(placed.orderId)).toMatchObject({
      status: "PENDING",
      paymentStatus: "AWAITING",
      payBefore: at(5 * 3600),
    });
    expect(JSON.stringify(await mails("transfer-waiting"))).toContain("Send to 010");
    await confirmTransfer(placed.number, "ipn-998877", ACTOR, at(3600));
    expect(await order(placed.orderId)).toMatchObject({
      status: "DELIVERED",
      paymentStatus: "PAID",
    });
    expect(await idsOf(user.id, placed.orderId)).toHaveLength(2);
    await expect(confirmTransfer(placed.number, "ipn-2", ACTOR, at(3700))).rejects.toMatchObject({
      details: { issue: "order_state" },
    });
  });

  it("lets one transfer pay for one order only", async () => {
    await withTransfers();
    const [user, card] = [await makeUser(), await makeCard(4)];
    const a = await place(user.id, card, 1, "TRANSFER");
    const b = await place(user.id, card, 1, "TRANSFER");
    await confirmTransfer(a.number, "IPN-1", ACTOR, at(10));
    await expect(confirmTransfer(b.number, "ipn-1", ACTOR, at(20))).rejects.toMatchObject({
      details: { issue: "reference_used", field: "reference" },
    });
    expect((await order(b.orderId)).paymentStatus).toBe("AWAITING");
    expect(await onHandOf(card.id)).toBe(3);
  });

  it("closes when the hours are over, not before", async () => {
    await withTransfers();
    const [user, card] = [await makeUser(), await makeCard(1)];
    const placed = await place(user.id, card, 1, "TRANSFER");
    await orders.expireUnpaidCardOrders(clock(4 * 3600));
    expect((await order(placed.orderId)).status).toBe("PENDING");
    await orders.expireUnpaidCardOrders(clock(6 * 3600));
    expect((await order(placed.orderId)).status).toBe("CANCELLED");
    expect(await onHandOf(card.id)).toBe(1);
  });
});

describe("orders the owner wants to look at first", () => {
  it("keeps the codes for the order but closed until staff deliver them", async () => {
    await setting(GIFT_SETTINGS_KEY, { holdAbove: 400_00 });
    const [user, card] = [await makeUser(), await makeCard(2)];
    const placed = await place(user.id, card, 1);
    await pay(user.id, placed.orderId);
    expect(await order(placed.orderId)).toMatchObject({ status: "PENDING", paymentStatus: "PAID" });
    expect(await idsOf(user.id, placed.orderId)).toEqual([]);
    expect(await mails("codes-checking")).toHaveLength(1);
    const kept = (await codeRows(card.id)).find((c) => c.status === "SOLD")!;
    await expect(codes.revealCode(user.id, kept.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await staff.deliverHeldOrder(placed.number, ACTOR, at(600));
    expect((await order(placed.orderId)).status).toBe("DELIVERED");
    expect(await idsOf(user.id, placed.orderId)).toEqual([kept.id]);
  });

  it("puts the codes back on sale when such an order is cancelled, and owes the money back", async () => {
    await setting(GIFT_SETTINGS_KEY, { holdAbove: 400_00 });
    const [user, card] = [await makeUser(), await makeCard(2)];
    const placed = await place(user.id, card, 1);
    await pay(user.id, placed.orderId);
    await returns.cancelOrderByStaff(placed.number, "looks stolen", { actor: ACTOR });
    expect(await order(placed.orderId)).toMatchObject({
      status: "CANCELLED",
      paymentStatus: "REFUND_DUE",
    });
    expect(await onHandOf(card.id)).toBe(2);
    expect((await codeRows(card.id)).every((c) => c.orderItemId === null)).toBe(true);
  });
});

describe("a code that does not work", () => {
  const report = (codeId: string, videoUrl: string | null = null) => ({
    codeId,
    reason: "ALREADY_USED" as const,
    details: "It says it was used before.",
    videoUrl,
  });

  it("is reported only after it was opened, once at a time, and only by its buyer", async () => {
    const { user, ids } = await buy(1);
    await expect(codes.reportProblem(user.id, report(ids[0]!))).rejects.toMatchObject({
      details: { issue: "not_opened" },
    });
    await codes.revealCode(user.id, ids[0]!);
    const stranger = await makeUser();
    await expect(codes.reportProblem(stranger.id, report(ids[0]!))).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    const made = await codes.reportProblem(user.id, report(ids[0]!));
    expect(made.number).toBeGreaterThan(1000);
    await expect(codes.reportProblem(user.id, report(ids[0]!))).rejects.toMatchObject({
      details: { issue: "already_open" },
    });
    expect(await mails("code-problem")).toHaveLength(1);
  });

  it("is replaced by another code of the same card", async () => {
    const { user, card, orderId, ids } = await buy(1, 2);
    await codes.revealCode(user.id, ids[0]!);
    const { number } = await codes.reportProblem(user.id, report(ids[0]!, "https://v.example/1"));
    await staff.decideProblem(number, { action: "ask_video", reply: "Please" }, ACTOR);
    await staff.decideProblem(number, { action: "replace", reply: null }, ACTOR);
    const now = await idsOf(user.id, orderId);
    expect(now).toHaveLength(2);
    expect(await onHandOf(card.id)).toBe(0);
    const fresh = now.find((id) => id !== ids[0])!;
    expect((await codes.revealCode(user.id, fresh)).code).toBe(card.list[1]);
    await expect(
      staff.decideProblem(number, { action: "refund", reply: null }, ACTOR),
    ).rejects.toMatchObject({ details: { issue: "problem_closed" } });
    const second = await codes.reportProblem(user.id, report(fresh));
    await expect(
      staff.decideProblem(second.number, { action: "replace", reply: null }, ACTOR),
    ).rejects.toMatchObject({ details: { issue: "no_free_code" } });
  });

  it("makes the store owe exactly what that code cost, which is then recorded like any refund", async () => {
    const { user, orderId, ids } = await buy(2);
    await codes.revealCode(user.id, ids[1]!);
    const { number } = await codes.reportProblem(user.id, report(ids[1]!));
    await staff.decideProblem(number, { action: "refund", reply: "Sorry" }, ACTOR);
    const owed = async () => balanceOf((await loadLedger(orderId))!).owed;
    expect(await owed()).toBe(500_00);
    await returns.recordRefund(
      {
        orderNumber: (await order(orderId)).number,
        returnNumber: null,
        amount: 500_00,
        method: "CARD_REVERSAL",
        reference: "R-1",
      },
      { actor: ACTOR },
    );
    expect(await owed()).toBe(0);
  });
});

describe("staff and codes", () => {
  it("withdraws a free code for good, never one that is sold or held", async () => {
    const card = await makeCard(2);
    const [a, b] = await codeRows(card.id);
    await staff.withdrawCode(a!.id, "typed twice", ACTOR, NOW);
    expect(await onHandOf(card.id)).toBe(1);
    await expect(staff.withdrawCode(a!.id, "again", ACTOR, NOW)).rejects.toMatchObject({
      details: { issue: "code_not_free" },
    });
    const user = await makeUser();
    await place(user.id, card, 1);
    await expect(staff.withdrawCode(b!.id, "x y z", ACTOR, NOW)).rejects.toMatchObject({
      details: { issue: "BELOW_RESERVED" },
    });
  });

  it("writes down who looked at a code", async () => {
    const card = await makeCard(1);
    const [row] = await codeRows(card.id);
    expect((await staff.revealForStaff(row!.id, ACTOR, NOW)).code).toBe(card.list[0]);
    expect(await db().auditLog.findFirst({ where: { action: "codes.shown" } })).toMatchObject({
      actorId: ACTOR.id,
      details: { reference: "B-1" },
    });
  });
});

describe("what the database itself refuses", () => {
  it("stock without a code, a code without stock, and a code that changes or disappears", async () => {
    const card = await makeCard(2);
    const [row] = await codeRows(card.id);
    await expectDbError(
      db().inventory.update({ where: { productId: card.id }, data: { onHand: 5 } }),
      /5 in stock but 2 free codes/,
    );
    await expectDbError(
      db().giftCode.update({ where: { id: row!.id }, data: { fingerprint: "a".repeat(64) } }),
      /a code never changes/,
    );
    await expectDbError(db().giftCode.delete({ where: { id: row!.id } }), /never deleted/);
  });

  it("puts a code the buyer has seen back on sale", async () => {
    const { user, ids } = await buy(1);
    await codes.revealCode(user.id, ids[0]!);
    await expectDbError(
      db().giftCode.update({
        where: { id: ids[0]! },
        data: {
          status: "AVAILABLE",
          orderItemId: null,
          soldAt: null,
          firstViewedAt: null,
          viewCount: 0,
        },
      }),
      /stays theirs/,
    );
  });
});
