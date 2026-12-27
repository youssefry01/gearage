import { Prisma } from "@/generated/prisma/client";
import type { SellerSettings } from "@/domain/store-settings";
import { getDb } from "@/server/db";
import type { Tx } from "@/server/repositories/inventory.repository";

type Db = Tx | ReturnType<typeof getDb>;

/** Is there a document still to issue? One query, so viewing an already issued document takes no lock. */
export async function documentState(orderId: string, db: Db = getDb()) {
  const delivered = await db.orderStatusEvent.count({
    where: { orderId, toStatus: "DELIVERED" },
  });
  const invoice = await db.invoice.findUnique({ where: { orderId }, select: { id: true } });
  const pending = await db.returnRequest.findMany({
    where: { orderId, status: "RECEIVED", creditNote: null },
    orderBy: [{ receivedAt: "asc" }, { number: "asc" }],
    select: { id: true },
  });
  return {
    delivered: delivered > 0,
    invoiceId: invoice?.id ?? null,
    pendingReturnIds: pending.map((r) => r.id),
  };
}

const jsonSeller = (seller: SellerSettings | null) => seller ?? Prisma.DbNull;

export async function insertInvoice(
  tx: Tx,
  orderId: string,
  seller: SellerSettings | null,
  now: Date,
): Promise<string> {
  const row = await tx.invoice.create({
    data: { orderId, seller: jsonSeller(seller), issuedAt: now },
    select: { id: true },
  });
  return row.id;
}

/** One at a time, in the order given: the sequence then follows the order the goods arrived. */
export async function insertCreditNote(
  tx: Tx,
  data: { invoiceId: string; returnId: string; seller: SellerSettings | null; issuedAt: Date },
): Promise<void> {
  await tx.creditNote.create({ data: { ...data, seller: jsonSeller(data.seller) } });
}

/** Everything a document prints. One relation per query (one connection inside a transaction). */
export async function loadDocuments(orderId: string, db: Db = getDb()) {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return null;
  const items = await db.orderItem.findMany({
    where: { orderId },
    orderBy: { sortOrder: "asc" },
    include: { components: { orderBy: { sortOrder: "asc" } } },
  });
  const invoice = await db.invoice.findUnique({ where: { orderId } });
  const creditNotes = invoice
    ? await db.creditNote.findMany({ where: { invoiceId: invoice.id }, orderBy: { number: "asc" } })
    : [];
  const returns = await db.returnRequest.findMany({
    where: { id: { in: creditNotes.map((c) => c.returnId) } },
    include: { items: { orderBy: { id: "asc" } } },
  });
  const refunds = await db.refund.findMany({
    where: { orderId },
    orderBy: { createdAt: "asc" },
    select: { amount: true, method: true, reference: true, createdAt: true },
  });
  return { order, items, invoice, creditNotes, returns, refunds };
}
