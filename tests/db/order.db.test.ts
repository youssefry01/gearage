import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildLineSnapshots, orderMoney, selfPart } from "@/domain/order";
import { SHIPPING_SETTINGS_KEY } from "@/domain/shipping";
import { AppError } from "@/lib/errors";
import { db, expectDbError, makeBundle, makeCategory, makeProduct, resetData } from "./helpers";

// Real PostgreSQL. Only the rate limiter is replaced (so a test can refuse a write and see who was counted).
let limiterAllows = true;
vi.mock("@/server/security/rate-limit/limiter", () => ({
  getLimiter: () => ({
    hit: async () => ({ allowed: limiterAllows, retryAfterSec: 60, unavailable: false }),
  }),
}));

// The confirmation email is queued inside the order transaction; sending it after the response is not under test here.
vi.mock("@/server/services/after-response", () => ({ dispatchAfterResponse: () => undefined }));

const cart = await import("@/server/services/cart.service");
const orders = await import("@/server/services/order.service");
const { saveSetting } = await import("@/server/services/admin-store.service");
const ME = { id: "00000000-0000-4000-8000-000000000001", label: "Sara" };
const orderRepo = await import("@/server/repositories/order.repository");
const { getDb } = await import("@/server/db");

const NOW = new Date("2026-12-01T10:00:00Z");
let n = 0;

