import {
  ALERT_BATCH_INTERVAL_MS,
  ALERT_BATCH_LIMIT,
  ALERT_RETENTION_DAYS,
  MAX_STOCK_ALERTS,
  type AlertLocale,
} from "@/domain/wishlist";
import { policies } from "@/domain/rate-limit";
import type { Locale } from "@/i18n/locales";
import { getEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { getDb } from "@/server/db";
import * as repo from "@/server/repositories/wishlist.repository";
import { dispatchAfterResponse } from "@/server/services/after-response";
import { enforceLimit } from "@/server/services/enforce-limit";
import { enqueueEmail } from "@/server/services/email.service";

/**
 * Back-in-stock alerts (M8a-2b, ADR 0042). One request = "email me ONCE when this is available again":
 *  - only a product that is visible and sold out right now can be asked for (an in-stock product needs no alert);
 *  - one alert per person and product; asking again after it was sent reopens the same row;
 *  - at most MAX_STOCK_ALERTS waiting per person, enforced under the owner's row lock;
 *  - the job below queues the email in the SAME transaction that marks the alert finished, so it is sent if and only if
 *    it was recorded, and never twice; it needs no event hook, so it works for every way stock can return (a restock,
 *    a cancelled order, an expired reservation, a bundle's last missing part).
 * Not marketing: it is the one message the person asked for, and needs no consent setting.
 */

type Deps = { now?: () => Date };
const clock = (deps: Deps): Date => (deps.now ?? (() => new Date()))();

export type AlertToggleResult = { status: "waiting" | "cancelled"; changed: boolean };

export async function setStockAlert(
  userId: string,
  productId: string,
  on: boolean,
  locale: AlertLocale,
  deps: Deps = {},
): Promise<AlertToggleResult> {
  const now = clock(deps);
  await enforceLimit(policies.stockAlertWriteUser, userId);
  return getDb().$transaction(async (tx) => {
    if (!(await repo.lockOwner(userId, tx))) {
      throw new AppError("NOT_FOUND", "Account not found", {
        details: { issue: "account_not_found" },
      });
    }
    if (!on) {
      return { status: "cancelled", changed: await repo.deleteAlert(userId, productId, tx) };
    }
    const existing = await repo.findAlert(userId, productId, tx);
    if (existing && existing.notifiedAt === null) return { status: "waiting", changed: false };
    const product = await repo.visibleProduct(productId, tx);
    if (!product || product.available === null) {
      throw new AppError("NOT_FOUND", "Product not available", {
        details: { issue: "alert_unavailable" },
      });
    }
    if (product.available > 0) {
      throw new AppError("CONFLICT", "Product is in stock", { details: { issue: "in_stock" } });
    }
    if ((await repo.countWaitingAlerts(userId, tx)) >= MAX_STOCK_ALERTS) {
      throw new AppError("CONFLICT", "Too many alerts", { details: { issue: "alert_limit" } });
    }
    await repo.openAlert(userId, productId, locale, now, tx);
    return { status: "waiting", changed: true };
  });
}

export type AlertView = {
  productId: string;
  slug: string;
  title: Record<Locale, string>;
  createdAt: Date;
  notifiedAt: Date | null;
};

/** The person's alerts for the notifications page: waiting ones first, then the ones sent within the retention window. */
export async function listAlertsFor(userId: string): Promise<AlertView[]> {
  const rows = await repo.listAlerts(userId, MAX_STOCK_ALERTS + 20);
  return rows.map((r) => ({
    productId: r.productId,
    slug: r.slug,
    title: { en: r.titleEn, ar: r.titleAr },
    createdAt: r.createdAt,
    notifiedAt: r.notifiedAt,
  }));
}

/** Products examined per run: far above what a small shop has sold out at once, and it keeps one run short. */
const PRODUCTS_PER_RUN = 100;

export type AlertRunSummary = { products: number; emails: number };

/**
 * The alert job (every tick; idempotent, safe to run twice). For each product that has a waiting alert and is back in
 * stock: inside ONE transaction it locks the waiting alerts (SKIP LOCKED), takes the product's daily slot (at most one
 * batch a day per product), queues one email per alert and marks them finished. A product whose slot is taken, or
 * that sold out again, simply waits for a later run. Email addresses are never logged.
 */
export async function sendStockAlerts(deps: Deps = {}): Promise<AlertRunSummary> {
  const now = clock(deps);
  const base = getEnv().APP_URL.replace(/\/+$/, "");
  const productIds = await repo.productsReadyToAlert(PRODUCTS_PER_RUN);
  const emailIds: string[] = [];
  let products = 0;
  for (const productId of productIds) {
    const queued = await getDb().$transaction(async (tx) => {
      const due = await repo.lockDueAlerts(productId, ALERT_BATCH_LIMIT, tx);
      if (due.length === 0) return [];
      if (!(await repo.claimDispatchSlot(productId, now, ALERT_BATCH_INTERVAL_MS, tx))) return [];
      const ids: string[] = [];
      for (const alert of due) {
        const locale: Locale = alert.locale === "ar" ? "ar" : "en";
        ids.push(
          await enqueueEmail(
            {
              template: "back-in-stock",
              to: alert.email,
              locale,
              payload: {
                productTitle: locale === "ar" ? alert.titleAr : alert.titleEn,
                productUrl: `${base}/${locale}/p/${alert.slug}`,
                alertsUrl: `${base}/${locale}/account/notifications`,
              },
            },
            { db: tx, now },
          ),
        );
      }
      await repo.markAlertsNotified(
        due.map((a) => a.id),
        now,
        tx,
      );
      return ids;
    });
    if (queued.length > 0) products += 1;
    emailIds.push(...queued);
  }
  if (emailIds.length > 0)
    logger.info("stock_alerts_queued", { products, emails: emailIds.length });
  dispatchAfterResponse(emailIds);
  return { products, emails: emailIds.length };
}

/** Deletes alerts sent more than ALERT_RETENTION_DAYS ago and old dispatch marks. Daily. */
export async function pruneStockAlerts(
  deps: Deps = {},
): Promise<{ alerts: number; dispatches: number }> {
  const now = clock(deps);
  return repo.pruneAlerts(new Date(now.getTime() - ALERT_RETENTION_DAYS * 86_400_000));
}
