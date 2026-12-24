import { z } from "zod";

/**
 * Wishlist and back-in-stock alerts (M8a-2b, ADR 0042). Pure: no I/O, no framework.
 *
 * A wishlist is a person's private list of products, kept on the account (signed in only, decided 2026-12-18). A
 * back-in-stock alert is one request, "email me once when this is available again". It is NOT marketing: the person asked
 * for exactly one message about one product, it is sent once, and then it is over.
 */

/** A person keeps at most this many products (decided 2026-12-18). Enforced under the owner's row lock in the service. */
export const MAX_WISHLIST = 200;
/** Waiting alerts per person. Each one can become an email, so the cap is far lower than the wishlist's. */
export const MAX_STOCK_ALERTS = 50;
/** Wishlist page size: numbered pages like every other list (crawlable-style URLs, no infinite scroll). */
export const WISHLIST_PAGE_SIZE = 24;
/**
 * At most one batch of alert emails per product in this window (decided 2026-12-18). A product that sells out and
 * comes back several times in a day therefore causes one batch, not a burst; anyone still waiting is served by the first
 * run after the window.
 */
export const ALERT_BATCH_INTERVAL_MS = 24 * 60 * 60 * 1000;
/** Finished alerts are kept this long (so the person can see what was sent), then deleted by the daily job. */
export const ALERT_RETENTION_DAYS = 30;
/** Most alert emails one batch queues for one product; anyone beyond that waits for the next batch (Brevo free quota stays calm). */
export const ALERT_BATCH_LIMIT = 200;

export const ALERT_LOCALES = ["en", "ar"] as const;
export type AlertLocale = (typeof ALERT_LOCALES)[number];

export const productIdSchema = z.object({ productId: z.uuid() });
/** `on: true` saves, `on: false` removes. Saying the same thing twice is harmless (idempotent). */
export const wishlistToggleSchema = productIdSchema.extend({ on: z.boolean() });
export const stockAlertToggleSchema = productIdSchema.extend({
  on: z.boolean(),
  locale: z.enum(ALERT_LOCALES),
});
export type WishlistToggleInput = z.infer<typeof wishlistToggleSchema>;
export type StockAlertToggleInput = z.infer<typeof stockAlertToggleSchema>;

/** What /api/account/saved returns: ids only, so the page can mark hearts and alert buttons without any product data. */
export type SavedState = { signedIn: boolean; wishlist: string[]; alerts: string[] };
export const EMPTY_SAVED: SavedState = { signedIn: false, wishlist: [], alerts: [] };

export function parseSavedState(value: unknown): SavedState | null {
  const parsed = z
    .object({
      signedIn: z.boolean(),
      wishlist: z.array(z.uuid()).max(MAX_WISHLIST),
      alerts: z.array(z.uuid()).max(MAX_STOCK_ALERTS),
    })
    .safeParse(value);
  return parsed.success ? parsed.data : null;
}

/**
 * Whether the daily slot for a product is free: nothing was sent for it, or the last batch is older than the interval.
 * The database claims the slot atomically with the same rule (`claimDispatchSlot`); this is the readable statement of it
 * and what the tests pin.
 */
export function batchDue(lastSentAt: Date | null, now: Date): boolean {
  return lastSentAt === null || now.getTime() - lastSentAt.getTime() >= ALERT_BATCH_INTERVAL_MS;
}

/** The number of pages for a wishlist of this size (at least one, so an empty list still has page 1). */
export function wishlistPageCount(total: number): number {
  return Math.max(1, Math.ceil(total / WISHLIST_PAGE_SIZE));
}
