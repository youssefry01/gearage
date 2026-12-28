import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { formatPrice } from "@/domain/money";
import type { GatewayEvent } from "@/domain/payment";
import { db, expectDbError, makeBundle, makeProduct, onHandOf, resetData } from "./helpers";

// Real PostgreSQL. The limiter allows everything and nothing is really sent: the outbox rows are what is checked.
vi.mock("@/server/security/rate-limit/limiter", () => ({
  getLimiter: () => ({
    hit: async () => ({ allowed: true, retryAfterSec: 60, unavailable: false }),
  }),
}));
vi.mock("@/server/services/after-response", () => ({ dispatchAfterResponse: () => undefined }));

const cart = await import("@/server/services/cart.service");
const orders = await import("@/server/services/order.service");
const payments = await import("@/server/services/payment.service");
const returns = await import("@/server/services/return.service");
const staff = await import("@/server/services/return-staff.service");
const accountData = await import("@/server/services/account-data.service");
const { hashPassword } = await import("@/server/security/password");

const NOW = new Date("2026-12-05T10:00:00Z");
const day = (days: number) => ({ now: () => new Date(NOW.getTime() + days * 86_400_000) });
const at = day(0);
const PASSWORD = "correct horse battery staple";
const FEE = 60_00;
let n = 0;

