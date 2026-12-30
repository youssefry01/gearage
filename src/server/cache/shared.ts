import { revalidateTag, unstable_cache } from "next/cache";

/**
 * What every visitor sees the same, kept between visits and shared by all server instances (ADR 0058). The page itself is
 * still made per visit, so filters and the router work as always; it just has nothing to ask the database.
 *
 * After five minutes a value is renewed in the background: that visit still gets the old one. A change by staff, an order or a
 * review drops it at once by its tag. Never for anything personal, and never where money is decided: the cart and the checkout
 * read the database.
 *
 * Values travel as JSON, so they must survive that: no Date, Map or class (tests/db checks the product page and the listing).
 * Outside a Next.js server (tests, scripts) there is no such cache and the database answers directly.
 */
const SECONDS = process.env.TEST_MODE === "1" ? 1 : 300;
/** Everything the catalog and the settings show. */
const CATALOG = "catalog";
const productTag = (slug: string) => `product:${slug}`;

export function shared<A extends (string | number)[], T>(
  name: string,
  load: (...args: A) => Promise<T>,
): (...args: A) => Promise<T> {
  return (...args) => keep(name, [CATALOG], load, args);
}

/** The same for one product, whose slug is the first argument: also dropped when only that product changes. */
export function sharedByProduct<A extends (string | number)[], T>(
  name: string,
  load: (slug: string, ...args: A) => Promise<T>,
): (slug: string, ...args: A) => Promise<T> {
  return (...args) => keep(name, [CATALOG, productTag(args[0])], load, args);
}

function keep<A extends (string | number)[], T>(
  name: string,
  tags: string[],
  load: (...args: A) => Promise<T>,
  args: A,
): Promise<T> {
  if (!process.env.NEXT_RUNTIME) return load(...args);
  // Every release starts fresh: a new version may expect another shape than the one that was kept.
  const release = process.env.VERCEL_DEPLOYMENT_ID ?? "";
  return unstable_cache(load, [name, release], { tags, revalidate: SECONDS })(...args);
}

const NOW = { expire: 0 };
export const dropCatalog = (): void => revalidateTag(CATALOG, NOW);
export const dropProduct = (slug: string): void => revalidateTag(productTag(slug), NOW);
