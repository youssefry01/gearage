import { beforeAll, describe, expect, it } from "vitest";
import type { ListingFilters } from "@/domain/listing";
import { RATING_FILTER_OPTIONS, meetsMinRating, ratingSortScore } from "@/domain/review";
import { queryListing } from "@/server/repositories/listing.repository";
import { clearCategoryCaches } from "@/server/services/category.service";
import { getListing } from "@/server/services/listing.service";
import { db, makeProduct, resetData } from "./helpers";

// Rating in listings (M8a-1b): the SQL filter, facet count and sort are checked against their TypeScript twins
// (`meetsMinRating`, `ratingSortScore`). The counters are written directly here (the trigger that keeps them is
// tested in review.db.test.ts); the product CHECK still applies, so every pair below is a legal one.

const CATEGORY = "components/ratings";
type Case = { id: string; count: number; sum: number; inStock: boolean };
let cases: Case[] = [];

const filters = (over: Partial<ListingFilters> = {}): ListingFilters => ({
  brands: [],
  tags: [],
  inStock: false,
  onSale: false,
  specs: {},
  sort: "popular",
  page: 1,
  ...over,
});

// Boundaries of "4 stars and up" (3.95 shows as 4.0), a single review, long records, unrated.
const PAIRS: [count: number, sum: number][] = [
  [0, 0],
  [0, 0],
  [1, 5],
  [1, 4],
  [1, 3],
  [20, 79],
  [20, 78],
  [20, 80],
  [20, 87],
  [3, 12],
  [3, 11],
  [10, 45],
  [10, 50],
  [200, 960],
  [200, 790],
  [200, 780],
  [7, 28],
  [7, 27],
  [100, 395],
  [100, 394],
];

beforeAll(async () => {
  await resetData();
  clearCategoryCaches();
  cases = [];
  for (const [i, [count, sum]] of PAIRS.entries()) {
    const inStock = i % 3 !== 0;
    const p = await makeProduct({ categoryPath: CATEGORY, onHand: inStock ? 5 : 0 });
    await db().product.update({
      where: { id: p.id },
      data: { reviewCount: count, ratingSum: sum },
    });
    cases.push({ id: p.id, count, sum, inStock });
  }
});

const list = (f: ListingFilters, extra: { withFacets?: boolean } = {}) =>
  queryListing({
    categoryPath: CATEGORY,
    filters: f,
    specDefs: [],
    pageSize: 100,
    withFacets: extra.withFacets ?? true,
  });

describe("listing: rating filter (SQL twin of meetsMinRating)", () => {
  it("lists exactly the products whose displayed average reaches the threshold", async () => {
    for (const min of RATING_FILTER_OPTIONS) {
      const expected = cases.filter((c) => meetsMinRating(c.count, c.sum, min)).map((c) => c.id);
      const r = await list(filters({ minRating: min }));
      expect(r.rows.map((x) => x.id).sort(), `min ${min}`).toEqual([...expected].sort());
      expect(r.total).toBe(expected.length);
    }
  });

  it("a product that shows 4.0 is in, one that shows 3.9 is out, unrated products are never in", async () => {
    const r = await list(filters({ minRating: 4 }));
    const ids = new Set(r.rows.map((x) => x.id));
    const at = (count: number, sum: number) =>
      cases.find((c) => c.count === count && c.sum === sum);
    expect(ids.has(at(20, 79)!.id)).toBe(true);
    expect(ids.has(at(20, 78)!.id)).toBe(false);
    expect(ids.has(at(1, 4)!.id)).toBe(true); // one 4-star review shows 4.0
    expect(ids.has(at(1, 3)!.id)).toBe(false);
    for (const c of cases.filter((x) => x.count === 0)) expect(ids.has(c.id)).toBe(false);
  });

  it("the facet count is disjunctive: it ignores its own selection and obeys the other filters", async () => {
    const meets = (c: Case) => meetsMinRating(c.count, c.sum, 4);
    const none = await list(filters());
    expect(none.facets.ratings[4]).toBe(cases.filter(meets).length);
    const withRating = await list(filters({ minRating: 4 }));
    expect(withRating.facets.ratings[4]).toBe(cases.filter(meets).length);
    const stockOnly = await list(filters({ inStock: true, minRating: 4 }));
    expect(stockOnly.facets.ratings[4]).toBe(cases.filter((c) => c.inStock && meets(c)).length);
    expect(stockOnly.total).toBe(cases.filter((c) => c.inStock && meets(c)).length);
  });

  it("rows carry the counters the card needs", async () => {
    const r = await list(filters(), { withFacets: false });
    for (const row of r.rows) {
      const c = cases.find((x) => x.id === row.id)!;
      expect([row.reviewCount, row.ratingSum]).toEqual([c.count, c.sum]);
    }
  });
});

