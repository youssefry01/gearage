import { revalidatePath } from "next/cache";
import { dropCatalog, dropProduct } from "@/server/cache/shared";
import { clearCategoryCaches } from "@/server/services/category.service";
import { logger } from "@/lib/logger";
import { slugsTouchedByOrder } from "@/server/repositories/order.repository";
import { clearTopicCounts } from "@/server/services/topic-counts.service";

/**
 * Pages and what they read are kept and renewed on a timer (ADR 0058); a staff change should show at once. The whole store layout is
 * marked stale (every page under it is rebuilt on its next visit), because prices, stock and names appear on many pages.
 */
export function refreshCatalog(): void {
  clearCategoryCaches();
  clearTopicCounts();
  dropCatalog();
  revalidatePath("/[locale]", "layout");
  revalidatePath("/sitemap.xml");
}

/** One product changed for everyone (a review, its stock): its page reads the database again on the next visit. */
export const refreshProduct = (slug: string): void => dropProduct(slug);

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
