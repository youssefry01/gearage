import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";
import { renderEmail } from "@/server/email/render";
import { db, makeProduct, resetData } from "./helpers";

// Real PostgreSQL. The rate limiter is allowed; sending is not under test (the row is).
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

const NOW = new Date("2026-12-03T10:00:00Z");
let n = 0;

async function setup(over: { stock?: number; price?: number } = {}) {
  n += 1;
  const user = await db().user.create({
    data: {
      name: "Mona Hassan",
      email: `mail${n}-${randomUUID().slice(0, 6)}@example.test`,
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
      floor: "3",
      apartment: "8",
      isDefault: true,
      createdAt: NOW,
      updatedAt: NOW,
    },
  });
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
  const product = await makeProduct({
    onHand: over.stock ?? 5,
    price: over.price ?? 20_000_00,
    categoryPath: "components/gpus",
  });
  await cart.addToCart(user.id, { productId: product.id, quantity: 2, seenPrice: null });
  return { user, address, product };
}

async function seen(userId: string) {
  const view = await cart.getCartView({
    userId,
    guestLines: [],
    governorate: "cairo",
    promoCode: null,
  });
  if (view.delivery.status !== "ok") throw new Error("test setup: no delivery");
  return view.totals.goodsTotal + view.delivery.fee;
}

const input = async (s: Awaited<ReturnType<typeof setup>>, over: Record<string, unknown> = {}) => ({
  userId: s.user.id,
  addressId: s.address.id,
  promoCode: null,
  expectedTotal:
    typeof over.expectedTotal === "number" ? over.expectedTotal : await seen(s.user.id),
  idempotencyKey: randomUUID(),
  paymentMethod: "COD" as const,
  locale: "en" as const,
  acceptedTerms: true,
  ...over,
});

const mails = () => db().emailOutbox.findMany({ where: { template: "order-placed" } });

beforeEach(async () => {
  await resetData();
  dispatched.length = 0;
});

describe("the order confirmation email", () => {
  it("is queued in the order's own transaction, built from the stored figures, and sent after the commit", async () => {
    const s = await setup();
    const placed = await orders.placeCodOrder(await input(s), { now: () => NOW });
    const rows = await mails();
    expect(rows).toHaveLength(1);
    const row = rows[0]!;
    expect(row.toEmail).toBe(s.user.email);
    expect(row.locale).toBe("en");
    const order = await db().order.findUniqueOrThrow({
      where: { id: placed.orderId },
      include: { items: true },
    });
    expect(row.payload).toMatchObject({
      number: order.number,
      subtotal: order.subtotal,
      discount: order.promoDiscount,
      shippingFee: order.shippingFee,
      shippingWaived: order.shippingWaived,
      total: order.total,
      paymentMethod: "COD",
      recipient: "Mona Hassan",
      address: {
        governorate: "cairo",
        city: "Nasr City",
        floor: "3",
        apartment: "8",
        landmark: null,
      },
      lines: [{ quantity: 2, lineTotal: order.items[0]!.lineSubtotal }],
    });
    expect((row.payload as { orderUrl: string }).orderUrl).toMatch(
      new RegExp(`/en/checkout/confirmation/${placed.orderId}$`),
    );
    expect(dispatched).toEqual([[row.id]]);
    // It renders (the outbox never keeps a row that cannot render) in both languages.
    for (const locale of ["en", "ar"] as const) {
      const r = await renderEmail("order-placed", locale, row.payload);
      expect(r.subject).toContain(String(order.number));
      expect(r.text).toContain(String(order.number));
    }
  });

  it("uses the order's language for the titles and the email", async () => {
    const s = await setup();
    await orders.placeCodOrder(await input(s, { locale: "ar" }), { now: () => NOW });
    const row = (await mails())[0]!;
    expect(row.locale).toBe("ar");
    const product = await db().product.findUniqueOrThrow({ where: { id: s.product.id } });
    expect((row.payload as { lines: { title: string }[] }).lines[0]!.title).toBe(product.titleAr);
    expect((row.payload as { orderUrl: string }).orderUrl).toContain("/ar/checkout/confirmation/");
  });

  it("is queued once for one idempotency key, however many times the order is submitted", async () => {
    const s = await setup();
    const first = await input(s);
    const a = await orders.placeCodOrder(first, { now: () => NOW });
    const b = await orders.placeCodOrder(first, { now: () => NOW });
    expect(b).toMatchObject({ orderId: a.orderId, created: false });
    expect(await mails()).toHaveLength(1);
    expect(dispatched).toHaveLength(1);
  });

  it("is queued once when ten identical submissions arrive at the same moment", async () => {
    const s = await setup();
    const same = await input(s);
    const results = await Promise.all(
      Array.from({ length: 10 }, () => orders.placeCodOrder(same, { now: () => NOW })),
    );
    expect(new Set(results.map((r) => r.orderId)).size).toBe(1);
    expect(await mails()).toHaveLength(1);
  });

  it("is never queued for an order that was refused, whatever the reason", async () => {
    const s = await setup();
    const refused = async (over: Record<string, unknown>) => {
      try {
        await orders.placeCodOrder(await input(s, over), { now: () => NOW });
      } catch (e) {
        expect(e).toBeInstanceOf(AppError);
        return;
      }
      throw new Error("expected a refusal");
    };
    await refused({ acceptedTerms: false }); // terms_not_accepted
    await refused({ expectedTotal: 1 }); // total_changed
    await db().inventory.update({ where: { productId: s.product.id }, data: { onHand: 0 } });
    await refused({ expectedTotal: 1 }); // the line is out of stock: cart_changed
    expect(await mails()).toHaveLength(0);
    expect(await db().order.count()).toBe(0);
    expect(dispatched).toHaveLength(0);
  });
});
