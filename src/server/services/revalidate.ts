import { revalidatePath } from "next/cache";
import { productHref } from "@/domain/catalog";
import { locales } from "@/i18n/locales";
import { clearCategoryCaches } from "@/server/services/category.service";
import { logger } from "@/lib/logger";
import { slugsTouchedByOrder } from "@/server/repositories/order.repository";
import { clearTopicCounts } from "@/server/services/topic-counts.service";

/**
 * The store's pages are static and refreshed on a timer; a staff change should show at once. The whole store layout is
 * marked stale (every page under it is rebuilt on its next visit), because prices, stock and names appear on many pages.
 */
export function refreshCatalog(): void {
  clearCategoryCaches();
  clearTopicCounts();
  revalidatePath("/[locale]", "layout");
  revalidatePath("/sitemap.xml");
}

/** One product changed for everyone (a review, its stock): its page is made again on the next visit, in every language. */
export function refreshProduct(slug: string): void {
  for (const locale of locales) revalidatePath(`/${locale}${productHref(slug)}`);
}

/**
 * An order took stock or gave it back: the pages of its products show the new number. Listings follow on their timer.
 * Never fails the order it follows; the pages renew themselves within minutes anyway.
 */
export async function refreshOrderedProducts(orderId: string): Promise<void> {
  try {
    (await slugsTouchedByOrder(orderId)).forEach(refreshProduct);
  } catch (error) {
    logger.warn("product_refresh_failed", { orderId, err: error });
  }
}
