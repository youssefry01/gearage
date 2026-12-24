import { MAX_WISHLIST, WISHLIST_PAGE_SIZE, wishlistPageCount } from "@/domain/wishlist";
import { policies } from "@/domain/rate-limit";
import type { Locale } from "@/i18n/locales";
import { AppError } from "@/lib/errors";
import { getDb } from "@/server/db";
import * as repo from "@/server/repositories/wishlist.repository";
import { enforceLimit } from "@/server/services/enforce-limit";
import { getCardsBySlugs } from "@/server/services/cards.service";
import type { ProductCardData } from "@/server/services/listing.service";

/**
 * The signed-in person's wishlist (M8a-2b, ADR 0042). Called by `authedAction`s and by pages that already proved the
 * session, with the user id from that session. Rules:
 *  - every query is scoped by that user id (no way to reach another account's list);
 *  - saving takes the owner's row lock first, so the limit of MAX_WISHLIST holds under concurrent requests;
 *  - saving the same product twice, or removing one that is not there, is harmless (idempotent), so a double click or a
 *    retried request never errors;
 *  - only products a shopper may see can be saved (the shared visibility rule); a hidden one can always be removed;
 *  - writes count against one per-account budget BEFORE any work. Nothing here logs a product or a person.
 */

type Deps = { now?: () => Date };
const clock = (deps: Deps): Date => (deps.now ?? (() => new Date()))();

export type WishlistToggleResult = { status: "saved" | "removed"; changed: boolean };

export async function setWishlist(
  userId: string,
  productId: string,
  on: boolean,
  deps: Deps = {},
): Promise<WishlistToggleResult> {
  const now = clock(deps);
  await enforceLimit(policies.wishlistWriteUser, userId);
  return getDb().$transaction(async (tx) => {
    if (!(await repo.lockOwner(userId, tx))) {
      throw new AppError("NOT_FOUND", "Account not found", {
        details: { issue: "account_not_found" },
      });
    }
    if (!on) {
      return { status: "removed", changed: await repo.deleteWishlistItem(userId, productId, tx) };
    }
    const count = await repo.countWishlist(userId, tx);
    // Already saved: nothing to add and nothing to refuse, even when the list is full or the product was hidden since.
    const saved = new Set(await repo.listWishlistProductIds(userId, tx));
    if (saved.has(productId)) return { status: "saved", changed: false };
    if (!(await repo.visibleProduct(productId, tx))) {
      throw new AppError("NOT_FOUND", "Product not available", {
        details: { issue: "product_unavailable" },
      });
    }
    if (count >= MAX_WISHLIST) {
      throw new AppError("CONFLICT", "Wishlist is full", { details: { issue: "wishlist_full" } });
    }
    await repo.insertWishlistItem(userId, productId, now, tx);
    return { status: "saved", changed: true };
  });
}

export type WishlistEntry =
  | { kind: "product"; productId: string; card: ProductCardData }
  | { kind: "gone"; productId: string; title: Record<Locale, string> };

export type WishlistPage = {
  total: number;
  page: number;
  pages: number;
  entries: WishlistEntry[];
};

/**
 * One numbered page of the wishlist, newest first. A page number past the end shows the last page. Two statements for
 * the rows and the cards however many products (never one per product).
 */
export async function getWishlistPage(
  userId: string,
  requestedPage: number,
): Promise<WishlistPage> {
  const total = await repo.countWishlist(userId);
  const pages = wishlistPageCount(total);
  const page = Math.min(Math.max(requestedPage, 1), pages);
  const rows = await repo.listWishlistPage(
    userId,
    WISHLIST_PAGE_SIZE,
    (page - 1) * WISHLIST_PAGE_SIZE,
  );
  const visibleSlugs = rows.filter((r) => r.visible).map((r) => r.slug);
  const cards = await getCardsBySlugs(visibleSlugs, WISHLIST_PAGE_SIZE);
  const bySlug = new Map(cards.map((c) => [c.slug, c]));
  const entries = rows.map<WishlistEntry>((r) => {
    const card = r.visible ? bySlug.get(r.slug) : undefined;
    return card
      ? { kind: "product", productId: r.productId, card }
      : { kind: "gone", productId: r.productId, title: { en: r.titleEn, ar: r.titleAr } };
  });
  return { total, page, pages, entries };
}

/** What the hearts and alert buttons need: product ids only. */
export async function getSavedIds(
  userId: string,
): Promise<{ wishlist: string[]; alerts: string[] }> {
  const [wishlist, alerts] = await Promise.all([
    repo.listWishlistProductIds(userId),
    repo.listWaitingAlertProductIds(userId),
  ]);
  return { wishlist, alerts };
}