describe("listing: rating sort (SQL twin of ratingSortScore)", () => {
  it("orders by the smoothed score, rated products first, ties by review count then id", async () => {
    const r = await list(filters({ sort: "rating" }), { withFacets: false });
    const expected = [...cases]
      .sort((a, b) => {
        const sa = ratingSortScore(a.count, a.sum);
        const sb = ratingSortScore(b.count, b.sum);
        if ((sa === null) !== (sb === null)) return sa === null ? 1 : -1;
        if (sa !== null && sb !== null && sa !== sb) return sb - sa;
        return b.count - a.count || (a.id < b.id ? -1 : 1);
      })
      .map((c) => c.id);
    expect(r.rows.map((x) => x.id)).toEqual(expected);
    // Every rated product comes before every unrated one.
    const firstUnrated = r.rows.findIndex((x) => x.reviewCount === 0);
    expect(r.rows.slice(firstUnrated).every((x) => x.reviewCount === 0)).toBe(true);
    expect(firstUnrated).toBeGreaterThan(0);
  });

  it("one record of 5 stars does not outrank 4.8 over 200 reviews", async () => {
    const r = await list(filters({ sort: "rating" }), { withFacets: false });
    const pos = (count: number, sum: number) =>
      r.rows.findIndex((x) => x.reviewCount === count && x.ratingSum === sum);
    expect(pos(200, 960)).toBeLessThan(pos(1, 5));
  });

  it("pages are disjoint and cover the set, with the filter and without", async () => {
    for (const f of [filters({ sort: "rating" }), filters({ sort: "rating", minRating: 4 })]) {
      const seen: string[] = [];
      let total = 0;
      for (let page = 1; page <= 10; page++) {
        const r = await queryListing({
          categoryPath: CATEGORY,
          filters: { ...f, page },
          specDefs: [],
          pageSize: 4,
          withFacets: false,
        });
        total = r.total;
        seen.push(...r.rows.map((x) => x.id));
        if (r.rows.length < 4) break;
      }
      expect(new Set(seen).size).toBe(seen.length);
      expect(seen.length).toBe(total);
    }
  });
});

describe("listing: rating does not add statements", () => {
  it("a request with the rating filter and sort is still exactly three statements", async () => {
    let calls = 0;
    const real = db();
    const counting = new Proxy(real, {
      get(target, prop, receiver) {
        if (prop === "$queryRaw")
          return (...args: unknown[]) => {
            calls++;
            return (target.$queryRaw as (...a: unknown[]) => unknown)(...args);
          };
        return Reflect.get(target, prop, receiver);
      },
    }) as typeof real;
    await queryListing(
      {
        categoryPath: CATEGORY,
        filters: filters({ sort: "rating", minRating: 4 }),
        specDefs: [],
        pageSize: 24,
      },
      counting,
    );
    expect(calls).toBe(3);
  });
});

describe("listing view: cards and counts", () => {
  it("cards show the average and count of rated products, null for unrated ones", async () => {
    const view = await getListing(CATEGORY, { rating: "4", sort: "rating" }, 100);
    expect(view.filters.minRating).toBe(4);
    expect(view.ratingCounts[4]).toBe(view.total);
    for (const card of view.items) {
      expect(card.rating).not.toBeNull();
      expect(card.rating!.average).toBeGreaterThanOrEqual(4);
    }
    const all = await getListing(CATEGORY, {}, 100);
    const unrated = all.items.filter((c) => c.rating === null).length;
    expect(unrated).toBe(cases.filter((c) => c.count === 0).length);
  });
});
