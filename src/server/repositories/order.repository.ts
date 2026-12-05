import type { LineSnapshot, OrderStatus, PartSource } from "@/domain/order";
import type { VatClass } from "@/domain/money";
import type { Prisma } from "@/generated/prisma/client";
import { getDb } from "@/server/db";
import type { Tx } from "@/server/repositories/inventory.repository";
import { utc } from "@/server/repositories/inventory.repository";

type Db = Tx | ReturnType<typeof getDb>;

// --- What a purchase needs to know about the products, read inside the order transaction -------------------------------

export type ProductSource = {
  productId: string;
  type: "PHYSICAL" | "BUNDLE" | "GIFT_CARD" | "DIGITAL";
  sku: string;
  titleEn: string;
  titleAr: string;
  brandEn: string | null;
  brandAr: string | null;
  taxClass: VatClass;
  cost: number | null;
  warrantyMonths: number;
  /** A bundle's components in display order (empty for everything else). */
  components: (PartSource & { productId: string })[];
};

/** Two statements for any number of products (no N+1): the products, then the components of the bundles among them. */
export async function findProductSources(
  productIds: readonly string[],
  db: Db = getDb(),
): Promise<Map<string, ProductSource>> {
  if (productIds.length === 0) return new Map();
  const products = await db.product.findMany({
    where: { id: { in: [...productIds] } },
    select: {
      id: true,
      type: true,
      sku: true,
      titleEn: true,
      titleAr: true,
      taxClass: true,
      cost: true,
      warrantyMonths: true,
      brand: { select: { nameEn: true, nameAr: true } },
    },
  });
  const bundleIds = products.filter((p) => p.type === "BUNDLE").map((p) => p.id);
  const items = bundleIds.length
    ? await db.bundleItem.findMany({
        where: { bundleId: { in: bundleIds } },
        orderBy: [{ sortOrder: "asc" }, { componentId: "asc" }],
        select: {
          bundleId: true,
          quantity: true,
          component: {
            select: {
              id: true,
              sku: true,
              titleEn: true,
              titleAr: true,
              price: true,
              cost: true,
              taxClass: true,
              warrantyMonths: true,
            },
          },
        },
      })
    : [];
  const byBundle = new Map<string, ProductSource["components"]>();
  for (const it of items) {
    const c = it.component;
    byBundle.set(it.bundleId, [
      ...(byBundle.get(it.bundleId) ?? []),
      {
        productId: c.id,
        sku: c.sku,
        titleEn: c.titleEn,
        titleAr: c.titleAr,
        // Components are PHYSICAL, so they always have a price (a CHECK on the catalog says so).
        unitPrice: c.price ?? 0,
        unitCost: c.cost,
        taxClass: c.taxClass,
        warrantyMonths: c.warrantyMonths,
        quantity: it.quantity,
      },
    ]);
  }
  return new Map(
    products.map((p) => [
      p.id,
      {
        productId: p.id,
        type: p.type,
        sku: p.sku,
        titleEn: p.titleEn,
        titleAr: p.titleAr,
        brandEn: p.brand?.nameEn ?? null,
        brandAr: p.brand?.nameAr ?? null,
        taxClass: p.taxClass,
        cost: p.cost,
        warrantyMonths: p.warrantyMonths,
        components: byBundle.get(p.id) ?? [],
      },
    ]),
  );
}

// --- Writing an order ----------------------------------------------------------------------------------------------

export type NewOrder = {
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  locale: "en" | "ar";
  paymentMethod: "COD" | "CARD";
  ship: {
    name: string;
    phone: string;
    governorate: string;
    city: string;
    area: string;
    street: string;
    building: string;
    floor: string | null;
    apartment: string | null;
    landmark: string | null;
  };
  shippingZoneCode: string;
  shippingBaseFee: number;
  shippingFee: number;
  shippingWaived: boolean;
  etaMinDays: number;
  etaMaxDays: number;
  subtotal: number;
  promoCode: string | null;
  promoDiscount: number;
  total: number;
  vatTotal: number;
  termsVersion: string;
  idempotencyKey: string;
  lines: readonly LineSnapshot[];
};

