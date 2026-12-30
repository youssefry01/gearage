import { type CategoryNode, buildCategoryTree, findCategory } from "@/domain/category-tree";
import type { SpecDef } from "@/domain/specs";
import { resolveSpecDefinitions, specOwnerPath } from "@/domain/specs";
import { shared } from "@/server/cache/shared";
import { ttlCache } from "@/server/cache/ttl";
import {
  fetchActiveCategories,
  fetchSpecDefinitionsByPath,
} from "@/server/repositories/category.repository";

const TTL_MS = 60_000;

const categories = shared("categories", fetchActiveCategories);
const specDefinitions = shared("spec-definitions", async () => [
  ...(await fetchSpecDefinitionsByPath()),
]);

// In front of the shared cache, so one page does not read the same thing from it several times.
const treeCache = ttlCache(async () => buildCategoryTree(await categories()), TTL_MS);
// Straight from the database, asked at most once a minute however many made-up addresses are visited.
const missedCache = ttlCache(async () => buildCategoryTree(await fetchActiveCategories()), TTL_MS);
const specCache = ttlCache(async () => new Map(await specDefinitions()), TTL_MS);

/**
 * The storefront category tree (active categories that contain visible products). With no DATABASE_URL (the CI
 * `verify` build, which has no database) it is empty; with one configured, a database error propagates on purpose:
 * a static page must fail to (re)generate and keep serving its last good version rather than cache an empty menu.
 */
export async function getCategoryTree(): Promise<CategoryNode[]> {
  if (!process.env.DATABASE_URL) return [];
  return treeCache.get();
}

/**
 * A category unknown to the cache is looked up in the database before the page says 404: Next.js renews an old value only after
 * a page that worked, so a category added outside the back office could stay "not found" for good.
 */
export async function getCategory(trail: readonly string[]) {
  const known = findCategory(await getCategoryTree(), trail);
  if (known || !process.env.DATABASE_URL) return known;
  return findCategory(await missedCache.get(), trail);
}

/** Spec definitions that apply to a category path: its own, else the nearest ancestor's (ADR 0009). */
export async function getSpecDefinitions(categoryPath: string): Promise<readonly SpecDef[]> {
  if (!process.env.DATABASE_URL) return [];
  return resolveSpecDefinitions(categoryPath, await specCache.get());
}

/** Category path to the path that owns its spec definitions (the compare group of a product). Cached like the definitions. */
export type SpecOwnerResolver = (categoryPath: string) => string;

export async function getSpecOwnerResolver(): Promise<SpecOwnerResolver> {
  if (!process.env.DATABASE_URL) return (path) => path;
  const owners = new Set((await specCache.get()).keys());
  return (path) => specOwnerPath(path, owners);
}

/** Test hook. */
export function clearCategoryCaches(): void {
  treeCache.clear();
  missedCache.clear();
  specCache.clear();
}
