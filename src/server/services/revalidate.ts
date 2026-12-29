import { revalidatePath } from "next/cache";
import { clearCategoryCaches } from "@/server/services/category.service";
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