/** Inserts the order, its lines, their parts and the first status event. Returns the id and the shopper-facing number. */
export async function insertOrder(
  tx: Tx,
  o: NewOrder,
  now: Date,
): Promise<{ id: string; number: number }> {
  const row = await tx.order.create({
    data: {
      user: { connect: { id: o.userId } },
      customerName: o.customerName,
      customerEmail: o.customerEmail,
      customerPhone: o.customerPhone,
      locale: o.locale,
      status: "PENDING",
      paymentMethod: o.paymentMethod,
      paymentStatus: "UNPAID",
      shipName: o.ship.name,
      shipPhone: o.ship.phone,
      shipGovernorate: o.ship.governorate,
      shipCity: o.ship.city,
      shipArea: o.ship.area,
      shipStreet: o.ship.street,
      shipBuilding: o.ship.building,
      shipFloor: o.ship.floor,
      shipApartment: o.ship.apartment,
      shipLandmark: o.ship.landmark,
      shippingZoneCode: o.shippingZoneCode,
      shippingBaseFee: o.shippingBaseFee,
      shippingFee: o.shippingFee,
      shippingWaived: o.shippingWaived,
      etaMinDays: o.etaMinDays,
      etaMaxDays: o.etaMaxDays,
      subtotal: o.subtotal,
      promoCode: o.promoCode,
      promoDiscount: o.promoDiscount,
      total: o.total,
      vatTotal: o.vatTotal,
      termsVersion: o.termsVersion,
      termsAcceptedAt: now,
      idempotencyKey: o.idempotencyKey,
      placedAt: now,
      createdAt: now,
      updatedAt: now,
      items: {
        create: o.lines.map((l) => ({
          product: { connect: { id: l.productId } },
          type: l.type,
          sku: l.sku,
          titleEn: l.titleEn,
          titleAr: l.titleAr,
          brandEn: l.brandEn,
          brandAr: l.brandAr,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
          lineSubtotal: l.lineSubtotal,
          promoShare: l.promoShare,
          lineTotal: l.lineTotal,
          vatAmount: l.vatAmount,
          warrantyMonths: l.warrantyMonths,
          sortOrder: l.sortOrder,
          components: {
            create: l.parts.map((p) => ({
              product: { connect: { id: p.productId } },
              sku: p.sku,
              titleEn: p.titleEn,
              titleAr: p.titleAr,
              quantity: p.quantity,
              allocatedSubtotal: p.allocatedSubtotal,
              promoShare: p.promoShare,
              allocatedTotal: p.allocatedTotal,
              vatAmount: p.vatAmount,
              costTotal: p.costTotal,
              warrantyMonths: p.warrantyMonths,
              sortOrder: p.sortOrder,
            })),
          },
        })),
      },
      events: {
        create: [{ fromStatus: null, toStatus: "PENDING", actorId: o.userId, createdAt: now }],
      },
    },
    select: { id: true, number: true },
  });
  return row;
}

export async function findOrderByKey(
  userId: string,
  idempotencyKey: string,
  db: Db = getDb(),
): Promise<{ id: string; number: number } | null> {
  return db.order.findFirst({
    where: { userId, idempotencyKey },
    select: { id: true, number: true },
  });
}

// --- Cancelling ----------------------------------------------------------------------------------------------------

/** Locks the order row of THIS owner for the rest of the transaction. Another person's id matches nothing. */
export async function lockOrderOfUser(
  tx: Tx,
  orderId: string,
  userId: string,
): Promise<{ id: string; status: OrderStatus } | null> {
  const rows = await tx.$queryRaw<{ id: string; status: OrderStatus }[]>`
    SELECT "id", "status" FROM "customer_order"
    WHERE "id" = ${orderId}::uuid AND "userId" = ${userId}::uuid FOR UPDATE`;
  return rows[0] ?? null;
}

export async function partsOfOrder(
  tx: Tx,
  orderId: string,
): Promise<{ productId: string | null; quantity: number }[]> {
  return tx.orderItemComponent.findMany({
    where: { orderItem: { orderId } },
    select: { productId: true, quantity: true },
  });
}