async function makeUser() {
  n += 1;
  const user = await db().user.create({
    data: {
      name: "Mona Hassan",
      email: `ret${n}-${randomUUID().slice(0, 6)}@example.test`,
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
  await db().account.create({
    data: {
      userId: user.id,
      accountId: user.id,
      providerId: "credential",
      password: await hashPassword(PASSWORD),
      createdAt: NOW,
      updatedAt: NOW,
    },
  });
  const address = await db().address.create({
    data: {
      userId: user.id,
      recipientName: "Mona Hassan",
      phone: "+201012345678",
      governorate: "cairo",
      city: "Nasr City",
      area: "District 7",
      street: "Abbas El Akkad",
      building: "12",
      isDefault: true,
      createdAt: NOW,
      updatedAt: NOW,
    },
  });
  return { ...user, addressId: address.id };
}

async function makeZone() {
  if (await db().shippingZoneGovernorate.findUnique({ where: { governorate: "cairo" } })) return;
  const zone = await db().shippingZone.create({
    data: {
      code: "zone",
      nameEn: "Zone",
      nameAr: "منطقة",
      fee: FEE,
      etaMinDays: 1,
      etaMaxDays: 3,
      createdAt: NOW,
      updatedAt: NOW,
    },
  });
  await db().shippingZoneGovernorate.create({ data: { governorate: "cairo", zoneId: zone.id } });
}

async function place(method: "COD" | "CARD", productId: string, quantity = 1) {
  await makeZone();
  const user = await makeUser();
  await cart.addToCart(user.id, { productId, quantity, seenPrice: null });
  const view = await cart.getCartView({
    userId: user.id,
    guestLines: [],
    governorate: "cairo",
    promoCode: null,
  });
  if (view.delivery.status !== "ok") throw new Error("test setup: no delivery");
  const input = {
    userId: user.id,
    addressId: user.addressId,
    promoCode: null,
    expectedTotal: view.totals.goodsTotal + view.delivery.fee,
    idempotencyKey: randomUUID(),
    locale: "en" as const,
    acceptedTerms: true,
  };
  const placed =
    method === "COD"
      ? await orders.placeCodOrder({ ...input, paymentMethod: "COD" }, at)
      : await orders.placeCardOrder({ ...input, paymentMethod: "CARD" }, at);
  return { user, ...placed };
}

async function pay(userId: string, orderId: string) {
  const started = await payments.startCardPayment(userId, orderId, at);
  const p = await db().payment.findUniqueOrThrow({ where: { id: started.paymentId } });
  return p;
}
const success = (p: { id: string; amount: number; providerRef: string | null }): GatewayEvent => ({
  provider: "mock",
  eventId: `tx-${p.id}:SUCCEEDED`,
  kind: "SUCCEEDED",
  providerRef: p.providerRef ?? "none",
  merchantReference: p.id,
  transactionId: `tx-${p.id}`,
  amount: p.amount,
  currency: "EGP",
});

async function deliver(number: number) {
  for (const step of ["CONFIRMED", "PACKED", "SHIPPED", "DELIVERED"] as const)
    await staff.advanceOrder(number, step, at);
}

const orderOf = (id: string) => db().order.findUniqueOrThrow({ where: { id } });
const partsOf = (orderId: string) =>
  db().orderItemComponent.findMany({
    where: { orderItem: { orderId } },
    orderBy: { allocatedTotal: "desc" },
  });
const templates = async () =>
  (await db().emailOutbox.findMany({ orderBy: { createdAt: "asc" } })).map((e) => e.template);
const blockers = (userId: string) => accountData.getDeletionBlockers(userId, at);

const ask = (
  order: { user: { id: string }; orderId: string },
  selection: { componentId: string; quantity: number }[],
  over: Partial<Parameters<typeof returns.requestReturn>[0]> = {},
  deps = day(1),
) =>
  returns.requestReturn(
    {
      userId: order.user.id,
      orderId: order.orderId,
      reason: "DEFECTIVE",
      note: null,
      selection,
      idempotencyKey: randomUUID(),
      locale: "en",
      ...over,
    },
    deps,
  );

/** A delivered COD order of two units of one product. */
async function delivered(method: "COD" | "CARD" = "COD") {
  const product = await makeProduct({ price: 500_00, onHand: 10 });
  const order = await place(method, product.id, 2);
  if (method === "CARD")
    await payments.applyGatewayEvent(success(await pay(order.user.id, order.orderId)), at);
  await deliver(order.number);
  const [part] = await partsOf(order.orderId);
  return { ...order, product, partId: part!.id };
}

beforeEach(async () => {
  await resetData();
});

describe("cancelling a paid order", () => {
  it("restocks, owes the money, sends one email, and the refund clears the blocker", async () => {
    const product = await makeProduct({ price: 500_00, onHand: 5 });
    const order = await place("CARD", product.id, 2);
    await payments.applyGatewayEvent(success(await pay(order.user.id, order.orderId)), at);
    expect(await onHandOf(product.id)).toBe(3);

    await orders.cancelOrderByCustomer(order.user.id, order.orderId, at);
    const after = await orderOf(order.orderId);
    expect(after).toMatchObject({ status: "CANCELLED", paymentStatus: "REFUND_DUE" });
    expect(await onHandOf(product.id)).toBe(5);
    const mail = await db().emailOutbox.findFirstOrThrow({
      where: { template: "order-cancelled" },
    });
    expect(mail.payload).toMatchObject({ reason: "customer", refundDue: true });
    expect(await blockers(order.user.id)).toEqual(["refund_owed"]);

    const refund = {
      orderNumber: order.number,
      returnNumber: null,
      amount: after.total,
      method: "CARD_REVERSAL" as const,
      reference: "TRX-1",
    };
    // The staff message names the amount as staff type it, in pounds.
    await expect(staff.recordRefund({ ...refund, amount: after.total + 1 }, at)).rejects.toThrow(
      `Only ${formatPrice(after.total, "en")} is owed on this order.`,
    );
    expect(await staff.recordRefund(refund, at)).toMatchObject({ owed: 0, status: "recorded" });
    expect(await staff.recordRefund(refund, at)).toMatchObject({ status: "already_recorded" });
    expect(await db().refund.count()).toBe(1);
    expect((await orderOf(order.orderId)).paymentStatus).toBe("REFUNDED");
    expect(await blockers(order.user.id)).toEqual([]);
  });

  it("lets a double charge be refunded and keeps the order paid", async () => {
    const product = await makeProduct({ price: 500_00, onHand: 5 });
    const order = await place("CARD", product.id);
    const first = await pay(order.user.id, order.orderId);
    const second = await pay(order.user.id, order.orderId);
    await payments.applyGatewayEvent(success(first), at);
    await payments.applyGatewayEvent(success(second), at);
    await deliver(order.number);
    expect(await blockers(order.user.id)).toEqual(["refund_owed"]);
    expect(await staff.listOwed()).toEqual([
      { number: order.number, owed: first.amount, method: "CARD" },
    ]);
    await staff.recordRefund(
      {
        orderNumber: order.number,
        returnNumber: null,
        amount: first.amount,
        method: "CARD_REVERSAL",
        reference: "D-1",
      },
      at,
    );
    expect((await orderOf(order.orderId)).paymentStatus).toBe("PAID");
    expect(await blockers(order.user.id)).toEqual([]);
  });

  it("emails a shopper whose payment arrived after they cancelled", async () => {
    const product = await makeProduct({ price: 500_00, onHand: 5 });
    const order = await place("CARD", product.id);
    const attempt = await pay(order.user.id, order.orderId);
    await orders.cancelOrderByCustomer(order.user.id, order.orderId, at);
    await payments.applyGatewayEvent(success(attempt), at);
    const mail = await db().emailOutbox.findMany({ where: { template: "order-cancelled" } });
    expect(mail.map((m) => (m.payload as { reason: string }).reason)).toEqual([
      "customer",
      "late_payment",
    ]);
  });

  it("refuses to record a card or account number as the reference", async () => {
    await expect(
      staff.recordRefund({
        orderNumber: 1,
        returnNumber: null,
        amount: 1,
        method: "BANK_TRANSFER",
        reference: "4111 1111 1111 1111",
      }),
    ).rejects.toThrow(/reference/);
  });
});

describe("requesting a return", () => {
  it("is only for the owner of a delivered order, inside the window", async () => {
    const product = await makeProduct({ price: 500_00, onHand: 10 });
    const open = await place("COD", product.id);
    const [part] = await partsOf(open.orderId);
    const one = [{ componentId: part!.id, quantity: 1 }];
    await expect(ask(open, one)).rejects.toMatchObject({ details: { issue: "not_delivered" } });
    await deliver(open.number);
    const stranger = await makeUser();
    await expect(ask({ ...open, user: stranger }, one)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(ask(open, one, { reason: "CHANGE_OF_MIND" }, day(15))).rejects.toMatchObject({
      details: { issue: "window_closed" },
    });
    await expect(ask(open, one, {}, day(31))).rejects.toMatchObject({
      details: { issue: "window_closed" },
    });
    await expect(ask(open, one, {}, day(29))).resolves.toMatchObject({ created: true });
  });

  it("never returns a unit twice, even with ten requests at once", async () => {
    const order = await delivered();
    const results = await Promise.allSettled(
      Array.from({ length: 10 }, () => ask(order, [{ componentId: order.partId, quantity: 1 }])),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(2);
    expect(await db().returnItem.count()).toBe(2);
  });

  it("treats a repeated key as one request with one email", async () => {
    const order = await delivered();
    const key = randomUUID();
    const one = [{ componentId: order.partId, quantity: 1 }];
    const first = await ask(order, one, { idempotencyKey: key });
    const again = await ask(order, one, { idempotencyKey: key });
    expect(again).toMatchObject({ returnId: first.returnId, created: false });
    expect((await templates()).filter((t) => t === "return-update")).toHaveLength(1);
  });

  it("can be cancelled by its owner, which frees the units", async () => {
    const order = await delivered();
    const both = [{ componentId: order.partId, quantity: 2 }];
    const first = await ask(order, both);
    expect(await blockers(order.user.id)).toEqual(["open_return"]);
    const stranger = await makeUser();
    await expect(returns.cancelReturn(stranger.id, first.returnId)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await returns.cancelReturn(order.user.id, first.returnId, day(1));
    expect(await blockers(order.user.id)).toEqual([]);
    await expect(ask(order, both)).resolves.toMatchObject({ created: true });
  });
});

describe("staff handling", () => {
  it("receives a whole order: delivery refunded, restocked, order returned, money owed", async () => {
    const order = await delivered();
    const total = (await orderOf(order.orderId)).total;
    const request = await ask(order, [{ componentId: order.partId, quantity: 2 }], {
      reason: "CHANGE_OF_MIND",
    });
    await expect(staff.receiveReturn(request.number)).rejects.toThrow(/not APPROVED/);
    await staff.decideReturn(request.number, "approve", null, day(2));
    await expect(returns.cancelReturn(order.user.id, request.returnId)).resolves.toBeTruthy();
    const second = await ask(order, [{ componentId: order.partId, quantity: 2 }], {
      reason: "CHANGE_OF_MIND",
    });
    await staff.decideReturn(second.number, "approve", null, day(2));
    const got = await staff.receiveReturn(second.number, {}, day(3));
    expect(got).toMatchObject({ restocked: true, owed: total });
    expect(await onHandOf(order.product.id)).toBe(10);
    expect((await orderOf(order.orderId)).status).toBe("RETURNED");
    expect(await blockers(order.user.id)).toEqual(["refund_owed"]);
    await staff.recordRefund(
      {
        orderNumber: order.number,
        returnNumber: second.number,
        amount: total,
        method: "BANK_TRANSFER",
        reference: "BT-1",
      },
      day(4),
    );
    expect((await orderOf(order.orderId)).paymentStatus).toBe("REFUNDED");
    expect(await blockers(order.user.id)).toEqual([]);
  });

  it("does not restock a faulty unit unless told to", async () => {
    const order = await delivered();
    const request = await ask(order, [{ componentId: order.partId, quantity: 1 }]);
    await staff.decideReturn(request.number, "approve");
    expect(await staff.receiveReturn(request.number)).toMatchObject({ restocked: false });
    expect(await onHandOf(order.product.id)).toBe(8);
    expect((await orderOf(order.orderId)).status).toBe("DELIVERED");
  });

  it("restocks the returned GPU of a bundle, and only it", async () => {
    const gpu = await makeProduct({ price: 900_00, onHand: 4 });
    const ram = await makeProduct({ price: 100_00, onHand: 4 });
    const bundle = await makeBundle({
      components: [{ product: gpu }, { product: ram, quantity: 2 }],
      price: 1000_00,
    });
    const order = await place("COD", bundle.id);
    await deliver(order.number);
    const parts = await partsOf(order.orderId);
    const gpuPart = parts.find((p) => p.productId === gpu.id)!;
    const one = [{ componentId: gpuPart.id, quantity: 1 }];
    await expect(ask(order, one, { reason: "CHANGE_OF_MIND" })).rejects.toMatchObject({
      details: { issue: "whole_bundle_required" },
    });
    const request = await ask(order, one, { reason: "WRONG_ITEM" });
    await staff.decideReturn(request.number, "approve");
    const got = await staff.receiveReturn(request.number);
    expect(got.owed).toBe(gpuPart.allocatedTotal);
    expect([await onHandOf(gpu.id), await onHandOf(ram.id)]).toEqual([4, 2]);
  });

  it("needs a reason to reject, and tells the shopper", async () => {
    const order = await delivered();
    const request = await ask(order, [{ componentId: order.partId, quantity: 1 }]);
    await expect(staff.decideReturn(request.number, "reject")).rejects.toThrow(/--note/);
    await staff.decideReturn(request.number, "reject", "The seal was broken");
    const view = await returns.getReturnView(order.user.id, order.orderId, day(1));
    expect(view.ledger.returns[0]).toMatchObject({ status: "REJECTED" });
    expect(await blockers(order.user.id)).toEqual([]);
  });
});

describe("export, deletion and database guards", () => {
  it("exports returns and refunds, and clears the note on deletion", async () => {
    const order = await delivered();
    const request = await ask(order, [{ componentId: order.partId, quantity: 1 }], {
      note: "the fan rattles",
    });
    await staff.decideReturn(request.number, "approve");
    await staff.receiveReturn(request.number);
    await staff.recordRefund(
      {
        orderNumber: order.number,
        returnNumber: request.number,
        amount: 500_00,
        method: "CASH",
        reference: "C-1",
      },
      at,
    );
    const { json } = await accountData.exportAccountData(order.user.id, PASSWORD, at);
    const file = JSON.parse(json);
    expect(file.returns).toMatchObject([
      { number: request.number, note: "the fan rattles", items: [{ quantity: 1 }] },
    ]);
    expect(file.orders[0].refunds).toMatchObject([{ amount: 500_00, reference: "C-1" }]);
    expect(json).not.toContain("idempotencyKey");

    await accountData.deleteAccount(
      { userId: order.user.id, password: PASSWORD, locale: "en" },
      at,
    );
    expect(await db().returnRequest.findFirstOrThrow()).toMatchObject({
      userId: null,
      note: null,
    });
    expect(await db().refund.count()).toBe(1);
  });

  it("refuses edits and deletes of the record", async () => {
    const order = await delivered();
    const request = await ask(order, [{ componentId: order.partId, quantity: 1 }]);
    await expectDbError(
      db().returnRequest.update({ where: { id: request.returnId }, data: { itemsRefund: 1 } }),
      /keeps its order/,
    );
    await expectDbError(db().returnItem.updateMany({ data: { amount: 1 } }), /not edited/);
    await expectDbError(db().returnRequest.deleteMany(), /not edited/);
    await expectDbError(
      db().refund.create({
        data: {
          orderId: order.orderId,
          amount: 0,
          method: "CASH",
          reference: "z",
          createdAt: NOW,
        },
      }),
      /refund_amount_check/,
    );
  });
});
