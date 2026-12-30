import type { Locale } from "@/i18n/locales";
import { localeOr } from "@/i18n/locales";
import { columnIn } from "@/i18n/text";
import type { z } from "zod";
import type { reportProblemSchema } from "@/domain/gift-codes";
import { deliversAtOnce } from "@/domain/order";
import { policies } from "@/domain/rate-limit";
import { adminRoutes } from "@/config/admin-routes";
import { accountRoutes } from "@/config/routes";
import { getEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { getDb } from "@/server/db";
import * as repo from "@/server/repositories/gift-code.repository";
import type { Tx } from "@/server/repositories/inventory.repository";
import * as orderRepo from "@/server/repositories/order.repository";
import { openCode } from "@/server/security/code-box";
import { dispatchAfterResponse } from "@/server/services/after-response";
import { storeMailbox } from "@/server/services/contact.service";
import { enqueueEmail } from "@/server/services/email.service";
import { enforceLimit } from "@/server/services/enforce-limit";
import { ensureDocuments } from "@/server/services/invoice.service";
import { getGiftSettings } from "@/server/services/store-settings.service";
import { needsReview } from "@/domain/gift-settings";

/**
 * Gift cards from payment to problem report (ADR 0059).
 *
 *  - `fulfilGiftCards` runs inside the transaction that records the payment: the order gets its codes and is delivered, or
 *    nothing happened at all. There is never a paid order without its codes, nor one code in two orders.
 *  - Codes are never emailed. The email says they are there; the order page shows them to the signed-in buyer only.
 *  - Every look at a code is counted, and the first one is timed: that is what a dispute is decided on.
 */

const site = () => getEnv().APP_URL.replace(/\/+$/, "");
const localeOf = (value: string): Locale => localeOr(value);
export const giftOrderUrl = (locale: string, orderId: string) =>
  `${site()}/${localeOf(locale)}${accountRoutes.order(orderId)}`;

/** Gives a paid order its codes and delivers it, unless the owner wants to look at an order this large first. */
export async function fulfilGiftCards(tx: Tx, orderId: string, now: Date): Promise<string[]> {
  for (const line of await repo.giftLines(tx, orderId)) {
    const ids = line.productId ? await repo.takeFree(tx, line.productId, line.quantity) : [];
    // The units were taken a moment ago under the same lock, and the database keeps units and codes equal.
    if (ids.length !== line.quantity)
      throw new AppError("INTERNAL", "Fewer free codes than units in stock");
    await repo.markSold(tx, ids, line.id, now);
  }
  const order = await orderRepo.findOrderById(orderId, tx);
  if (!order) throw new AppError("INTERNAL", "Order vanished");
  if (needsReview(await getGiftSettings(), order.total)) {
    logger.info("gift_order_waits_for_review", { orderId });
    return [
      await enqueueEmail(
        {
          template: "codes-checking",
          to: order.customerEmail,
          locale: localeOf(order.locale),
          payload: { number: order.number, orderUrl: giftOrderUrl(order.locale, orderId) },
        },
        { db: tx, now },
      ),
    ];
  }
  return deliverCodes(tx, orderId, null, now);
}

/** Opens the codes of a paid order to its buyer. `actorId`: the staff member who pressed the button, or null. */
export async function deliverCodes(
  tx: Tx,
  orderId: string,
  actorId: string | null,
  now: Date,
): Promise<string[]> {
  const order = await orderRepo.findOrderById(orderId, tx);
  if (!order || !deliversAtOnce(order) || order.paymentStatus !== "PAID")
    throw new AppError("CONFLICT", "Only a paid order of gift cards can be delivered", {
      details: { issue: "order_state" },
    });
  await orderRepo.setOrderStatus(tx, orderId, "DELIVERED", now);
  await orderRepo.insertStatusEvent(
    tx,
    {
      orderId,
      from: "PENDING",
      to: "DELIVERED",
      actorId,
      note: actorId ? "staff" : "codes_delivered",
    },
    now,
  );
  await ensureDocuments(tx, orderId, now);
  logger.info("gift_codes_delivered", { orderId });
  const locale = localeOf(order.locale);
  return [
    await enqueueEmail(
      {
        template: "codes-ready",
        to: order.customerEmail,
        locale,
        payload: {
          number: order.number,
          orderUrl: giftOrderUrl(order.locale, orderId),
          lines: order.items.map((l) => ({
            title: columnIn(l, "title", locale),
            quantity: l.quantity,
          })),
          total: order.total,
        },
      },
      { db: tx, now },
    ),
  ];
}

export type BuyerCode = {
  id: string;
  /** When the buyer first opened it; null while it is still closed. */
  viewedAt: Date | null;
  /** The report this code was sent for, when it replaced another one. */
  replacementFor: number | null;
  problem: Awaited<ReturnType<typeof repo.codesOfOrder>>[number]["problems"][number] | null;
};

/** The codes of a delivered order, by order line. Never the codes themselves. */
export async function getOrderCodes(
  userId: string,
  orderId: string,
): Promise<Map<string, BuyerCode[]>> {
  const byLine = new Map<string, BuyerCode[]>();
  for (const c of await repo.codesOfOrder(userId, orderId))
    byLine.set(c.orderItemId!, [
      ...(byLine.get(c.orderItemId!) ?? []),
      {
        id: c.id,
        viewedAt: c.firstViewedAt,
        replacementFor: c.replaces?.number ?? null,
        problem: c.problems[0] ?? null,
      },
    ]);
  return byLine;
}

/** Shows one code to the person who bought it. Another person's code and an unknown one are the same NOT_FOUND. */
export async function revealCode(
  userId: string,
  codeId: string,
  now = new Date(),
): Promise<{ code: string; viewedAt: Date }> {
  await enforceLimit(policies.codeRevealUser, userId);
  return getDb().$transaction(async (tx) => {
    const row = await repo.lockCodeOfUser(tx, userId, codeId);
    if (!row) throw new AppError("NOT_FOUND", "Code not found");
    const code = openCode(row.sealed, row.id);
    await repo.recordView(tx, row.id, row.firstViewedAt === null, now);
    logger.info("gift_code_shown", { orderId: row.orderId, first: row.firstViewedAt === null });
    return { code, viewedAt: row.firstViewedAt ?? now };
  });
}

/**
 * The buyer says a code does not work. Only for a code they opened, and once at a time. They get the number to put in the
 * subject when they send the recording by email; the store gets the report.
 */
export async function reportProblem(
  userId: string,
  input: z.output<typeof reportProblemSchema>,
  now = new Date(),
): Promise<{ number: number; mailbox: string | null }> {
  await enforceLimit(policies.codeReportUser, userId);
  const mailbox = await storeMailbox();
  const { number, emailIds } = await getDb().$transaction(async (tx) => {
    const code = await repo.lockCodeOfUser(tx, userId, input.codeId);
    if (!code) throw new AppError("NOT_FOUND", "Code not found");
    if (!code.firstViewedAt)
      throw new AppError("CONFLICT", "Open the code first", { details: { issue: "not_opened" } });
    if (await repo.openProblemOfCode(tx, code.id))
      throw new AppError("CONFLICT", "Already reported", { details: { issue: "already_open" } });
    const made = await repo.insertProblem(
      tx,
      {
        codeId: code.id,
        orderId: code.orderId,
        userId,
        reason: input.reason,
        details: input.details,
        videoUrl: input.videoUrl,
      },
      now,
    );
    const full = await repo.findProblem(made.number, tx);
    if (!full) throw new AppError("INTERNAL", "Report vanished");
    const locale = localeOf(full.order.locale);
    const ids = [
      await enqueueEmail(
        {
          template: "code-problem",
          to: full.order.customerEmail,
          locale,
          payload: {
            status: input.videoUrl ? "received" : "received_no_video",
            problemNumber: made.number,
            orderNumber: code.number,
            orderUrl: giftOrderUrl(locale, code.orderId),
            product: columnIn(full.code.product, "title", locale),
            ...(mailbox ? { mailbox } : {}),
          },
        },
        { db: tx, now },
      ),
    ];
    if (mailbox)
      ids.push(
        await enqueueEmail(
          {
            template: "code-problem-notify",
            to: mailbox,
            locale: "en",
            payload: {
              problemNumber: made.number,
              orderNumber: code.number,
              name: full.order.customerName,
              email: full.order.customerEmail,
              product: full.code.product.titleEn,
              reason: input.reason,
              details: input.details,
              videoUrl: input.videoUrl,
              adminUrl: `${site()}/en${adminRoutes.problem(made.number)}`,
            },
          },
          { db: tx, now },
        ),
      );
    return { number: made.number, emailIds: ids };
  });
  dispatchAfterResponse(emailIds);
  logger.info("gift_code_problem_reported", { number });
  return { number, mailbox };
}
