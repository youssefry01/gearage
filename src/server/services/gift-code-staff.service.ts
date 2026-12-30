import { localeOr } from "@/i18n/locales";
import { columnIn } from "@/i18n/text";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  GIFT_CODE_STATUSES,
  codeHint,
  isOpenProblem,
  paidPerCode,
  parseUpload,
  type UploadProblem,
} from "@/domain/gift-codes";
import type { StaffActor } from "@/domain/staff";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { getDb } from "@/server/db";
import * as repo from "@/server/repositories/gift-code.repository";
import type { Tx } from "@/server/repositories/inventory.repository";
import * as orderRepo from "@/server/repositories/order.repository";
import { codeFingerprint, codeKeyReady, openCode, sealCode } from "@/server/security/code-box";
import {
  ADMIN_PAGE_SIZE,
  pageOf,
  pagesOf,
  pickOf,
  textOf,
  type RawQuery,
} from "@/server/services/admin-order.service";
import { recordAudit } from "@/server/services/audit.service";
import { storeMailbox } from "@/server/services/contact.service";
import { enqueueEmail } from "@/server/services/email.service";
import { deliverCodes, giftOrderUrl } from "@/server/services/gift-code.service";
import { changeStock } from "@/server/services/inventory.service";

/**
 * What staff do with gift card codes and the reports about them (ADR 0059). The audit log keeps every upload, every look at a
 * code and every decision, with the reference and never the code.
 */
const TX_OPTIONS = { maxWait: 10_000, timeout: 30_000 } as const;
const refuse = (issue: string, extra: Record<string, unknown> = {}) =>
  new AppError("CONFLICT", issue, { details: { issue, ...extra } });

export type UploadResult =
  | { ok: true; added: number }
  /** Nothing was stored; these lines must change first. */
  | {
      ok: false;
      problems: (Omit<UploadProblem, "issue"> & {
        issue: UploadProblem["issue"] | "known_code" | "known_reference";
      })[];
    };

/** Stores a list of codes for one gift card, all or nothing, and puts them on sale. */
export async function uploadCodes(
  input: { productId: string; text: string; batch: string },
  actor: StaffActor,
  now = new Date(),
): Promise<UploadResult> {
  if (!codeKeyReady()) throw refuse("code_key_missing");
  const parsed = parseUpload(input.text, input.batch);
  if (!parsed.ok) {
    if (parsed.issue === "lines") return { ok: false, problems: parsed.problems };
    throw refuse(parsed.issue === "empty" ? "no_codes" : "too_many_codes", { field: "text" });
  }
  const rows = parsed.lines.map((l) => {
    const id = randomUUID();
    return {
      id,
      productId: input.productId,
      reference: l.reference,
      sealed: sealCode(l.code, id),
      fingerprint: codeFingerprint(l.code),
      hint: codeHint(l.code),
      addedById: actor.id,
    };
  });
  return getDb()
    .$transaction(async (tx): Promise<UploadResult> => {
      const product = await tx.product.findFirst({
        where: { id: input.productId, type: "GIFT_CARD", deletedAt: null },
        select: { titleEn: true },
      });
      if (!product) throw new AppError("NOT_FOUND", "No such gift card");
      // Holds the product's stock row until the end, so two uploads of the same list cannot pass each other.
      await changeStock(
        { productId: input.productId, delta: rows.length, reason: "RECEIVED", actorId: actor.id },
        { tx, now },
      );
      const codes = await repo.knownFingerprints(
        rows.map((r) => r.fingerprint),
        tx,
      );
      const references = await repo.knownReferences(
        input.productId,
        rows.map((r) => r.reference),
        tx,
      );
      if (codes.length + references.length > 0) {
        const known = new Set(codes.map((c) => c.fingerprint));
        const used = new Set(references.map((r) => r.reference));
        throw new KnownCodes(
          rows.flatMap((r, i) => [
            ...(known.has(r.fingerprint)
              ? [{ line: parsed.lines[i]!.line, issue: "known_code" as const }]
              : []),
            ...(used.has(r.reference)
              ? [{ line: parsed.lines[i]!.line, issue: "known_reference" as const }]
              : []),
          ]),
        );
      }
      await repo.insertCodes(tx, rows, now);
      await recordAudit(
        tx,
        actor,
        {
          action: "codes.added",
          entityType: "product",
          entityId: input.productId,
          label: product.titleEn,
          details: { count: rows.length, batch: input.batch },
        },
        now,
      );
      logger.info("gift_codes_added", { productId: input.productId, count: rows.length });
      return { ok: true, added: rows.length };
    }, TX_OPTIONS)
    .catch((error: unknown): UploadResult => {
      if (error instanceof KnownCodes) return { ok: false, problems: error.problems };
      throw error;
    });
}