export async function markCancelled(tx: Tx, orderId: string, now: Date): Promise<void> {
  await tx.$executeRaw`
    UPDATE "customer_order" SET "status" = 'CANCELLED', "cancelledAt" = ${utc(now)}, "updatedAt" = ${utc(now)}
    WHERE "id" = ${orderId}::uuid`;
}

export async function insertStatusEvent(
  tx: Tx,
  e: {
    orderId: string;
    from: OrderStatus | null;
    to: OrderStatus;
    actorId: string | null;
    note: string | null;
  },
  now: Date,
): Promise<void> {
  await tx.orderStatusEvent.create({
    data: {
      orderId: e.orderId,
      fromStatus: e.from,
      toStatus: e.to,
      actorId: e.actorId,
      note: e.note,
      createdAt: now,
    },
  });
}

// --- Reading (always scoped by the owner) ---------------------------------------------------------------------------

const detailSelect = {
  id: true,
  number: true,
  status: true,
  paymentMethod: true,
  paymentStatus: true,
  locale: true,
  customerName: true,
  customerEmail: true,
  customerPhone: true,
  shipName: true,
  shipPhone: true,
  shipGovernorate: true,
  shipCity: true,
  shipArea: true,
  shipStreet: true,
  shipBuilding: true,
  shipFloor: true,
  shipApartment: true,
  shipLandmark: true,
  shippingZoneCode: true,
  shippingBaseFee: true,
  shippingFee: true,
  shippingWaived: true,
  etaMinDays: true,
  etaMaxDays: true,
  subtotal: true,
  promoCode: true,
  promoDiscount: true,
  total: true,
  vatTotal: true,
  termsVersion: true,
  termsAcceptedAt: true,
  placedAt: true,
  cancelledAt: true,
  trackingCarrier: true,
  trackingNumber: true,
  items: {
    orderBy: { sortOrder: "asc" as const },
    select: {
      id: true,
      productId: true,
      type: true,
      sku: true,
      titleEn: true,
      titleAr: true,
      brandEn: true,
      brandAr: true,
      quantity: true,
      unitPrice: true,
      lineSubtotal: true,
      promoShare: true,
      lineTotal: true,
      vatAmount: true,
      warrantyMonths: true,
      components: {
        orderBy: { sortOrder: "asc" as const },
        select: {
          productId: true,
          sku: true,
          titleEn: true,
          titleAr: true,
          quantity: true,
          allocatedSubtotal: true,
          promoShare: true,
          allocatedTotal: true,
          vatAmount: true,
          warrantyMonths: true,
        },
      },
    },
  },
  events: {
    orderBy: [
      { createdAt: "asc" as const },
      { id: "asc" as const },
    ] satisfies Prisma.OrderStatusEventOrderByWithRelationInput[],
    select: { fromStatus: true, toStatus: true, createdAt: true },
  },
} as const;

/** One order of this person with its lines, parts and history. `null` for an unknown id AND for someone else's order. */
export async function findOrderOfUser(userId: string, orderId: string, db: Db = getDb()) {
  return db.order.findFirst({ where: { id: orderId, userId }, select: detailSelect });
}

export type OrderDetailRow = NonNullable<Awaited<ReturnType<typeof findOrderOfUser>>>;

/** The person's orders, newest first: one numbered page (`skip` rows in), with the line titles the list shows. */
export async function listOrdersOfUser(
  userId: string,
  opts: { skip: number; take: number },
  db: Db = getDb(),
) {
  return db.order.findMany({
    where: { userId },
    // `id` breaks ties between orders placed in the same instant, so a page never repeats or skips a row.
    orderBy: [{ placedAt: "desc" }, { id: "desc" }],
    skip: opts.skip,
    take: opts.take,
    select: {
      id: true,
      number: true,
      status: true,
      paymentMethod: true,
      total: true,
      placedAt: true,
      items: {
        orderBy: { sortOrder: "asc" as const },
        select: { titleEn: true, titleAr: true, quantity: true },
      },
    },
  });
}

export async function countOrdersOfUser(userId: string, db: Db = getDb()): Promise<number> {
  return db.order.count({ where: { userId } });
}
