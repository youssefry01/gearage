import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GatewayEvent } from "@/domain/payment";
import { db, expectDbError, makeBundle, makeProduct, resetData } from "./helpers";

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
const invoices = await import("@/server/services/invoice.service");
const seller = await import("@/server/services/seller.service");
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
  await db().storeSetting.deleteMany({ where: { key: "seller" } });
});

const SELLER = {
  legalName: { en: "Example Trading LLC", ar: "شركة المثال للتجارة" },
  address: { en: "1 Example St, Cairo", ar: "١ شارع المثال، القاهرة" },
  taxRegistrationNumber: "123-456-789",
};

/** Staff approve and receive a return. */
async function accept(number: number, days: number) {
  await staff.decideReturn(number, "approve", null, day(days));
  await staff.receiveReturn(number, {}, day(days));
}

const docs = async (o: { user: { id: string }; orderId: string }) =>
  (await invoices.getDocuments(o.user.id, o.orderId, day(3)))!;

describe("invoices", () => {
  it("is issued in the delivery transaction, once, with the seller of that day", async () => {
    await seller.saveSeller(SELLER);
    const order = await delivered();
    expect(await db().invoice.count()).toBe(1);
    await seller.saveSeller({ ...SELLER, legalName: { en: "Renamed", ar: "اسم جديد" } });
    const view = await docs(order);
    expect(view.invoice.seller?.legalName.en).toBe("Example Trading LLC");
    expect(view.invoice.issuedAt).toEqual(NOW);
    expect(view.creditNotes).toEqual([]);
    expect(await db().invoice.count()).toBe(1);
  });

  it("does not exist before delivery, and is nobody else's", async () => {
    const product = await makeProduct({ price: 500_00, onHand: 5 });
    const order = await place("COD", product.id);
    expect(await invoices.getDocuments(order.user.id, order.orderId)).toBeNull();
    expect(await db().invoice.count()).toBe(0);
    const stranger = await makeUser();
    await expect(invoices.getDocuments(stranger.id, order.orderId)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await deliver(order.number);
    await expect(invoices.getDocuments(stranger.id, order.orderId)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("is issued on first view for an order delivered before invoices existed, once under a race", async () => {
    const order = await delivered();
    await db().$executeRawUnsafe(`TRUNCATE "credit_note", "invoice"`);
    const [a, b] = await Promise.all([docs(order), docs(order)]);
    expect(a.invoice.number).toBe(b.invoice.number);
    expect(a.invoice.seller).toBeNull();
    expect(await db().invoice.count()).toBe(1);
  });

  it("issues one credit note per received return; together they credit exactly what was paid", async () => {
    const order = await delivered();
    const first = await ask(order, [{ componentId: order.partId, quantity: 1 }]);
    await staff.decideReturn(first.number, "approve", null, day(1));
    expect(await db().creditNote.count()).toBe(0);
    await staff.receiveReturn(first.number, {}, day(1));
    expect(await db().creditNote.count()).toBe(1);

    const second = await ask(order, [{ componentId: order.partId, quantity: 1 }], {}, day(2));
    await accept(second.number, 2);

    const view = await docs(order);
    const paid = await orderOf(order.orderId);
    const [part] = await partsOf(order.orderId);
    expect(view.creditNotes.map((n) => n.returnNumber)).toEqual([first.number, second.number]);
    expect(view.creditNotes[0]!.shipping).toBe(0);
    expect(view.credited).toBe(view.creditNotes[0]!.total + view.creditNotes[1]!.total);
    expect(view.creditNotes.reduce((n, c) => n + c.total - c.shipping, 0)).toBe(
      part!.allocatedTotal,
    );
    expect(view.creditNotes.reduce((n, c) => n + c.vat, 0)).toBe(paid.vatTotal);
    // The invoice itself is the sale as made.
    expect(view.order.total).toBe(paid.total);
  });

  it("credits one part of a bundle and the delivery fee of a whole return", async () => {
    const cpu = await makeProduct({ price: 700_00, onHand: 5 });
    const ram = await makeProduct({ price: 150_00, onHand: 9 });
    const bundle = await makeBundle({
      mode: "DISCOUNT_PERCENT",
      bps: 1000,
      components: [{ product: cpu }, { product: ram, quantity: 2 }],
    });
    const order = await place("COD", bundle.id);
    await deliver(order.number);
    const parts = await partsOf(order.orderId);
    const whole = await ask(
      order,
      parts.map((p) => ({ componentId: p.id, quantity: p.quantity })),
    );
    await accept(whole.number, 1);
    const view = await docs(order);
    const [note] = view.creditNotes;
    expect(note!.lines).toHaveLength(2);
    expect(note!.shipping).toBe(FEE);
    expect(note!.total).toBe(view.order.total);
    expect(note!.vat).toBe(view.order.vatTotal);
    expect(view.credited).toBe(view.order.total);
  });

  it("can never be changed or deleted", async () => {
    const order = await delivered();
    const request = await ask(order, [{ componentId: order.partId, quantity: 1 }]);
    await accept(request.number, 1);
    const invoice = await db().invoice.findFirstOrThrow();
    const note = await db().creditNote.findFirstOrThrow();
    const rule = /never changed or deleted/;
    await expectDbError(
      db().invoice.update({ where: { id: invoice.id }, data: { issuedAt: new Date() } }),
      rule,
    );
    await expectDbError(db().creditNote.delete({ where: { id: note.id } }), rule);
    await expectDbError(
      db().creditNote.update({ where: { id: note.id }, data: { seller: {} } }),
      rule,
    );
  });

  it("is listed in the data export", async () => {
    const order = await delivered();
    const request = await ask(order, [{ componentId: order.partId, quantity: 1 }]);
    await accept(request.number, 1);
    const { json } = await accountData.exportAccountData(order.user.id, PASSWORD, day(2));
    const [invoice] = JSON.parse(json).invoices;
    expect(invoice.orderNumber).toBe(order.number);
    expect(invoice.creditNotes).toHaveLength(1);
  });

  it("refuses seller details that are incomplete", async () => {
    await expect(seller.saveSeller({ legalName: { en: "X", ar: "" } })).rejects.toThrow();
    expect(await seller.readSeller()).toBeNull();
  });
});
