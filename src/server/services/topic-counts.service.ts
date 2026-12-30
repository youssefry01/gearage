import { parseListingParams } from "@/domain/listing";
import type { TopicCounts } from "@/domain/product-topics";
import { shared } from "@/server/cache/shared";
import { ttlCache, type TtlCache } from "@/server/cache/ttl";
import { queryListing } from "@/server/repositories/listing.repository";
import { getSpecDefinitions } from "./category.service";

const TTL_MS = 5 * 60_000;
const byPath = new Map<string, TtlCache<TopicCounts>>();

const count = shared("topic-counts", async (path: string): Promise<TopicCounts> => {
  const { facets } = await queryListing({
    categoryPath: path,
    filters: parseListingParams({}),
    specDefs: await getSpecDefinitions(path),
    pageSize: 1,
  });
  return { path, tags: facets.tags, specs: facets.specs };
});

/**
 * How many products of a category have each tag and filter value, so a product page only links to lists with something
 * else in them. The same counts the category page shows, kept for a few minutes. `path` is a product's own category.
 */
export function getTopicCounts(path: string): Promise<TopicCounts> {
  let cache = byPath.get(path);
  if (!cache) byPath.set(path, (cache = ttlCache(() => count(path), TTL_MS)));
  return cache.get();
}

export const clearTopicCounts = (): void => byPath.clear();
