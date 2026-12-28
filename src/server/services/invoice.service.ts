import { creditAmounts, type BilledPart } from "@/domain/invoice";
import {
  SELLER_SETTINGS_KEY,
  sellerSettingsSchema,
  type SellerSettings,
} from "@/domain/store-settings";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { getDb } from "@/server/db";
import type { Tx } from "@/server/repositories/inventory.repository";
import * as repo from "@/server/repositories/invoice.repository";
import * as orderRepo from "@/server/repositories/order.repository";

/**
 * Invoices and credit notes (M8b-3, ADR 0045). Documents are issued when the order is delivered and when a return
 * arrives, inside the same transaction. An order delivered before this existed gets its documents on first view.
 */
type Deps = { now?: () => Date };
const clock = (deps: Deps): Date => (deps.now ?? (() => new Date()))();
const TX_OPTIONS = { maxWait: 10_000, timeout: 20_000 } as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const notFound = () => new AppError("NOT_FOUND", "Order not found");

/** A database error still throws: better no document than one permanently without the seller's details. */
async function currentSeller(tx: Tx): Promise<SellerSettings | null> {
  const row = await tx.storeSetting.findUnique({ where: { key: SELLER_SETTINGS_KEY } });
  if (!row) return null;
  const parsed = sellerSettingsSchema.safeParse(row.value);
  if (!parsed.success) logger.warn("store_setting_invalid", { setting: SELLER_SETTINGS_KEY });
  return parsed.success ? parsed.data : null;
}

/** Issues whatever is missing. Idempotent. The CALLER holds the order's row lock. */
export async function ensureDocuments(tx: Tx, orderId: string, now: Date): Promise<void> {
  const state = await repo.documentState(orderId, tx);
  if (!state.delivered) return;
  if (state.invoiceId && state.pendingReturnIds.length === 0) return;
  const seller = await currentSeller(tx);
  const invoiceId = state.invoiceId ?? (await repo.insertInvoice(tx, orderId, seller, now));
  for (const returnId of state.pendingReturnIds)
    await repo.insertCreditNote(tx, { invoiceId, returnId, seller, issuedAt: now });
  logger.info("documents_issued", { orderId, creditNotes: state.pendingReturnIds.length });
}

const sellerOf = (value: unknown): SellerSettings | null => {
  const parsed = sellerSettingsSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
};

/**
 * The documents of one order, owner only (another person's order is NOT_FOUND like an unknown one). `null` when the
 * order has not been delivered, so it has no invoice.
 */
export async function getDocuments(userId: string, orderId: string, deps: Deps = {}) {
  if (!UUID.test(orderId)) throw notFound();
  const owned = await orderRepo.findOrderOfUser(userId, orderId);
  if (!owned) throw notFound();

  return readDocuments(orderId, clock(deps));
}

/** The same documents for staff to print. The admin page has already checked who is asking. */
export async function getDocumentsForStaff(orderId: string, deps: Deps = {}) {
  return readDocuments(orderId, clock(deps));
}

async function readDocuments(orderId: string, now: Date) {
  const state = await repo.documentState(orderId);
  if (!state.delivered) return null;
  if (!state.invoiceId || state.pendingReturnIds.length > 0) {
    await getDb().$transaction(async (tx) => {
      if (!(await orderRepo.lockOrderById(tx, orderId))) throw notFound();
      await ensureDocuments(tx, orderId, now);
    }, TX_OPTIONS);
  }

  const data = await repo.loadDocuments(orderId);
  if (!data?.invoice) throw notFound();
  const { order, items, invoice, creditNotes, returns, refunds } = data;
  const parts: BilledPart[] = items
    .flatMap((i) => i.components)
    .map((c) => ({ componentId: c.id, paidTotal: c.allocatedTotal, vat: c.vatAmount }));
  const sources = creditNotes.map((note) => {
    const request = returns.find((r) => r.id === note.returnId);
    if (!request) throw new Error(`Credit note ${note.number} has no return`);
    return request;
  });
  const amounts = creditAmounts(parts, sources);
  const notes = creditNotes.map((note, i) => ({
    number: note.number,
    issuedAt: note.issuedAt,
    seller: sellerOf(note.seller),
    returnNumber: sources[i]!.number,
    reason: sources[i]!.reason,
    ...amounts[i]!,
  }));
  return {
    order,
    items,
    invoice: {
      number: invoice.number,
      issuedAt: invoice.issuedAt,
      seller: sellerOf(invoice.seller),
    },
    creditNotes: notes,
    refunds,
    credited: notes.reduce((n, c) => n + c.total, 0),
  };
}

export type OrderDocuments = NonNullable<Awaited<ReturnType<typeof getDocuments>>>;