/** Undoes the upload's transaction and carries the lines that were already stored. */
class KnownCodes extends Error {
  constructor(readonly problems: Extract<UploadResult, { ok: false }>["problems"]) {
    super("codes already stored");
  }
}

export async function listCodes(query: RawQuery, productId?: string) {
  const page = pageOf(query);
  const filter: repo.CodeFilter = {
    productId: productId ?? (z.uuid().safeParse(textOf(query, "product")).data || undefined),
    status: pickOf(query, "status", GIFT_CODE_STATUSES),
    q: textOf(query, "q", 80) || undefined,
  };
  const { rows, total } = await repo.listCodes(filter, {
    skip: (page - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
  });
  return { rows, total, page, pages: pagesOf(total), filter };
}

export const codeCounts = (productId?: string) => repo.codeCounts(productId ?? null);

/** Staff look at a code, for example to help a buyer. Always written down. */
export async function revealForStaff(codeId: string, actor: StaffActor, now = new Date()) {
  return getDb().$transaction(async (tx) => {
    const c = await repo.lockCode(tx, codeId);
    if (!c) throw new AppError("NOT_FOUND", "No such code");
    await recordAudit(
      tx,
      actor,
      {
        action: "codes.shown",
        entityType: "product",
        entityId: c.productId,
        label: c.product.titleEn,
        details: { reference: c.reference },
      },
      now,
    );
    return { code: openCode(c.sealed, c.id) };
  });
}

/** Takes a free code out of sale for good (it was used elsewhere, or uploaded by mistake). */
export async function withdrawCode(
  codeId: string,
  reason: string,
  actor: StaffActor,
  now = new Date(),
) {
  await getDb().$transaction(async (tx) => {
    const productId = (
      await tx.giftCode.findUnique({ where: { id: codeId }, select: { productId: true } })
    )?.productId;
    if (!productId) throw new AppError("NOT_FOUND", "No such code");
    // Stock first, then the code: the order every sale locks them in.
    await changeStock(
      { productId, delta: -1, reason: "CORRECTION", actorId: actor.id, note: reason },
      { tx, now },
    );
    const c = await repo.lockCode(tx, codeId);
    if (c?.status !== "AVAILABLE") throw refuse("code_not_free");
    await repo.withdraw(tx, codeId, reason, now);
    await recordAudit(
      tx,
      actor,
      {
        action: "codes.withdrawn",
        entityType: "product",
        entityId: productId,
        label: c.product.titleEn,
        details: { reference: c.reference, reason },
      },
      now,
    );
  }, TX_OPTIONS);
}

/** "Deliver codes" on an order that waited for a look. */
export async function deliverHeldOrder(orderNumber: number, actor: StaffActor, now = new Date()) {
  return getDb().$transaction(async (tx) => {
    const found = await tx.order.findUnique({
      where: { number: orderNumber },
      select: { id: true },
    });
    if (!found) throw new AppError("NOT_FOUND", "No such order");
    await orderRepo.lockOrderById(tx, found.id);
    const emailIds = await deliverCodes(tx, found.id, actor.id, now);
    await recordAudit(
      tx,
      actor,
      {
        action: "order.codes_delivered",
        entityType: "order",
        entityId: found.id,
        label: `#${orderNumber}`,
      },
      now,
    );
    return { emailIds };
  }, TX_OPTIONS);
}

// --- Reports -----------------------------------------------------------------------------------------------------------

export async function listProblems(query: RawQuery) {
  const page = pageOf(query);
  const open = textOf(query, "view") !== "all";
  const { rows, total } = await repo.listProblems(open, {
    skip: (page - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
  });
  return { rows, total, page, pages: pagesOf(total), open };
}
export const countOpenProblems = repo.countOpenProblems;

type FullProblem = NonNullable<Awaited<ReturnType<typeof repo.findProblem>>>;

/** What the buyer paid for exactly this code: the most a refund can be. */
const paidFor = (p: FullProblem): number => {
  const line = p.code.orderItem!;
  const originals = line.codes.slice(0, line.quantity);
  const index = originals.findIndex((c) => c.id === p.code.id);
  return paidPerCode(line.lineTotal, line.quantity, index < 0 ? line.quantity - 1 : index);
};

export async function getProblem(number: number) {
  if (!Number.isInteger(number) || number < 1 || number > 2_000_000_000) return null;
  const p = await repo.findProblem(number);
  if (!p) return null;
  const [counts] = await repo.codeCounts(p.code.productId);
  return { ...p, paid: paidFor(p), open: isOpenProblem(p.status), freeCodes: counts?.free ?? 0 };
}

export type ProblemDecision =
  | { action: "ask_video"; reply: string | null }
  | { action: "replace"; reply: string | null }
  | { action: "refund"; reply: string | null }
  | { action: "reject"; reply: string };

/**
 * Decides one report. Replacing sends another code of the same gift card at once; refunding makes the store owe what the code
 * cost, which is then paid out and recorded on the order like any refund. The buyer is told by email each time.
 */
export async function decideProblem(
  number: number,
  decision: ProblemDecision,
  actor: StaffActor,
  now = new Date(),
): Promise<{ emailIds: string[]; orderNumber: number }> {
  const mailbox = await storeMailbox();
  return getDb().$transaction(async (tx) => {
    const p = await repo.lockProblem(tx, number);
    if (!p) throw new AppError("NOT_FOUND", "No such report");
    if (!isOpenProblem(p.status)) throw refuse("problem_closed");
    const reply = decision.reply;
    let refundAmount: number | undefined;
    if (decision.action === "ask_video")
      await repo.updateProblem(tx, p.id, { status: "WAITING", reply }, now);
    else if (decision.action === "reject")
      await repo.updateProblem(tx, p.id, { status: "REJECTED", reply, closedAt: now }, now);
    else if (decision.action === "refund") {
      refundAmount = paidFor(p);
      if (refundAmount < 1) throw refuse("nothing_paid");
      await repo.updateProblem(
        tx,
        p.id,
        { status: "REFUNDED", reply, refundAmount, closedAt: now },
        now,
      );
    } else {
      const replacementId = await takeReplacement(tx, p, actor, now);
      await repo.updateProblem(
        tx,
        p.id,
        { status: "REPLACED", reply, replacementId, closedAt: now },
        now,
      );
    }
    await recordAudit(
      tx,
      actor,
      {
        action: `code_problem.${decision.action}`,
        entityType: "order",
        entityId: p.order.id,
        label: `#${p.order.number}`,
        details: { report: number, reference: p.code.reference, ...(reply ? { reply } : {}) },
      },
      now,
    );
    const locale = localeOr(p.order.locale);
    const emailId = await enqueueEmail(
      {
        template: "code-problem",
        to: p.order.customerEmail,
        locale,
        payload: {
          status: (
            {
              ask_video: "waiting",
              replace: "replaced",
              refund: "refunded",
              reject: "rejected",
            } as const
          )[decision.action],
          problemNumber: number,
          orderNumber: p.order.number,
          orderUrl: giftOrderUrl(locale, p.order.id),
          product: columnIn(p.code.product, "title", locale),
          ...(reply ? { note: reply } : {}),
          ...(mailbox ? { mailbox } : {}),
          ...(refundAmount ? { amount: refundAmount } : {}),
        },
      },
      { db: tx, now },
    );
    logger.info("gift_code_problem_decided", { number, action: decision.action });
    return { emailIds: [emailId], orderNumber: p.order.number };
  }, TX_OPTIONS);
}

async function takeReplacement(
  tx: Tx,
  p: FullProblem,
  actor: StaffActor,
  now: Date,
): Promise<string> {
  const productId = p.code.productId;
  try {
    await changeStock(
      { productId, delta: -1, reason: "SOLD", orderId: p.order.id, actorId: actor.id },
      { tx, now },
    );
  } catch (error) {
    if (error instanceof AppError && error.code === "CONFLICT") throw refuse("no_free_code");
    throw error;
  }
  const [id] = await repo.takeFree(tx, productId, 1);
  if (!id) throw refuse("no_free_code");
  await repo.markSold(tx, [id], p.code.orderItem!.id, now);
  return id;
}
