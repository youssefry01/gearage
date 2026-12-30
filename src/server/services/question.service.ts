import type { z } from "zod";
import { adminRoutes } from "@/config/admin-routes";
import { productHref } from "@/domain/catalog";
import {
  QUESTIONS_SHOWN,
  WAITING_MAX,
  type askSchema,
  type PublicQuestion,
} from "@/domain/questions";
import { policies } from "@/domain/rate-limit";
import { reviewerName } from "@/domain/review";
import type { StaffActor } from "@/domain/staff";
import { textIn } from "@/i18n/text";
import { localeOr, type Locale } from "@/i18n/locales";
import { getEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { sharedByProduct } from "@/server/cache/shared";
import { getDb } from "@/server/db";
import { lockOwner } from "@/server/repositories/address.repository";
import * as repo from "@/server/repositories/question.repository";
import {
  ADMIN_PAGE_SIZE,
  pageOf,
  pagesOf,
  textOf,
  type RawQuery,
} from "@/server/services/admin-order.service";
import { recordAudit } from "@/server/services/audit.service";
import { storeMailbox } from "@/server/services/contact.service";
import { enqueueEmail } from "@/server/services/email.service";
import { enforceLimit } from "@/server/services/enforce-limit";

/**
 * Questions on product pages (ADR 0061). A signed-in shopper with a proved email asks; staff answer in the back office. Nothing
 * appears on the page before it has an answer, so nobody can write on the store's pages by themselves.
 */
const site = () => getEnv().APP_URL.replace(/\/+$/, "");

/** From the shared cache (ADR 0058); answering or hiding one drops the product's entry. */
export const getQuestions = sharedByProduct(
  "questions",
  async (_slug, productId: string): Promise<PublicQuestion[]> =>
    (await repo.listAnswered(productId, QUESTIONS_SHOWN)).map((q) => ({
      id: q.id,
      question: q.question,
      answer: q.answer!,
      asker: reviewerName(q.user.firstName, q.user.lastName),
      answeredAt: q.answeredAt!.toISOString(),
    })),
);

export async function askQuestion(
  viewer: { id: string; emailVerified: boolean },
  input: z.output<typeof askSchema>,
  locale: Locale,
  now = new Date(),
): Promise<{ emailIds: string[] }> {
  if (!viewer.emailVerified)
    throw new AppError("FORBIDDEN", "Verify your email first", {
      details: { issue: "email_unverified" },
    });
  await enforceLimit(policies.questionAskUser, viewer.id);
  const mailbox = await storeMailbox();
  return getDb().$transaction(async (tx) => {
    // One at a time per person, so the limit below holds however fast somebody presses.
    await lockOwner(viewer.id, tx);
    const product = await repo.findVisibleProduct(tx, input.productId);
    if (!product) throw new AppError("NOT_FOUND", "No such product");
    if ((await repo.countWaiting(tx, viewer.id)) >= WAITING_MAX)
      throw new AppError("CONFLICT", "Too many questions waiting", {
        details: { issue: "too_many_waiting" },
      });
    const { number } = await repo.insertQuestion(
      tx,
      { productId: input.productId, userId: viewer.id, locale, question: input.question },
      now,
    );
    if (!mailbox) return { emailIds: [] };
    return {
      emailIds: [
        await enqueueEmail(
          {
            template: "question-notify",
            to: mailbox,
            locale: "en",
            payload: {
              number,
              product: product.titleEn,
              question: input.question,
              adminUrl: `${site()}/en${adminRoutes.questions}`,
            },
          },
          { db: tx, now },
        ),
      ],
    };
  });
}

// --- Staff -----------------------------------------------------------------------------------------------------------

export async function listQuestions(query: RawQuery) {
  const page = pageOf(query);
  const waiting = textOf(query, "view") !== "all";
  const { rows, total } = await repo.listForStaff(waiting, {
    skip: (page - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
  });
  return { rows, total, page, pages: pagesOf(total), waiting };
}

/** Publishes the answer, or changes one. The asker gets an email the first time only. */
export async function answerQuestion(
  id: string,
  answer: string,
  actor: StaffActor,
  now = new Date(),
): Promise<{ slug: string; emailIds: string[] }> {
  return getDb().$transaction(async (tx) => {
    const q = await repo.findForStaff(tx, id);
    if (!q) throw new AppError("NOT_FOUND", "No such question");
    await repo.updateQuestion(
      tx,
      id,
      { answer, answeredAt: q.answeredAt ?? now, answeredById: actor.id, hidden: false },
      now,
    );
    await recordAudit(
      tx,
      actor,
      {
        action: q.answer ? "question.answer_changed" : "question.answered",
        entityType: "product",
        entityId: q.product.id,
        label: q.product.titleEn,
        details: { question: q.number },
      },
      now,
    );
    if (q.answer) return { slug: q.product.slug, emailIds: [] };
    const locale = localeOr(q.locale);
    return {
      slug: q.product.slug,
      emailIds: [
        await enqueueEmail(
          {
            template: "question-answered",
            to: q.user.email,
            locale,
            payload: {
              product: textIn({ en: q.product.titleEn, ar: q.product.titleAr }, locale),
              question: q.question,
              answer,
              productUrl: `${site()}/${locale}${productHref(q.product.slug)}#questions`,
            },
          },
          { db: tx, now },
        ),
      ],
    };
  });
}

/** Takes a question off the page and out of the waiting list, or brings it back. */
export async function hideQuestion(
  id: string,
  hidden: boolean,
  actor: StaffActor,
  now = new Date(),
): Promise<{ slug: string }> {
  return getDb().$transaction(async (tx) => {
    const q = await repo.findForStaff(tx, id);
    if (!q) throw new AppError("NOT_FOUND", "No such question");
    await repo.updateQuestion(tx, id, { hidden }, now);
    await recordAudit(
      tx,
      actor,
      {
        action: hidden ? "question.hidden" : "question.shown",
        entityType: "product",
        entityId: q.product.id,
        label: q.product.titleEn,
        details: { question: q.number },
      },
      now,
    );
    return { slug: q.product.slug };
  });
}
