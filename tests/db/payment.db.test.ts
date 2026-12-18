import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PAYMENT_GRACE_SECONDS, PAYMENT_WINDOW_SECONDS, type GatewayEvent } from "@/domain/payment";
import { expectDbError, db, makeProduct, onHandOf, resetData } from "./helpers";

// Real PostgreSQL. The rate limiter is allowed; sending email is not under test (the outbox row is).
vi.mock("@/server/security/rate-limit/limiter", () => ({
  getLimiter: () => ({
    hit: async () => ({ allowed: true, retryAfterSec: 60, unavailable: false }),
  }),
}));
const dispatched: string[][] = [];
vi.mock("@/server/services/after-response", () => ({
  dispatchAfterResponse: (ids: string[]) => void dispatched.push(ids),
}));

const cart = await import("@/server/services/cart.service");
const orders = await import("@/server/services/order.service");
const payments = await import("@/server/services/payment.service");
const route = await import("@/app/api/webhooks/payments/[provider]/route");
const { MOCK_SIGNATURE_HEADER, signMockBody } = await import("@/server/payments/mock");

const NOW = new Date("2026-12-05T10:00:00Z");
const at = (seconds: number) => () => new Date(NOW.getTime() + seconds * 1000);
let n = 0;

async function setup(
  over: { stock?: number; qty?: number; promo?: boolean; product?: { id: string } } = {},
) {
  n += 1;
  const user = await db().user.create({
    data: {
      name: "Mona Hassan",
      email: `pay${n}-${randomUUID().slice(0, 6)}@example.test`,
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
  const product =
    over.product ??
    (await makeProduct({
      onHand: over.stock ?? 5,
      price: 20_000_00,
      categoryPath: "components/gpus",
    }));
  await cart.addToCart(user.id, {
    productId: product.id,
    quantity: over.qty ?? 2,
    seenPrice: null,
  });
  let promoCode: string | null = null;
  if (over.promo) {
    promoCode = `PAY${n}`;
    await db().promoCode.create({
      data: {
        code: promoCode,
        description: "test",
        kind: "PERCENT",
        value: 1000,
        startsAt: new Date("2026-01-01T00:00:00Z"),
        createdAt: NOW,
        updatedAt: NOW,
      },
    });
  }
  return { user, address, product, promoCode };
}

async function totalFor(s: Awaited<ReturnType<typeof setup>>) {
  const view = await cart.getCartView({
    userId: s.user.id,
    guestLines: [],
    governorate: "cairo",
    promoCode: s.promoCode,
  });
  if (view.delivery.status !== "ok") throw new Error("test setup: no delivery");
  return view.totals.goodsTotal + view.delivery.fee;
}

async function placeCard(s: Awaited<ReturnType<typeof setup>>, now = at(0)) {
  return orders.placeCardOrder(
    {
      userId: s.user.id,
      addressId: s.address.id,
      promoCode: s.promoCode,
      expectedTotal: await totalFor(s),
      idempotencyKey: randomUUID(),
      paymentMethod: "CARD",
      locale: "en",
      acceptedTerms: true,
    },
    { now },
  );
}

/** A callback as a gateway adapter would hand it over after checking the signature. */
const event = (
  p: { id: string; amount: number; providerRef: string | null },
  kind: GatewayEvent["kind"] = "SUCCEEDED",
  over: Partial<GatewayEvent> = {},
): GatewayEvent => ({
  provider: "mock",
  eventId: `tx-${p.id}:${kind}`,
  kind,
  providerRef: p.providerRef ?? "none",
  merchantReference: p.id,
  transactionId: `tx-${p.id}`,
  amount: p.amount,
  currency: "EGP",
  ...over,
});

async function startAndGet(s: Awaited<ReturnType<typeof setup>>, orderId: string, now = at(10)) {
  const started = await payments.startCardPayment(s.user.id, orderId, { now });
  const payment = await db().payment.findUniqueOrThrow({ where: { id: started.paymentId } });
  return { started, payment };
}

const orderOf = (id: string) => db().order.findUniqueOrThrow({ where: { id } });
const mails = () => db().emailOutbox.findMany({ where: { template: "order-placed" } });
const reservationStates = (orderId: string) =>
  db()
    .stockReservation.findMany({ where: { orderId } })
    .then((r) => r.map((x) => x.status));

beforeEach(async () => {
  await resetData();
  dispatched.length = 0;
});

describe("placing a card order", () => {
  it("holds the stock, takes none, sends no email and waits for payment", async () => {
    const s = await setup({ stock: 5, qty: 2 });
    const placed = await placeCard(s);
    const order = await orderOf(placed.orderId);
    expect(order.paymentMethod).toBe("CARD");
    expect(order.paymentStatus).toBe("AWAITING");
    expect(order.status).toBe("PENDING");
    expect(await onHandOf(s.product.id)).toBe(5); // nothing taken yet
    const held = await db().stockReservation.findMany({ where: { orderId: placed.orderId } });
    expect(held).toHaveLength(1);
    expect(held[0]).toMatchObject({ status: "ACTIVE", quantity: 2 });
    expect(held[0]!.expiresAt.getTime()).toBe(NOW.getTime() + PAYMENT_WINDOW_SECONDS * 1000);
    expect(await mails()).toHaveLength(0);
    expect(await db().cartItem.count({ where: { cart: { userId: s.user.id } } })).toBe(0);
  });

  it("makes the held units unavailable to other buyers until the hold lapses", async () => {
    const a = await setup({ stock: 3, qty: 2 });
    const b = await setup({ product: a.product, qty: 2 });
    const bTotal = await totalFor(b); // priced while 3 units were free
    await placeCard(a);
    await expect(
      orders.placeCodOrder(
        {
          userId: b.user.id,
          addressId: b.address.id,
          promoCode: null,
          expectedTotal: bTotal,
          idempotencyKey: randomUUID(),
          paymentMethod: "COD",
          locale: "en",
          acceptedTerms: true,
        },
        { now: at(5) },
      ),
    ).rejects.toMatchObject({
      details: { issue: expect.stringMatching(/cart_changed|insufficient_stock/) },
    });
    expect(await db().order.count()).toBe(1);
    // After the hold lapses the units are free again without any job running (availability ignores expired holds).
    const later = new Date(NOW.getTime() + (PAYMENT_WINDOW_SECONDS + 1) * 1000);
    const free = await db().$queryRaw<{ available: number }[]>`
      SELECT (i."onHand" - COALESCE((SELECT SUM(r."quantity") FROM "stock_reservation" r
        WHERE r."productId" = i."productId" AND r."status" = 'ACTIVE' AND r."expiresAt" > ${later}::timestamp), 0))::int AS available
      FROM "inventory" i WHERE i."productId" = ${a.product.id}::uuid`;
    expect(free[0]!.available).toBe(3);
  });

  it("never holds more than exists: two shoppers racing for the last units get one order and one refusal", async () => {
    const a = await setup({ stock: 3, qty: 2 });
    const b = await setup({ product: a.product, qty: 2 });
    const results = await Promise.allSettled([placeCard(a), placeCard(b)]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((r) => r.status === "rejected")).toHaveLength(1);
    expect(await db().order.count()).toBe(1);
    const held = await db().stockReservation.findMany();
    expect(held).toHaveLength(1);
    expect(held[0]!.quantity).toBe(2);
    expect(await onHandOf(a.product.id)).toBe(3);
  });

  it("is one order for one idempotency key", async () => {
    const s = await setup();
    const input = {
      userId: s.user.id,
      addressId: s.address.id,
      promoCode: null,
      expectedTotal: await totalFor(s),
      idempotencyKey: randomUUID(),
      paymentMethod: "CARD" as const,
      locale: "en" as const,
      acceptedTerms: true,
    };
    const results = await Promise.all(
      Array.from({ length: 6 }, () => orders.placeCardOrder(input, { now: at(0) })),
    );
    expect(new Set(results.map((r) => r.orderId)).size).toBe(1);
    expect(await db().stockReservation.count()).toBe(1);
  });
});

describe("starting a payment", () => {
  it("creates an attempt for the order's total and returns the gateway page", async () => {
    const s = await setup();
    const placed = await placeCard(s);
    const { started, payment } = await startAndGet(s, placed.orderId);
    const order = await orderOf(placed.orderId);
    expect(payment).toMatchObject({
      provider: "mock",
      status: "CREATED",
      amount: order.total,
      currency: "EGP",
      providerRef: `mock_${payment.id}`,
    });
    // never past the stock hold
    expect(payment.expiresAt.getTime()).toBe(NOW.getTime() + PAYMENT_WINDOW_SECONDS * 1000);
    expect(started.redirectUrl).toContain(`/en/checkout/mock-gateway/${payment.id}`);
  });
  it("is the owner's only: another account and unknown or malformed ids are NOT_FOUND", async () => {
    const s = await setup();
    const other = await setup();
    const placed = await placeCard(s);
    for (const id of [placed.orderId, randomUUID(), "not-a-uuid"])
      await expect(
        payments.startCardPayment(other.user.id, id, { now: at(10) }),
      ).rejects.toMatchObject({
        code: "NOT_FOUND",
      });
  });
  it("refuses a Cash on Delivery order, a paid order and a closed window", async () => {
    const s = await setup();
    const cod = await orders.placeCodOrder(
      {
        userId: s.user.id,
        addressId: s.address.id,
        promoCode: null,
        expectedTotal: await totalFor(s),
        idempotencyKey: randomUUID(),
        paymentMethod: "COD",
        locale: "en",
        acceptedTerms: true,
      },
      { now: at(0) },
    );
    await expect(
      payments.startCardPayment(s.user.id, cod.orderId, { now: at(10) }),
    ).rejects.toMatchObject({
      details: { issue: "not_payable" },
    });

    const s2 = await setup();
    const placed = await placeCard(s2);
    await expect(
      payments.startCardPayment(s2.user.id, placed.orderId, {
        now: at(PAYMENT_WINDOW_SECONDS - 30),
      }),
    ).rejects.toMatchObject({ details: { issue: "payment_window_closed" } });

    const { payment } = await startAndGet(s2, placed.orderId);
    await payments.applyGatewayEvent(event(payment), { now: at(60) });
    await expect(
      payments.startCardPayment(s2.user.id, placed.orderId, { now: at(70) }),
    ).rejects.toMatchObject({
      details: { issue: "not_payable" },
    });
  });
});

describe("a verified payment", () => {
  it("pays the order, takes the held units once, queues the card confirmation and records the event", async () => {
    const s = await setup({ stock: 5, qty: 2 });
    const placed = await placeCard(s);
    const { payment } = await startAndGet(s, placed.orderId);
    const r = await payments.applyGatewayEvent(event(payment), { now: at(60) });
    expect(r.outcome).toBe("applied");

    const order = await orderOf(placed.orderId);
    expect(order).toMatchObject({ status: "PENDING", paymentStatus: "PAID" });
    expect(await onHandOf(s.product.id)).toBe(3);
    expect(await reservationStates(placed.orderId)).toEqual(["CONVERTED"]);
    const adj = await db().inventoryAdjustment.findMany({ where: { orderId: placed.orderId } });
    expect(adj).toHaveLength(1);
    expect(adj[0]).toMatchObject({ delta: -2, reason: "SOLD" });
    const paid = await db().payment.findUniqueOrThrow({ where: { id: payment.id } });
    expect(paid).toMatchObject({ status: "SUCCEEDED", transactionId: `tx-${payment.id}` });
    expect(paid.paidAt).not.toBeNull();

    const rows = await mails();
    expect(rows).toHaveLength(1);
    expect(rows[0]!.payload).toMatchObject({
      number: order.number,
      total: order.total,
      paymentMethod: "CARD",
    });
    expect(dispatched.flat()).toEqual([rows[0]!.id]);
    const events = await db().paymentEvent.findMany();
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      outcome: "applied",
      paymentId: payment.id,
      amount: order.total,
    });
  });

  it("changes nothing the second time, and nothing under ten simultaneous identical callbacks", async () => {
    const s = await setup({ stock: 5, qty: 2 });
    const placed = await placeCard(s);
    const { payment } = await startAndGet(s, placed.orderId);
    const results = await Promise.all(
      Array.from({ length: 10 }, () => payments.applyGatewayEvent(event(payment), { now: at(60) })),
    );
    expect(results.filter((r) => r.outcome === "applied")).toHaveLength(1);
    expect(results.filter((r) => r.outcome === "duplicate")).toHaveLength(9);
    expect(await onHandOf(s.product.id)).toBe(3);
    expect(await mails()).toHaveLength(1);
    expect(await db().paymentEvent.count()).toBe(1);
    expect(await db().inventoryAdjustment.count({ where: { orderId: placed.orderId } })).toBe(1);
  });

  it("never pays for a wrong amount or currency", async () => {
    const s = await setup();
    const placed = await placeCard(s);
    const { payment } = await startAndGet(s, placed.orderId);
    for (const [i, bad] of [{ amount: payment.amount - 1 }, { currency: "USD" }].entries()) {
      const r = await payments.applyGatewayEvent(
        event(payment, "SUCCEEDED", { ...bad, eventId: `bad-${i}` }),
        { now: at(60) },
      );
      expect(r.outcome).toBe("amount_mismatch");
    }
    expect(await orderOf(placed.orderId)).toMatchObject({
      paymentStatus: "AWAITING",
      status: "PENDING",
    });
    expect(await onHandOf(s.product.id)).toBe(5);
    expect(await mails()).toHaveLength(0);
    expect((await db().payment.findUniqueOrThrow({ where: { id: payment.id } })).status).toBe(
      "CREATED",
    );
  });

  it("keeps the order waiting after a declined card, and still takes a later success", async () => {
    const s = await setup({ stock: 5, qty: 2 });
    const placed = await placeCard(s);
    const { payment } = await startAndGet(s, placed.orderId);
    expect(
      (await payments.applyGatewayEvent(event(payment, "FAILED"), { now: at(30) })).outcome,
    ).toBe("failed_recorded");
    expect((await db().payment.findUniqueOrThrow({ where: { id: payment.id } })).status).toBe(
      "FAILED",
    );
    expect(await orderOf(placed.orderId)).toMatchObject({ paymentStatus: "AWAITING" });
    expect(await reservationStates(placed.orderId)).toEqual(["ACTIVE"]);
    expect((await payments.applyGatewayEvent(event(payment), { now: at(90) })).outcome).toBe(
      "applied",
    );
    expect(await orderOf(placed.orderId)).toMatchObject({ paymentStatus: "PAID" });
  });

  it("records pending and refund notices without paying", async () => {
    const s = await setup();
    const placed = await placeCard(s);
    const { payment } = await startAndGet(s, placed.orderId);
    for (const kind of ["PENDING", "REFUNDED", "VOIDED"] as const)
      await payments.applyGatewayEvent(event(payment, kind), { now: at(30) });
    expect(await orderOf(placed.orderId)).toMatchObject({ paymentStatus: "AWAITING" });
    expect(await db().paymentEvent.count()).toBe(3);
  });

  it("records a message about a gateway order we never created, once, and acts on nothing", async () => {
    const s = await setup();
    await placeCard(s);
    const stray = event({ id: "x", amount: 100, providerRef: "mock_ghost" });
    expect((await payments.applyGatewayEvent(stray, { now: at(5) })).outcome).toBe(
      "unknown_payment",
    );
    await payments.applyGatewayEvent(stray, { now: at(6) });
    expect(await db().paymentEvent.count()).toBe(1);
  });

  it("flags a second successful attempt as a double charge and takes the stock only once", async () => {
    const s = await setup({ stock: 5, qty: 2 });
    const placed = await placeCard(s);
    const first = (await startAndGet(s, placed.orderId, at(10))).payment;
    const second = (await startAndGet(s, placed.orderId, at(20))).payment;
    expect((await payments.applyGatewayEvent(event(first), { now: at(60) })).outcome).toBe(
      "applied",
    );
    // the other open attempt stopped being payable the moment the order was paid
    expect((await db().payment.findUniqueOrThrow({ where: { id: second.id } })).status).toBe(
      "EXPIRED",
    );
    expect((await payments.applyGatewayEvent(event(second), { now: at(80) })).outcome).toBe(
      "double_payment",
    );
    expect(await orderOf(placed.orderId)).toMatchObject({
      paymentStatus: "PAID",
      status: "PENDING",
    });
    expect(await onHandOf(s.product.id)).toBe(3);
    expect(
      await db().payment.count({ where: { orderId: placed.orderId, status: "SUCCEEDED" } }),
    ).toBe(2);
    expect(await mails()).toHaveLength(1);
  });
});

describe("a payment that arrives late", () => {
  it("is honoured when the hold lapsed but the stock is still there (before the sweep)", async () => {
    const s = await setup({ stock: 5, qty: 2 });
    const placed = await placeCard(s);
    const { payment } = await startAndGet(s, placed.orderId);
    const late = PAYMENT_WINDOW_SECONDS + 60; // past the hold, inside the grace
    await db().stockReservation.updateMany({
      where: { orderId: placed.orderId },
      data: { status: "EXPIRED", resolvedAt: NOW },
    });
    const r = await payments.applyGatewayEvent(event(payment), { now: at(late) });
    expect(r.outcome).toBe("applied_late");
    expect(await orderOf(placed.orderId)).toMatchObject({ paymentStatus: "PAID" });
    expect(await onHandOf(s.product.id)).toBe(3);
    expect(await mails()).toHaveLength(1);
  });

  it("cancels the order and owes the money back when the stock went to someone else", async () => {
    const s = await setup({ stock: 2, qty: 2, promo: true });
    const placed = await placeCard(s);
    const { payment } = await startAndGet(s, placed.orderId);
    expect(await db().promoRedemption.count({ where: { orderId: placed.orderId } })).toBe(1);
    // the hold lapses and another buyer takes both units
    await db().stockReservation.updateMany({
      where: { orderId: placed.orderId },
      data: { status: "EXPIRED", resolvedAt: NOW },
    });
    await db().inventory.update({ where: { productId: s.product.id }, data: { onHand: 0 } });

    const r = await payments.applyGatewayEvent(event(payment), {
      now: at(PAYMENT_WINDOW_SECONDS + 60),
    });
    expect(r.outcome).toBe("paid_unfulfillable");
    const order = await orderOf(placed.orderId);
    expect(order).toMatchObject({ status: "CANCELLED", paymentStatus: "REFUND_DUE" });
    expect(order.cancelledAt).not.toBeNull();
    expect(await onHandOf(s.product.id)).toBe(0); // nothing taken, nothing restocked
    expect(await db().inventoryAdjustment.count({ where: { orderId: placed.orderId } })).toBe(0);
    expect(
      await db().promoRedemption.count({ where: { orderId: placed.orderId, releasedAt: null } }),
    ).toBe(0); // the use came back
    expect(await mails()).toHaveLength(0);
    expect((await db().payment.findUniqueOrThrow({ where: { id: payment.id } })).status).toBe(
      "SUCCEEDED",
    );
    const events = await db().orderStatusEvent.findMany({
      where: { orderId: placed.orderId },
      orderBy: { createdAt: "asc" },
    });
    expect(events.at(-1)).toMatchObject({
      toStatus: "CANCELLED",
      note: "paid_unfulfillable",
      actorId: null,
    });
  });

  it("owes the money back when it arrives after the order was cancelled or swept", async () => {
    const s = await setup({ stock: 5, qty: 2 });
    const placed = await placeCard(s);
    const { payment } = await startAndGet(s, placed.orderId);
    await orders.cancelOrderByCustomer(s.user.id, placed.orderId, { now: at(30) });
    const r = await payments.applyGatewayEvent(event(payment), { now: at(60) });
    expect(r.outcome).toBe("paid_after_close");
    expect(await orderOf(placed.orderId)).toMatchObject({
      status: "CANCELLED",
      paymentStatus: "REFUND_DUE",
    });
    expect(await onHandOf(s.product.id)).toBe(5);
    expect(await mails()).toHaveLength(0);
  });
});

describe("cancelling a card order", () => {
  it("before payment releases the hold and restocks NOTHING (no stock was taken)", async () => {
    const s = await setup({ stock: 5, qty: 2, promo: true });
    const placed = await placeCard(s);
    await startAndGet(s, placed.orderId);
    expect(await orders.cancelOrderByCustomer(s.user.id, placed.orderId, { now: at(30) })).toEqual({
      status: "cancelled",
    });
    expect(await orderOf(placed.orderId)).toMatchObject({
      status: "CANCELLED",
      paymentStatus: "ABANDONED",
    });
    expect(await onHandOf(s.product.id)).toBe(5); // not 7
    expect(await db().inventoryAdjustment.count({ where: { orderId: placed.orderId } })).toBe(0);
    expect(await reservationStates(placed.orderId)).toEqual(["RELEASED"]);
    expect(
      await db().promoRedemption.count({ where: { orderId: placed.orderId, releasedAt: null } }),
    ).toBe(0);
    expect((await db().payment.findMany()).map((p) => p.status)).toEqual(["EXPIRED"]);
    // idempotent
    expect(await orders.cancelOrderByCustomer(s.user.id, placed.orderId, { now: at(31) })).toEqual({
      status: "already_cancelled",
    });
  });

  it("after payment is refused, because money is held", async () => {
    const s = await setup();
    const placed = await placeCard(s);
    const { payment } = await startAndGet(s, placed.orderId);
    await payments.applyGatewayEvent(event(payment), { now: at(60) });
    await expect(
      orders.cancelOrderByCustomer(s.user.id, placed.orderId, { now: at(90) }),
    ).rejects.toMatchObject({
      details: { issue: "not_cancellable" },
    });
    expect(await orderOf(placed.orderId)).toMatchObject({
      status: "PENDING",
      paymentStatus: "PAID",
    });
  });

  it("racing a payment ends in exactly one consistent state (20 simultaneous pairs)", async () => {
    for (let i = 0; i < 20; i++) {
      await resetData();
      const s = await setup({ stock: 5, qty: 2 });
      const placed = await placeCard(s);
      const { payment } = await startAndGet(s, placed.orderId);
      const [cancel, pay] = await Promise.allSettled([
        orders.cancelOrderByCustomer(s.user.id, placed.orderId, { now: at(30) }),
        payments.applyGatewayEvent(event(payment), { now: at(30) }),
      ]);
      expect(pay.status).toBe("fulfilled");
      const order = await orderOf(placed.orderId);
      const onHand = await onHandOf(s.product.id);
      if (order.paymentStatus === "PAID") {
        expect(cancel.status).toBe("rejected"); // the cancel saw a paid order
        expect(order.status).toBe("PENDING");
        expect(onHand).toBe(3);
      } else {
        expect(cancel.status).toBe("fulfilled"); // the payment saw a closed order
        expect(order).toMatchObject({ status: "CANCELLED", paymentStatus: "REFUND_DUE" });
        expect(onHand).toBe(5);
      }
    }
  });
});

describe("the expiry sweep", () => {
  it("closes only unpaid card orders older than window plus grace, and is idempotent", async () => {
    const stale = await setup({ stock: 5, qty: 2, promo: true });
    const staleOrder = await placeCard(stale, at(0));
    const young = await setup({ stock: 5, qty: 2 });
    const youngOrder = await placeCard(young, at(PAYMENT_WINDOW_SECONDS));
    const paid = await setup({ stock: 5, qty: 2 });
    const paidOrder = await placeCard(paid, at(0));
    const { payment } = await startAndGet(paid, paidOrder.orderId);
    await payments.applyGatewayEvent(event(payment), { now: at(60) });
    const cod = await setup({ stock: 5, qty: 2 });
    const codOrder = await orders.placeCodOrder(
      {
        userId: cod.user.id,
        addressId: cod.address.id,
        promoCode: null,
        expectedTotal: await totalFor(cod),
        idempotencyKey: randomUUID(),
        paymentMethod: "COD",
        locale: "en",
        acceptedTerms: true,
      },
      { now: at(0) },
    );

    const sweepAt = at(PAYMENT_WINDOW_SECONDS + PAYMENT_GRACE_SECONDS + 1);
    expect(await orders.expireUnpaidCardOrders({ now: sweepAt })).toBe(1);
    expect(await orders.expireUnpaidCardOrders({ now: sweepAt })).toBe(0);
    // The sweep tells the shopper (reason "unpaid"), once, and only for the order it closed.
    const notices = await db().emailOutbox.findMany({ where: { template: "order-cancelled" } });
    expect(notices).toHaveLength(1);
    expect(notices[0]?.payload).toMatchObject({ reason: "unpaid", paymentMethod: "CARD" });

    expect(await orderOf(staleOrder.orderId)).toMatchObject({
      status: "CANCELLED",
      paymentStatus: "ABANDONED",
    });
    expect(await onHandOf(stale.product.id)).toBe(5);
    expect(
      await db().promoRedemption.count({
        where: { orderId: staleOrder.orderId, releasedAt: null },
      }),
    ).toBe(0);
    expect(await reservationStates(staleOrder.orderId)).toEqual(["RELEASED"]);
    const ev = await db().orderStatusEvent.findMany({
      where: { orderId: staleOrder.orderId },
      orderBy: { createdAt: "asc" },
    });
    expect(ev.at(-1)).toMatchObject({
      toStatus: "CANCELLED",
      note: "payment_expired",
      actorId: null,
    });
    expect(await orderOf(youngOrder.orderId)).toMatchObject({
      status: "PENDING",
      paymentStatus: "AWAITING",
    });
    expect(await orderOf(paidOrder.orderId)).toMatchObject({
      status: "PENDING",
      paymentStatus: "PAID",
    });
    expect(await orderOf(codOrder.orderId)).toMatchObject({
      status: "PENDING",
      paymentStatus: "UNPAID",
    });
  });

  it("loses no payment to a sweep that races it (20 simultaneous pairs)", async () => {
    for (let i = 0; i < 20; i++) {
      await resetData();
      const s = await setup({ stock: 5, qty: 2 });
      const placed = await placeCard(s, at(0));
      const { payment } = await startAndGet(s, placed.orderId);
      const t = PAYMENT_WINDOW_SECONDS + PAYMENT_GRACE_SECONDS + 5;
      await Promise.all([
        orders.expireUnpaidCardOrders({ now: at(t) }),
        payments.applyGatewayEvent(event(payment), { now: at(t) }),
      ]);
      const order = await orderOf(placed.orderId);
      const onHand = await onHandOf(s.product.id);
      if (order.paymentStatus === "PAID") expect(onHand).toBe(3);
      else {
        expect(order).toMatchObject({ status: "CANCELLED", paymentStatus: "REFUND_DUE" });
        expect(onHand).toBe(5);
      }
    }
  });
});

describe("the database guards", () => {
  async function aPayment() {
    const s = await setup();
    const placed = await placeCard(s);
    const { payment } = await startAndGet(s, placed.orderId);
    return { s, placed, payment };
  }
  it("keeps what was asked of the gateway fixed", async () => {
    const { payment } = await aPayment();
    await expectDbError(
      db().payment.update({ where: { id: payment.id }, data: { amount: 1 } }),
      /keeps its order, amount and provider/,
    );
    await expectDbError(
      db().payment.update({ where: { id: payment.id }, data: { provider: "paymob" } }),
      /keeps its order, amount and provider/,
    );
    await expectDbError(
      db().$executeRaw`UPDATE "payment" SET "currency" = 'USD' WHERE "id" = ${payment.id}::uuid`,
      /payment_currency_check|keeps its order/,
    );
  });
  it("lets a succeeded payment stay succeeded and requires proof of it", async () => {
    const { payment } = await aPayment();
    await expectDbError(
      db().payment.update({ where: { id: payment.id }, data: { status: "SUCCEEDED" } }),
      /payment_paid_check/,
    );
    await db().payment.update({
      where: { id: payment.id },
      data: { status: "SUCCEEDED", transactionId: "t1", paidAt: NOW },
    });
    await expectDbError(
      db().payment.update({
        where: { id: payment.id },
        data: { status: "FAILED", transactionId: null, paidAt: null },
      }),
      /succeeded payment cannot change state/,
    );
  });
  it("never deletes payments and keeps events append-only and unique per provider", async () => {
    const { payment } = await aPayment();
    await payments.applyGatewayEvent(event(payment, "PENDING"), { now: at(20) });
    await expectDbError(
      db().payment.delete({ where: { id: payment.id } }),
      /payments are never deleted/,
    );
    const ev = await db().paymentEvent.findFirstOrThrow();
    await expectDbError(
      db().paymentEvent.update({ where: { id: ev.id }, data: { outcome: "x" } }),
      /append-only/,
    );
    await expectDbError(db().paymentEvent.delete({ where: { id: ev.id } }), /append-only/);
    await expectDbError(
      db().paymentEvent.create({
        data: {
          provider: "mock",
          eventId: ev.eventId,
          kind: "PENDING",
          outcome: "x",
          createdAt: NOW,
        },
      }),
      /payment_event_provider_eventId_key|Unique constraint/,
    );
  });
  it("accepts only known providers, positive amounts and one attempt per gateway reference", async () => {
    const { placed, payment } = await aPayment();
    const base = {
      orderId: placed.orderId,
      amount: 100,
      expiresAt: NOW,
      createdAt: NOW,
      updatedAt: NOW,
    };
    await expectDbError(
      db().payment.create({ data: { ...base, provider: "stripe" } }),
      /payment_provider_check/,
    );
    await expectDbError(
      db().payment.create({ data: { ...base, provider: "mock", amount: 0 } }),
      /payment_amount_check/,
    );
    await expectDbError(
      db().payment.create({
        data: { ...base, provider: "mock", providerRef: payment.providerRef },
      }),
      /payment_provider_providerRef_key|Unique constraint/,
    );
  });
  it("lets the order's payment status move but still freezes everything else", async () => {
    const { placed } = await aPayment();
    await db().order.update({ where: { id: placed.orderId }, data: { paymentStatus: "PAID" } });
    await expectDbError(
      db().order.update({ where: { id: placed.orderId }, data: { total: 1 } }),
      /snapshot/,
    );
  });
});

describe("the webhook route", () => {
  const url = "http://localhost:3000/api/webhooks/payments/mock";
  const call = (rawBody: string, headers: Record<string, string> = {}, segment = "mock") =>
    route.POST(new Request(url, { method: "POST", body: rawBody, headers }), {
      params: Promise.resolve({ provider: segment }),
    });
  const signed = (rawBody: string) => ({
    [MOCK_SIGNATURE_HEADER]: signMockBody(rawBody, process.env.AUTH_SECRET as string),
  });
  const bodyFor = (
    p: { id: string; amount: number; providerRef: string | null },
    over: Record<string, unknown> = {},
  ) =>
    JSON.stringify({
      kind: "SUCCEEDED",
      providerRef: p.providerRef,
      merchantReference: p.id,
      transactionId: `tx-${p.id}`,
      amount: p.amount,
      currency: "EGP",
      ...over,
    });

  async function awaiting() {
    const s = await setup({ stock: 5, qty: 2 });
    const placed = await placeCard(s);
    const { payment } = await startAndGet(s, placed.orderId);
    return { s, placed, payment };
  }

  it("pays the order on a correctly signed callback, and answers 200 to a replay without changing anything", async () => {
    const { s, placed, payment } = await awaiting();
    const raw = bodyFor(payment);
    expect((await call(raw, signed(raw))).status).toBe(200);
    expect(await orderOf(placed.orderId)).toMatchObject({ paymentStatus: "PAID" });
    expect((await call(raw, signed(raw))).status).toBe(200);
    expect(await onHandOf(s.product.id)).toBe(3);
    expect(await db().paymentEvent.count()).toBe(1);
  });

  it("answers 401 to a missing, wrong or stale signature and pays nothing", async () => {
    const { placed, payment } = await awaiting();
    const raw = bodyFor(payment);
    expect((await call(raw)).status).toBe(401);
    expect((await call(raw, { [MOCK_SIGNATURE_HEADER]: "0".repeat(64) })).status).toBe(401);
    // a body edited after signing (the amount lowered) no longer matches its signature
    expect((await call(raw.replace(String(payment.amount), "1"), signed(raw))).status).toBe(401);
    expect(await orderOf(placed.orderId)).toMatchObject({ paymentStatus: "AWAITING" });
    expect(await db().paymentEvent.count()).toBe(0);
  });

  it("answers 400 to a signed body that is not a callback, 413 to an oversized one, 404 to another gateway", async () => {
    const junk = JSON.stringify({ hello: "world" });
    expect((await call(junk, signed(junk))).status).toBe(400);
    const big = "x".repeat(70 * 1024);
    expect((await call(big, signed(big))).status).toBe(413);
    const { payment } = await awaiting();
    const raw = bodyFor(payment);
    expect((await call(raw, signed(raw), "paymob")).status).toBe(404);
    expect((await call(raw, signed(raw), "stripe")).status).toBe(404);
  });

  it("answers 200 but never pays when a signed callback carries the wrong amount", async () => {
    const { placed, payment } = await awaiting();
    const raw = bodyFor(payment, { amount: 100 });
    expect((await call(raw, signed(raw))).status).toBe(200);
    expect(await orderOf(placed.orderId)).toMatchObject({ paymentStatus: "AWAITING" });
    expect((await db().paymentEvent.findFirstOrThrow()).outcome).toBe("amount_mismatch");
  });

  it("answers 5xx, not 200, when the database fails, so the gateway retries", async () => {
    const { payment } = await awaiting();
    const raw = bodyFor(payment);
    const spy = vi.spyOn(db(), "$transaction").mockRejectedValueOnce(new Error("connection lost"));
    expect((await call(raw, signed(raw))).status).toBe(500);
    spy.mockRestore();
    expect((await call(raw, signed(raw))).status).toBe(200);
  });
});
