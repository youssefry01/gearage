import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db, makeProduct, onHandOf, resetData } from "./helpers";

// Real PostgreSQL. The rate limiter is allowed; email delivery is not under test (the outbox row is).
vi.mock("@/server/security/rate-limit/limiter", () => ({
  getLimiter: () => ({
    hit: async () => ({ allowed: true, retryAfterSec: 60, unavailable: false }),
  }),
}));
vi.mock("@/server/services/after-response", () => ({ dispatchAfterResponse: () => undefined }));

const cart = await import("@/server/services/cart.service");
const orders = await import("@/server/services/order.service");
const payments = await import("@/server/services/payment.service");
const mock = await import("@/server/services/mock-gateway.service");

const NOW = new Date();
let n = 0;

/** A signed-in shopper with one card order waiting and one payment attempt open (real clock: the mock page uses it). */
async function waitingOrder(stock = 5, qty = 2) {
  n += 1;
  const user = await db().user.create({
    data: {
      name: "Mona Hassan",
      email: `mock${n}-${randomUUID().slice(0, 6)}@example.test`,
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
  if (!(await db().shippingZoneGovernorate.findUnique({ where: { governorate: "cairo" } }))) {
    const zone = await db().shippingZone.create({
      data: {
        code: `zone-${n}`,
        nameEn: "Zone",
        nameAr: "منطقة",
        fee: 60_00,
        etaMinDays: 1,
        etaMaxDays: 3,
        createdAt: NOW,
        updatedAt: NOW,
      },
    });
    await db().shippingZoneGovernorate.create({ data: { governorate: "cairo", zoneId: zone.id } });
  }
  const product = await makeProduct({
    onHand: stock,
    price: 20_000_00,
    categoryPath: "components/gpus",
  });
  await cart.addToCart(user.id, { productId: product.id, quantity: qty, seenPrice: null });
  const view = await cart.getCartView({
    userId: user.id,
    guestLines: [],
    governorate: "cairo",
    promoCode: null,
  });
  if (view.delivery.status !== "ok") throw new Error("test setup: no delivery");
  const placed = await orders.placeCardOrder({
    userId: user.id,
    addressId: address.id,
    promoCode: null,
    expectedTotal: view.totals.goodsTotal + view.delivery.fee,
    idempotencyKey: randomUUID(),
    paymentMethod: "CARD",
    locale: "en",
    acceptedTerms: true,
  });
  const started = await payments.startCardPayment(user.id, placed.orderId);
  return { user, product, orderId: placed.orderId, paymentId: started.paymentId, stock, qty };
}

const orderOf = (id: string) => db().order.findUniqueOrThrow({ where: { id } });

beforeEach(async () => {
  await resetData();
});

describe("the stand-in gateway page's data", () => {
  it("shows the owner their open attempt", async () => {
    const s = await waitingOrder();
    const view = await mock.getMockGatewayView(s.user.id, s.paymentId);
    expect(view).toMatchObject({
      paymentId: s.paymentId,
      orderId: s.orderId,
      locale: "en",
      open: true,
    });
    expect(view.amount).toBe((await orderOf(s.orderId)).total);
  });

  it("is a NOT_FOUND for another person's attempt, an unknown one and junk", async () => {
    const a = await waitingOrder();
    const b = await waitingOrder();
    for (const bad of [
      () => mock.getMockGatewayView(b.user.id, a.paymentId),
      () => mock.getMockGatewayView(a.user.id, randomUUID()),
      () => mock.getMockGatewayView(a.user.id, "not-a-uuid"),
    ])
      await expect(bad()).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("answering as a gateway would", () => {
  it("pay: the signed message pays the order through the real handler", async () => {
    const s = await waitingOrder(5, 2);
    expect(await onHandOf(s.product.id)).toBe(5);
    const result = await mock.answerMockPayment(s.user.id, s.paymentId, "pay");
    expect(result.outcome).toBe("applied");
    const order = await orderOf(s.orderId);
    expect(order.paymentStatus).toBe("PAID");
    expect(order.status).toBe("PENDING");
    expect(await onHandOf(s.product.id)).toBe(3); // the hold became a real decrement
    const mails = await db().emailOutbox.findMany({ where: { template: "order-placed" } });
    expect(mails).toHaveLength(1);
    const view = await mock.getMockGatewayView(s.user.id, s.paymentId);
    expect(view.open).toBe(false);
  });

  it("decline: the order keeps waiting and a second try can still pay", async () => {
    const s = await waitingOrder();
    const declined = await mock.answerMockPayment(s.user.id, s.paymentId, "decline");
    expect(declined.outcome).toBe("failed_recorded");
    expect((await orderOf(s.orderId)).paymentStatus).toBe("AWAITING");
    expect(await onHandOf(s.product.id)).toBe(5);

    // "Pay now" opens a fresh attempt; the shopper pays that one.
    const second = await payments.startCardPayment(s.user.id, s.orderId);
    const paid = await mock.answerMockPayment(s.user.id, second.paymentId, "pay");
    expect(paid.outcome).toBe("applied");
    expect((await orderOf(s.orderId)).paymentStatus).toBe("PAID");
  });

  it("refuses to answer another person's attempt, and changes nothing", async () => {
    const a = await waitingOrder();
    const b = await waitingOrder();
    await expect(mock.answerMockPayment(b.user.id, a.paymentId, "pay")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect((await orderOf(a.orderId)).paymentStatus).toBe("AWAITING");
  });

  it("pressing pay twice pays once (the second answer is a recorded duplicate)", async () => {
    const s = await waitingOrder(5, 2);
    await mock.answerMockPayment(s.user.id, s.paymentId, "pay");
    const again = await mock.answerMockPayment(s.user.id, s.paymentId, "pay");
    expect(again.outcome).toBe("duplicate_success");
    expect(await onHandOf(s.product.id)).toBe(3);
  });
});

describe("the order list data", () => {
  it("carries the payment status so an unpaid card order is not called 'Received'", async () => {
    const s = await waitingOrder();
    const page = await orders.listMyOrders(s.user.id);
    expect(page.orders[0]).toMatchObject({ paymentMethod: "CARD", paymentStatus: "AWAITING" });
    await mock.answerMockPayment(s.user.id, s.paymentId, "pay");
    expect((await orders.listMyOrders(s.user.id)).orders[0]?.paymentStatus).toBe("PAID");
  });
});