async function makeUser(over: { emailVerified?: boolean } = {}) {
  n += 1;
  return db().user.create({
    data: {
      name: "Mona Hassan",
      email: `order${n}-${randomUUID().slice(0, 6)}@example.test`,
      emailVerified: over.emailVerified ?? true,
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

async function makeAddress(userId: string, governorate = "cairo") {
  return db().address.create({
    data: {
      userId,
      label: "Home",
      recipientName: "Mona Hassan",
      phone: "+201012345678",
      governorate,
      city: "Nasr City",
      area: "District 7",
      street: "Abbas El Akkad",
      building: "12",
      floor: "3",
      apartment: "8",
      landmark: "Near the mosque",
      isDefault: true,
      createdAt: NOW,
      updatedAt: NOW,
    },
  });
}

async function makeZone(governorates: string[] = ["cairo"], fee = 60_00) {
  const zone = await db().shippingZone.create({
    data: {
      code: `zone-${++n}`,
      nameEn: "Zone",
      nameAr: "منطقة",
      fee,
      etaMinDays: 1,
      etaMaxDays: 3,
      createdAt: NOW,
      updatedAt: NOW,
    },
  });
  for (const governorate of governorates)
    await db().shippingZoneGovernorate.create({ data: { governorate, zoneId: zone.id } });
  return zone;
}

async function makePromo(over: Record<string, unknown> = {}) {
  return db().promoCode.create({
    data: {
      code: `CODE${++n}`,
      description: "test",
      kind: "PERCENT",
      value: 1000,
      startsAt: new Date("2026-01-01T00:00:00Z"),
      createdAt: NOW,
      updatedAt: NOW,
      ...over,
    },
  });
}

/** A signed-in shopper with an address and a cart of the given [product, quantity] lines. */
async function shopper(lines: { id: string; qty: number }[] = []) {
  const user = await makeUser();
  const address = await makeAddress(user.id);
  for (const l of lines)
    await cart.addToCart(user.id, { productId: l.id, quantity: l.qty, seenPrice: null });
  return { user, address };
}

/** What the shopper would SEE on the review step: the cart's own total plus delivery (the same code path as the UI). */
async function seenTotal(userId: string, governorate = "cairo", promoCode: string | null = null) {
  const view = await cart.getCartView({ userId, guestLines: [], governorate, promoCode });
  if (view.delivery.status !== "ok") throw new Error("test setup: no delivery");
  return view.totals.goodsTotal + view.delivery.fee;
}

async function place(
  s: Awaited<ReturnType<typeof shopper>>,
  over: Partial<Parameters<typeof orders.placeCodOrder>[0]> = {},
) {
  return orders.placeCodOrder(
    {
      userId: s.user.id,
      addressId: s.address.id,
      promoCode: null,
      expectedTotal:
        over.expectedTotal ??
        (await seenTotal(s.user.id, s.address.governorate, over.promoCode ?? null)),
      idempotencyKey: randomUUID(),
      paymentMethod: "COD",
      locale: "en",
      acceptedTerms: true,
      ...over,
    },
    { now: () => NOW },
  );
}

const issueOf = async (promise: Promise<unknown>): Promise<string | undefined> => {
  try {
    await promise;
  } catch (e) {
    if (e instanceof AppError) return (e.details as { issue?: string } | undefined)?.issue;
    throw e;
  }
  return undefined;
};

const onHand = async (productId: string) =>
  (await db().inventory.findUnique({ where: { productId } }))?.onHand;

beforeEach(async () => {
  await resetData();
  limiterAllows = true;
  await makeZone(["cairo", "giza"]);
});

describe("placing a Cash on Delivery order", () => {
  it("snapshots the person, address, delivery, lines and terms; takes the stock; empties the cart", async () => {
    const gpu = await makeProduct({
      onHand: 5,
      price: 20_000_00,
      cost: 17_000_00,
      categoryPath: "components/gpus",
    });
    const s = await shopper([{ id: gpu.id, qty: 2 }]);
    const placed = await place(s, { locale: "ar" });
    expect(placed.created).toBe(true);
    expect(placed.number).toBeGreaterThanOrEqual(100001);

    const order = await db().order.findUniqueOrThrow({
      where: { id: placed.orderId },
      include: { items: { include: { components: true } }, events: true },
    });
    expect(order).toMatchObject({
      userId: s.user.id,
      status: "PENDING",
      paymentMethod: "COD",
      paymentStatus: "UNPAID",
      locale: "ar",
      customerName: "Mona Hassan",
      customerPhone: "+201012345678",
      shipName: "Mona Hassan",
      shipGovernorate: "cairo",
      shipCity: "Nasr City",
      shipLandmark: "Near the mosque",
      shippingBaseFee: 60_00,
      shippingFee: 60_00,
      shippingWaived: false,
      etaMinDays: 1,
      etaMaxDays: 3,
      subtotal: 40_000_00,
      promoCode: null,
      promoDiscount: 0,
      total: 40_060_00,
      termsVersion: "draft-2026-11",
    });
    expect(order.termsAcceptedAt).toEqual(NOW);
    expect(order.items).toHaveLength(1);
    expect(order.items[0]).toMatchObject({
      sku: gpu.sku,
      quantity: 2,
      unitPrice: 20_000_00,
      lineSubtotal: 40_000_00,
      lineTotal: 40_000_00,
    });
    expect(order.items[0]?.components).toHaveLength(1);
    expect(order.items[0]?.components[0]).toMatchObject({
      productId: gpu.id,
      quantity: 2,
      allocatedSubtotal: 40_000_00,
      costTotal: 34_000_00,
    });
    expect(order.events.map((e) => [e.fromStatus, e.toStatus])).toEqual([[null, "PENDING"]]);

    expect(await onHand(gpu.id)).toBe(3);
    const adj = await db().inventoryAdjustment.findMany({ where: { orderId: placed.orderId } });
    expect(adj).toHaveLength(1);
    expect(adj[0]).toMatchObject({ delta: -2, reason: "SOLD", onHandAfter: 3 });
    expect(await db().cartItem.count({ where: { cart: { userId: s.user.id } } })).toBe(0);
  });

  it("stores a bundle per component and takes each component's stock", async () => {
    const cpu = await makeProduct({ onHand: 10, price: 9_000_00, cost: 8_000_00 });
    const gpu = await makeProduct({ onHand: 10, price: 20_000_00, cost: 17_000_00 });
    const ram = await makeProduct({ onHand: 10, price: 2_500_00, cost: null });
    const bundle = await makeBundle({
      components: [{ product: cpu }, { product: gpu }, { product: ram, quantity: 2 }],
      price: 30_000_00,
    });
    const s = await shopper([{ id: bundle.id, qty: 2 }]);
    const placed = await place(s);
    const order = await db().order.findUniqueOrThrow({
      where: { id: placed.orderId },
      include: { items: { include: { components: { orderBy: { sortOrder: "asc" } } } } },
    });
    expect(order.subtotal).toBe(60_000_00);
    const item = order.items[0]!;
    expect(item).toMatchObject({
      type: "BUNDLE",
      quantity: 2,
      unitPrice: 30_000_00,
      warrantyMonths: 0,
    });
    expect(item.components.map((c) => [c.productId, c.quantity])).toEqual([
      [cpu.id, 2],
      [gpu.id, 2],
      [ram.id, 4],
    ]);
    expect(item.components.reduce((s2, c) => s2 + c.allocatedSubtotal, 0)).toBe(60_000_00);
    expect(item.components.find((c) => c.productId === ram.id)?.costTotal).toBeNull();
    expect(await onHand(cpu.id)).toBe(8);
    expect(await onHand(gpu.id)).toBe(8);
    expect(await onHand(ram.id)).toBe(6);
  });

  it("applies a code under the lock, counts the use, snapshots the promo share and uses the DISCOUNTED total for free shipping", async () => {
    await db().storeSetting.create({
      data: { key: SHIPPING_SETTINGS_KEY, value: { freeShippingThreshold: 5_000_00 } },
    });
    const p = await makeProduct({ onHand: 5, price: 5_500_00 });
    const code = await makePromo({ code: "TEN", value: 1000 });
    const s = await shopper([{ id: p.id, qty: 1 }]);
    // 5,500 EGP is over the threshold, but 10% off makes it 4,950: the fee must be charged.
    const placed = await place(s, { promoCode: "ten" });
    const order = await db().order.findUniqueOrThrow({
      where: { id: placed.orderId },
      include: { items: true },
    });
    expect(order).toMatchObject({
      promoCode: "TEN",
      promoDiscount: 550_00,
      subtotal: 5_500_00,
      shippingFee: 60_00,
      shippingWaived: false,
      total: 4_950_00 + 60_00,
    });
    expect(order.items[0]).toMatchObject({ promoShare: 550_00, lineTotal: 4_950_00 });
    const redemption = await db().promoRedemption.findUniqueOrThrow({
      where: { orderId: placed.orderId },
    });
    expect(redemption).toMatchObject({
      promoCodeId: code.id,
      userId: s.user.id,
      amount: 550_00,
      releasedAt: null,
    });
  });

  it("waives the fee when the discounted goods still reach the threshold", async () => {
    await db().storeSetting.create({
      data: { key: SHIPPING_SETTINGS_KEY, value: { freeShippingThreshold: 5_000_00 } },
    });
    const p = await makeProduct({ onHand: 5, price: 6_000_00 });
    const s = await shopper([{ id: p.id, qty: 1 }]);
    const placed = await place(s);
    const order = await db().order.findUniqueOrThrow({ where: { id: placed.orderId } });
    expect(order).toMatchObject({
      shippingWaived: true,
      shippingFee: 0,
      shippingBaseFee: 60_00,
      total: 6_000_00,
    });
  });

  it("refuses when the total the shopper saw is not the total the server computes, and changes nothing", async () => {
    const p = await makeProduct({ onHand: 5, price: 1_000_00 });
    const s = await shopper([{ id: p.id, qty: 1 }]);
    const stale = await seenTotal(s.user.id);
    await db().product.update({ where: { id: p.id }, data: { price: 1_200_00 } });
    expect(await issueOf(place(s, { expectedTotal: stale }))).toBe("total_changed");
    expect(await db().order.count()).toBe(0);
    expect(await onHand(p.id)).toBe(5);
    expect(await db().cartItem.count({ where: { cart: { userId: s.user.id } } })).toBe(1);
  });

  it("refuses a cart whose line changed (reduced, out of stock, archived) instead of silently selling less", async () => {
    const a = await makeProduct({ onHand: 5 });
    const b = await makeProduct({ onHand: 5 });
    const s = await shopper([
      { id: a.id, qty: 3 },
      { id: b.id, qty: 1 },
    ]);
    const expected = await seenTotal(s.user.id);
    await db().inventory.update({ where: { productId: a.id }, data: { onHand: 1 } });
    expect(await issueOf(place(s, { expectedTotal: expected }))).toBe("cart_changed");
    await db().inventory.update({ where: { productId: a.id }, data: { onHand: 5 } });
    await db().product.update({ where: { id: b.id }, data: { status: "ARCHIVED" } });
    expect(await issueOf(place(s, { expectedTotal: expected }))).toBe("cart_changed");
    expect(await db().order.count()).toBe(0);
  });

  it("refuses while orders are paused, for one product or the whole store, and takes them again afterwards", async () => {
    const p = await makeProduct({ price: 500_00, onHand: 5 });
    const s = await shopper([{ id: p.id, qty: 1 }]);
    const expectedTotal = await seenTotal(s.user.id);
    const tryIt = () => issueOf(place(s, { expectedTotal }));

    await db().product.update({ where: { id: p.id }, data: { ordersPaused: true } });
    expect(await tryIt()).toBe("cart_changed");
    expect(
      await issueOf(cart.addToCart(s.user.id, { productId: p.id, quantity: 1, seenPrice: null })),
    ).toBe("out_of_stock");
    await db().product.update({ where: { id: p.id }, data: { ordersPaused: false } });

    await saveSetting("ordering", { paused: true, note: {} }, ME, NOW);
    expect(await tryIt()).toBe("orders_paused");
    expect(await db().order.count()).toBe(0);
    expect(await onHand(p.id)).toBe(5);
    await saveSetting("ordering", { paused: false, note: {} }, ME, NOW);
    expect(await tryIt()).toBeUndefined();
    expect(await db().order.count()).toBe(1);
  });

  it("refuses an empty cart, another person's address, an unverified account, missing terms and no delivery zone", async () => {
    const p = await makeProduct({ onHand: 5 });
    const empty = await shopper();
    expect(await issueOf(place(empty, { expectedTotal: 1 }))).toBe("cart_empty");

    const mine = await shopper([{ id: p.id, qty: 1 }]);
    const stranger = await makeUser();
    const theirs = await makeAddress(stranger.id);
    expect(await issueOf(place(mine, { addressId: theirs.id }))).toBe("address_unavailable");
    expect(await issueOf(place(mine, { acceptedTerms: false }))).toBe("terms_not_accepted");

    const unverified = await makeUser({ emailVerified: false });
    const addr = await makeAddress(unverified.id);
    await cart.addToCart(unverified.id, { productId: p.id, quantity: 1, seenPrice: null });
    expect(await issueOf(place({ user: unverified, address: addr }, { expectedTotal: 1 }))).toBe(
      "email_unverified",
    );

    const far = await makeUser();
    const farAddress = await makeAddress(far.id, "aswan");
    await cart.addToCart(far.id, { productId: p.id, quantity: 1, seenPrice: null });
    expect(await issueOf(place({ user: far, address: farAddress }, { expectedTotal: 1 }))).toBe(
      "delivery_unavailable",
    );
    expect(await db().order.count()).toBe(0);
  });

  it("gives ONE answer for a code that is unknown, expired, used up or wrong", async () => {
    const p = await makeProduct({ onHand: 9, price: 1_000_00 });
    await makePromo({ code: "OLD", expiresAt: new Date("2026-02-01T00:00:00Z") });
    await makePromo({ code: "BELOW", minOrder: 9_000_00 });
    const s = await shopper([{ id: p.id, qty: 1 }]);
    const expected = await seenTotal(s.user.id);
    for (const code of ["NOPE123", "OLD", "BELOW", "!!", "x".repeat(70)])
      expect(await issueOf(place(s, { promoCode: code, expectedTotal: expected }))).toBe(
        "promo_unavailable",
      );
    expect(await db().order.count()).toBe(0);
  });

  it("is idempotent: the same key twice (or ten times at once) is ONE order and one stock decrement", async () => {
    const p = await makeProduct({ onHand: 5, price: 1_000_00 });
    const s = await shopper([{ id: p.id, qty: 1 }]);
    const key = randomUUID();
    const first = await place(s, { idempotencyKey: key });
    const again = await place(s, { idempotencyKey: key, expectedTotal: 1 });
    expect(again).toEqual({ orderId: first.orderId, number: first.number, created: false });
    expect(await onHand(p.id)).toBe(4);

    const t = await shopper([{ id: p.id, qty: 1 }]);
    const expected = await seenTotal(t.user.id);
    const key2 = randomUUID();
    const results = await Promise.allSettled(
      Array.from({ length: 10 }, () => place(t, { idempotencyKey: key2, expectedTotal: expected })),
    );
    const ok = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    expect(ok.length).toBeGreaterThanOrEqual(1);
    expect(new Set(ok.map((o) => o.orderId)).size).toBe(1);
    expect(await db().order.count({ where: { userId: t.user.id } })).toBe(1);
    expect(await onHand(p.id)).toBe(3);
  });

  it("never oversells: two shoppers racing for the last unit, exactly one order", async () => {
    const p = await makeProduct({ onHand: 1, price: 1_000_00 });
    const a = await shopper([{ id: p.id, qty: 1 }]);
    const b = await shopper([{ id: p.id, qty: 1 }]);
    const [ea, eb] = [await seenTotal(a.user.id), await seenTotal(b.user.id)];
    const results = await Promise.allSettled([
      place(a, { expectedTotal: ea }),
      place(b, { expectedTotal: eb }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await db().order.count()).toBe(1);
    expect(await onHand(p.id)).toBe(0);
    // The loser keeps their cart and has no half-order.
    const loser = results[0]?.status === "fulfilled" ? b : a;
    expect(await db().cartItem.count({ where: { cart: { userId: loser.user.id } } })).toBe(1);
  });

  it("a code with ONE use left goes to exactly one of two racing orders; the loser rolls back completely", async () => {
    const p = await makeProduct({ onHand: 5, price: 1_000_00 });
    await makePromo({ code: "LASTONE", usageLimit: 1 });
    const a = await shopper([{ id: p.id, qty: 1 }]);
    const b = await shopper([{ id: p.id, qty: 1 }]);
    const [ea, eb] = [
      await seenTotal(a.user.id, "cairo", "LASTONE"),
      await seenTotal(b.user.id, "cairo", "LASTONE"),
    ];
    const results = await Promise.allSettled([
      place(a, { promoCode: "LASTONE", expectedTotal: ea }),
      place(b, { promoCode: "LASTONE", expectedTotal: eb }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await db().promoRedemption.count()).toBe(1);
    expect(await db().order.count()).toBe(1);
    expect(await onHand(p.id)).toBe(4); // the loser's stock decrement was rolled back too
  });

  it("per-person limit: a second order with a once-per-person code is refused", async () => {
    const p = await makeProduct({ onHand: 9, price: 1_000_00 });
    await makePromo({ code: "ONCE", perUserLimit: 1 });
    const s = await shopper([{ id: p.id, qty: 1 }]);
    await place(s, { promoCode: "ONCE" });
    await cart.addToCart(s.user.id, { productId: p.id, quantity: 1, seenPrice: null });
    expect(
      await issueOf(place(s, { promoCode: "ONCE", expectedTotal: await seenTotal(s.user.id) })),
    ).toBe("promo_unavailable");
  });

  it("opposite cart orders over the same products never deadlock (40 concurrent pairs)", async () => {
    const x = await makeProduct({ onHand: 1000, price: 100_00 });
    const y = await makeProduct({ onHand: 1000, price: 100_00 });
    const z = await makeProduct({ onHand: 1000, price: 100_00 });
    for (let round = 0; round < 8; round += 1) {
      const people = await Promise.all(
        [0, 1, 2, 3, 4].map((i) =>
          shopper(
            i % 2 === 0
              ? [
                  { id: x.id, qty: 1 },
                  { id: y.id, qty: 1 },
                  { id: z.id, qty: 1 },
                ]
              : [
                  { id: z.id, qty: 1 },
                  { id: y.id, qty: 1 },
                  { id: x.id, qty: 1 },
                ],
          ),
        ),
      );
      const totals = await Promise.all(people.map((p) => seenTotal(p.user.id)));
      const results = await Promise.allSettled(
        people.map((p, i) => place(p, { expectedTotal: totals[i]! })),
      );
      for (const r of results) expect(r.status).toBe("fulfilled");
    }
    expect(await onHand(x.id)).toBe(1000 - 40);
  });

  it("is rate limited per account", async () => {
    const p = await makeProduct({ onHand: 5 });
    const s = await shopper([{ id: p.id, qty: 1 }]);
    limiterAllows = false;
    await expect(place(s, { expectedTotal: 1 })).rejects.toMatchObject({ code: "RATE_LIMITED" });
    expect(await db().order.count()).toBe(0);
  });
});

describe("cancelling an order", () => {
  it("gives the units back per component, releases the promo use, records the event and is idempotent", async () => {
    const cpu = await makeProduct({ onHand: 5, price: 9_000_00 });
    const gpu = await makeProduct({ onHand: 5, price: 20_000_00 });
    const bundle = await makeBundle({
      components: [{ product: cpu }, { product: gpu, quantity: 2 }],
      price: 45_000_00,
    });
    await makePromo({ code: "FIXED", kind: "FIXED", value: 500_00, usageLimit: 1 });
    const s = await shopper([{ id: bundle.id, qty: 1 }]);
    const placed = await place(s, { promoCode: "FIXED" });
    expect(await onHand(cpu.id)).toBe(4);
    expect(await onHand(gpu.id)).toBe(3);

    expect(
      await orders.cancelOrderByCustomer(s.user.id, placed.orderId, { now: () => NOW }),
    ).toEqual({ status: "cancelled" });
    expect(await onHand(cpu.id)).toBe(5);
    expect(await onHand(gpu.id)).toBe(5);
    const order = await db().order.findUniqueOrThrow({
      where: { id: placed.orderId },
      include: { events: { orderBy: { createdAt: "asc" } } },
    });
    expect(order.status).toBe("CANCELLED");
    expect(order.cancelledAt).toEqual(NOW);
    expect(order.events.map((e) => e.toStatus)).toEqual(["PENDING", "CANCELLED"]);
    const reasons = await db().inventoryAdjustment.findMany({
      where: { orderId: placed.orderId },
      orderBy: { createdAt: "asc" },
    });
    expect(reasons.filter((r) => r.reason === "CANCEL_RESTOCK")).toHaveLength(2);
    const redemption = await db().promoRedemption.findUniqueOrThrow({
      where: { orderId: placed.orderId },
    });
    expect(redemption.releasedAt).not.toBeNull();

    // Idempotent: nothing is given back twice.
    expect(await orders.cancelOrderByCustomer(s.user.id, placed.orderId)).toEqual({
      status: "already_cancelled",
    });
    expect(await onHand(gpu.id)).toBe(5);

    // The released use can be taken by someone else (usage limit 1).
    const other = await shopper([{ id: cpu.id, qty: 1 }]);
    await place(other, { promoCode: "FIXED" });
    expect(await db().promoRedemption.count({ where: { releasedAt: null } })).toBe(1);
  });

  it("queues one cancellation email in the same transaction, to the order's address and language, once", async () => {
    const p = await makeProduct({ onHand: 5, price: 1_000_00 });
    const s = await shopper([{ id: p.id, qty: 1 }]);
    const placed = await place(s, { locale: "ar" });
    const before = await db().emailOutbox.count({ where: { template: "order-cancelled" } });
    expect(before).toBe(0);
    await orders.cancelOrderByCustomer(s.user.id, placed.orderId, { now: () => NOW });
    const rows = await db().emailOutbox.findMany({ where: { template: "order-cancelled" } });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ toEmail: s.user.email, locale: "ar", status: "PENDING" });
    expect(rows[0]?.payload).toMatchObject({ reason: "customer", paymentMethod: "COD" });
    expect(JSON.stringify(rows[0]?.payload)).toContain(`/ar/account/orders/${placed.orderId}`);
    // A second cancel is a no-op: no second email.
    await orders.cancelOrderByCustomer(s.user.id, placed.orderId);
    expect(await db().emailOutbox.count({ where: { template: "order-cancelled" } })).toBe(1);
  });

  it("queues no cancellation email when the cancel is refused or the order is not the caller's", async () => {
    const p = await makeProduct({ onHand: 5 });
    const s = await shopper([{ id: p.id, qty: 1 }]);
    const placed = await place(s);
    const stranger = await makeUser();
    await orders.cancelOrderByCustomer(stranger.id, placed.orderId).catch(() => undefined);
    await db().order.update({ where: { id: placed.orderId }, data: { status: "CONFIRMED" } });
    await orders.cancelOrderByCustomer(s.user.id, placed.orderId).catch(() => undefined);
    expect(await db().emailOutbox.count({ where: { template: "order-cancelled" } })).toBe(0);
  });

  it("is NOT_FOUND for another person's order and for an unknown id (nothing is learned)", async () => {
    const p = await makeProduct({ onHand: 5 });
    const mine = await shopper([{ id: p.id, qty: 1 }]);
    const placed = await place(mine);
    const stranger = await makeUser();
    await expect(orders.cancelOrderByCustomer(stranger.id, placed.orderId)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(orders.cancelOrderByCustomer(mine.user.id, randomUUID())).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect((await db().order.findUniqueOrThrow({ where: { id: placed.orderId } })).status).toBe(
      "PENDING",
    );
    expect(await onHand(p.id)).toBe(4);
  });

  it("a shopper cannot cancel once the order is confirmed", async () => {
    const p = await makeProduct({ onHand: 5 });
    const s = await shopper([{ id: p.id, qty: 1 }]);
    const placed = await place(s);
    await db().order.update({ where: { id: placed.orderId }, data: { status: "CONFIRMED" } });
    expect(await issueOf(orders.cancelOrderByCustomer(s.user.id, placed.orderId))).toBe(
      "not_cancellable",
    );
    expect(await onHand(p.id)).toBe(4);
  });

  it("two cancels at once give the stock back once", async () => {
    const p = await makeProduct({ onHand: 5 });
    const s = await shopper([{ id: p.id, qty: 2 }]);
    const placed = await place(s);
    await Promise.all([
      orders.cancelOrderByCustomer(s.user.id, placed.orderId),
      orders.cancelOrderByCustomer(s.user.id, placed.orderId),
    ]);
    expect(await onHand(p.id)).toBe(5);
    expect(
      await db().inventoryAdjustment.count({
        where: { orderId: placed.orderId, reason: "CANCEL_RESTOCK" },
      }),
    ).toBe(1);
  });
});

describe("reading orders", () => {
  it("lists only the person's own orders, newest first, in pages, and details only their own", async () => {
    const p = await makeProduct({ onHand: 99, price: 1_000_00 });
    const s = await shopper();
    const ids: string[] = [];
    for (let i = 0; i < 23; i += 1) {
      await cart.addToCart(s.user.id, { productId: p.id, quantity: 1, seenPrice: null });
      const placed = await orders.placeCodOrder(
        {
          userId: s.user.id,
          addressId: s.address.id,
          promoCode: null,
          expectedTotal: await seenTotal(s.user.id),
          idempotencyKey: randomUUID(),
          paymentMethod: "COD",
          locale: "en",
          acceptedTerms: true,
        },
        { now: () => new Date(NOW.getTime() + i * 1000) },
      );
      ids.push(placed.orderId);
    }
    const other = await shopper([{ id: p.id, qty: 1 }]);
    await place(other);

    const page1 = await orders.listMyOrders(s.user.id);
    expect(page1).toMatchObject({ total: 23, page: 1, pages: 3 });
    expect(page1.orders).toHaveLength(10);
    expect(page1.orders[0]?.id).toBe(ids[22]);
    expect(page1.orders[0]).toMatchObject({ itemCount: 1, otherLines: 0, status: "PENDING" });
    const page2 = await orders.listMyOrders(s.user.id, 2);
    expect(page2.orders.map((o) => o.id)).toEqual(ids.slice(3, 13).reverse());
    const page3 = await orders.listMyOrders(s.user.id, 3);
    expect(page3.orders.map((o) => o.id)).toEqual([ids[2], ids[1], ids[0]]);
    // No page repeats or skips a row, and the person's other orders never appear.
    expect(new Set([...page1.orders, ...page2.orders, ...page3.orders].map((o) => o.id)).size).toBe(
      23,
    );
    // A page past the end is the last page; nonsense is page 1; a person with no orders gets one empty page.
    expect((await orders.listMyOrders(s.user.id, 99)).page).toBe(3);
    expect((await orders.listMyOrders(s.user.id, 0)).page).toBe(1);
    expect((await orders.listMyOrders(s.user.id, Number.NaN)).page).toBe(1);
    const none = await makeUser();
    expect(await orders.listMyOrders(none.id)).toMatchObject({
      orders: [],
      total: 0,
      page: 1,
      pages: 1,
    });
    expect(await orders.listMyOrders(other.user.id)).toMatchObject({ total: 1 });

    const mine = await orders.getMyOrder(s.user.id, ids[0]!);
    expect(mine.items).toHaveLength(1);
    await expect(orders.getMyOrder(other.user.id, ids[0]!)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(orders.getMyOrder(s.user.id, "not-a-uuid")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});

describe("an order is a snapshot (database guards)", () => {
  async function placed() {
    const p = await makeProduct({ onHand: 5, price: 1_000_00, categoryPath: "components/cpus" });
    const s = await shopper([{ id: p.id, qty: 1 }]);
    return { p, s, order: await place(s) };
  }

  it("later catalog, address and account edits change nothing on a past order", async () => {
    const { p, s, order } = await placed();
    await db().product.update({
      where: { id: p.id },
      data: { titleEn: "Renamed", price: 9_999_00, sku: "NEWSKU" },
    });
    await db().address.update({
      where: { id: s.address.id },
      data: { street: "Moved", governorate: "giza" },
    });
    await db().shippingZone.updateMany({ data: { fee: 99_00 } });
    const row = await db().order.findUniqueOrThrow({
      where: { id: order.orderId },
      include: { items: true },
    });
    expect(row.shipStreet).toBe("Abbas El Akkad");
    expect(row.shipGovernorate).toBe("cairo");
    expect(row.shippingFee).toBe(60_00);
    expect(row.items[0]).toMatchObject({ sku: p.sku, unitPrice: 1_000_00 });
    expect(row.items[0]?.titleEn).toBe(p.titleEn);
  });

  it("the database refuses to rewrite or delete a past order, its lines, parts and history", async () => {
    const { order } = await placed();
    await expectDbError(
      db().order.update({ where: { id: order.orderId }, data: { total: 1 } }),
      /snapshot/,
    );
    await expectDbError(
      db().order.update({ where: { id: order.orderId }, data: { shipStreet: "Elsewhere" } }),
      /snapshot/,
    );
    await expectDbError(db().order.delete({ where: { id: order.orderId } }), /never deleted/);
    await expectDbError(
      db().orderItem.updateMany({ where: { orderId: order.orderId }, data: { unitPrice: 1 } }),
      /snapshot/,
    );
    await expectDbError(
      db().orderItemComponent.updateMany({ data: { allocatedSubtotal: 0 } }),
      /snapshot/,
    );
    await expectDbError(db().orderStatusEvent.updateMany({ data: { note: "x" } }), /append-only/);
    await expectDbError(db().orderStatusEvent.deleteMany({}), /append-only/);
    // Status is the one thing that moves.
    await db().order.update({ where: { id: order.orderId }, data: { status: "CONFIRMED" } });
  });

  it("tracking is the one part of a past order that may be written, and the database checks its shape", async () => {
    const { s, order } = await placed();
    const before = await orders.getMyOrder(s.user.id, order.orderId);
    expect(before).toMatchObject({ trackingCarrier: null, trackingNumber: null });
    await db().order.update({
      where: { id: order.orderId },
      data: { status: "CONFIRMED" },
    });
    await db().order.update({
      where: { id: order.orderId },
      data: { trackingCarrier: "Bosta", trackingNumber: "BO-123456" },
    });
    const after = await orders.getMyOrder(s.user.id, order.orderId);
    expect(after).toMatchObject({ trackingCarrier: "Bosta", trackingNumber: "BO-123456" });
    // Everything else stays a snapshot, even in the same statement as a tracking change.
    await expectDbError(
      db().order.update({
        where: { id: order.orderId },
        data: { trackingNumber: "BO-2", total: 1 },
      }),
      /snapshot/,
    );
    // Shape: a courier needs a number, and neither may be empty or longer than 64 characters.
    await expectDbError(
      db().order.update({
        where: { id: order.orderId },
        data: { trackingCarrier: "Bosta", trackingNumber: null },
      }),
      /customer_order_tracking_check/,
    );
    await expectDbError(
      db().order.update({ where: { id: order.orderId }, data: { trackingNumber: "" } }),
      /customer_order_tracking_check/,
    );
    await expectDbError(
      db().order.update({ where: { id: order.orderId }, data: { trackingNumber: "x".repeat(65) } }),
      /customer_order_tracking_check/,
    );
  });

  it("deleting the account keeps the order, with its own copy of who bought", async () => {
    const { s, order } = await placed();
    await db().user.delete({ where: { id: s.user.id } });
    const row = await db().order.findUniqueOrThrow({ where: { id: order.orderId } });
    expect(row.userId).toBeNull();
    expect(row.customerName).toBe("Mona Hassan");
    expect(row.customerEmail).toContain("@example.test");
  });

  it("cannot cancel by a status update that skips the money checks: a CANCELLED order needs its time and vice versa", async () => {
    const { order } = await placed();
    await expectDbError(
      db().order.update({ where: { id: order.orderId }, data: { status: "CANCELLED" } }),
      /customer_order_cancelled_check/,
    );
    await expectDbError(
      db().order.update({ where: { id: order.orderId }, data: { cancelledAt: NOW } }),
      /customer_order_cancelled_check/,
    );
  });
});

describe("totals are checked by the database at commit", () => {
  async function newOrder(
    userId: string,
    productId: string,
    tweak: { subtotal?: number; dropLines?: boolean } = {},
  ) {
    const lines = buildLineSnapshots(
      [
        {
          productId,
          type: "PHYSICAL",
          sku: "S1",
          titleEn: "T",
          titleAr: "ت",
          brandEn: null,
          brandAr: null,
          unitPrice: 1_000_00,
          quantity: 1,
          parts: [
            selfPart({
              productId,
              sku: "S1",
              titleEn: "T",
              titleAr: "ت",
              unitPrice: 1_000_00,
              unitCost: null,
              taxClass: "STANDARD",
              warrantyMonths: 0,
            }),
          ],
        },
      ],
      new Map(),
    );
    const money = orderMoney(lines, 60_00);
    const subtotal = tweak.subtotal ?? money.subtotal;
    return {
      userId,
      customerName: "A B",
      customerEmail: "a@example.test",
      customerPhone: "+201012345678",
      locale: "en" as const,
      paymentMethod: "COD" as const,
      ship: {
        name: "A B",
        phone: "+201012345678",
        governorate: "cairo",
        city: "c",
        area: "a",
        street: "s",
        building: "1",
        floor: null,
        apartment: null,
        landmark: null,
      },
      shippingZoneCode: "z",
      shippingBaseFee: 60_00,
      shippingFee: 60_00,
      shippingWaived: false,
      etaMinDays: 1,
      etaMaxDays: 2,
      subtotal,
      promoCode: null,
      promoDiscount: 0,
      total: subtotal + 60_00,
      vatTotal: tweak.dropLines ? 0 : money.vatTotal,
      termsVersion: "t",
      idempotencyKey: randomUUID(),
      lines: tweak.dropLines ? [] : lines,
    };
  }

  it("commits a consistent order", async () => {
    const user = await makeUser();
    const p = await makeProduct({ onHand: 1 });
    const order = await newOrder(user.id, p.id);
    const row = await getDb().$transaction((tx) => orderRepo.insertOrder(tx, order, NOW));
    expect(row.number).toBeGreaterThanOrEqual(100001);
  });

  it("refuses an order whose subtotal is not the sum of its lines", async () => {
    const user = await makeUser();
    const p = await makeProduct({ onHand: 1 });
    const order = await newOrder(user.id, p.id, { subtotal: 1_000_00 + 1 });
    await expectDbError(
      getDb().$transaction((tx) => orderRepo.insertOrder(tx, order, NOW)),
      /totals do not match its lines/,
    );
    expect(await db().order.count()).toBe(0);
  });

  it("refuses an order with no lines", async () => {
    const user = await makeUser();
    const p = await makeProduct({ onHand: 1 });
    const order = await newOrder(user.id, p.id, { dropLines: true, subtotal: 0 });
    await expectDbError(
      getDb().$transaction((tx) => orderRepo.insertOrder(tx, order, NOW)),
      /has no lines/,
    );
  });

  it("refuses a total that is not goods - promo + delivery (CHECK)", async () => {
    const user = await makeUser();
    const p = await makeProduct({ onHand: 1 });
    const order = { ...(await newOrder(user.id, p.id)), total: 1 };
    await expectDbError(
      getDb().$transaction((tx) => orderRepo.insertOrder(tx, order, NOW)),
      /customer_order_money_check/,
    );
  });

  it("refuses a waived fee that is not zero, and a code without a discount (CHECK)", async () => {
    const user = await makeUser();
    const p = await makeProduct({ onHand: 1 });
    const waived = { ...(await newOrder(user.id, p.id)), shippingWaived: true };
    await expectDbError(
      getDb().$transaction((tx) => orderRepo.insertOrder(tx, waived, NOW)),
      /customer_order_shipping_check/,
    );
    const code = { ...(await newOrder(user.id, p.id)), promoCode: "X1X" };
    await expectDbError(
      getDb().$transaction((tx) => orderRepo.insertOrder(tx, code, NOW)),
      /customer_order_money_check/,
    );
  });

  it("the foreign keys that waited for the order table now hold", async () => {
    const promo = await makePromo();
    await expectDbError(
      db().promoRedemption.create({
        data: { promoCodeId: promo.id, orderId: randomUUID(), amount: 1, redeemedAt: NOW },
      }),
      /promo_redemption_orderId_fkey/,
    );
    const p = await makeProduct({ onHand: 1 });
    await expectDbError(
      db().stockReservation.create({
        data: { productId: p.id, quantity: 1, expiresAt: NOW, orderId: randomUUID() },
      }),
      /stock_reservation_orderId_fkey/,
    );
    await expectDbError(
      db().inventoryAdjustment.create({
        data: { productId: p.id, delta: 1, onHandAfter: 2, reason: "OTHER", orderId: randomUUID() },
      }),
      /inventory_adjustment_orderId_fkey/,
    );
  });

  it("the order number sequence starts at 100001 and has no brand prefix", async () => {
    const user = await makeUser();
    const p = await makeProduct({ onHand: 1 });
    const a = await getDb().$transaction(async (tx) =>
      orderRepo.insertOrder(tx, await newOrder(user.id, p.id), NOW),
    );
    const b = await getDb().$transaction(async (tx) =>
      orderRepo.insertOrder(tx, await newOrder(user.id, p.id), NOW),
    );
    expect(b.number).toBe(a.number + 1);
    expect(a.number).toBeGreaterThanOrEqual(100001);
  });
});

void makeCategory;
