import type { CategoryNode } from "@/domain/category-tree";
import {
  INDEXABLE_PATHS,
  categorySitemapPaths,
  productSitemapPages,
  type SitemapPage,
  type SitemapProduct,
} from "@/lib/sitemap";
import { logger } from "@/lib/logger";
import { lastGood, type LastGood } from "@/server/cache/last-good";
import { getCategoryTree } from "./category.service";
import { listSitemapProducts } from "./product.service";

export type SitemapSources = {
  loadCategories: () => Promise<readonly CategoryNode[]>;
  loadProducts: () => Promise<readonly SitemapProduct[]>;
  onError?: (error: unknown) => void;
  now?: () => number;
};

const TTL_MS = 60 * 60 * 1000; // regenerate hourly, as the old `revalidate = 3600` did
const RETRY_MS = 30 * 1000; // after a failure, try again in 30 s (not on every request)

/**
 * The paths the sitemap lists: the static pages plus categories and products from the database.
 *
 * It NEVER throws. If the database fails, the last good list is served (a crawler keeps seeing the full sitemap
 * through a short outage); if there never was one (cold start during an outage) the minimal sitemap, the static
 * pages only, is served. Both are valid XML with a 200, and neither is cached for long: the degraded answer is not
 * remembered as good, and a retry runs after RETRY_MS.
 */
export function createSitemapService(src: SitemapSources): LastGood<SitemapPage[]> {
  const fixed = INDEXABLE_PATHS.map((path): SitemapPage => ({ path }));
  return lastGood<SitemapPage[]>(
    async () => {
      // Both reads must succeed: a half-built list (categories without products) would be a misleading "good" one.
      const [tree, products] = await Promise.all([src.loadCategories(), src.loadProducts()]);
      return [
        ...fixed,
        ...categorySitemapPaths(tree).map((path) => ({ path })),
        ...productSitemapPages(products),
      ];
    },
    {
      ttlMs: TTL_MS,
      retryMs: RETRY_MS,
      fallback: fixed,
      onError: src.onError,
      now: src.now,
    },
  );
}

let shared: LastGood<SitemapPage[]> | undefined;

/** The process-wide instance the route uses. */
export function sitemapPaths(): Promise<{ value: SitemapPage[]; degraded: boolean }> {
  shared ??= createSitemapService({
    loadCategories: getCategoryTree,
    loadProducts: listSitemapProducts,
    onError: (error) =>
      logger.error("sitemap: database read failed, serving the last good or minimal sitemap", {
        error,
      }),
  });
  return shared.get();
}

/** Test hook. */
export function resetSitemapService(): void {
  shared = undefined;
}
