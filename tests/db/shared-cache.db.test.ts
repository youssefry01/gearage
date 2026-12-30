import { beforeEach, describe, expect, it } from "vitest";
import { makeBundle, makeProduct, resetData } from "./helpers";

const { getProductPage } = await import("@/server/services/product.service");
const { getListing } = await import("@/server/services/listing.service");
const { getTopicCounts } = await import("@/server/services/topic-counts.service");
const { clearCategoryCaches, getCategory, getCategoryTree } =
  await import("@/server/services/category.service");
const settings = await import("@/server/services/store-settings.service");

/** The shared cache keeps values as JSON (ADR 0058): one that does not survive it would reach shoppers broken. */
const survives = (value: unknown) => expect(JSON.parse(JSON.stringify(value))).toEqual(value);

beforeEach(resetData);

describe("values kept in the shared cache survive JSON", () => {
  it("product and bundle pages", async () => {
    const cpu = await makeProduct({ categoryPath: "components/cpus", onHand: 4, cost: 100 });
    const gpu = await makeProduct({ categoryPath: "components/gpus", onHand: 2 });
    const bundle = await makeBundle({ components: [{ product: cpu }, { product: gpu }] });
    for (const { slug } of [cpu, bundle]) {
      const page = await getProductPage(slug);
      expect(page?.slug).toBe(slug);
      survives(page);
    }
  });

  it("listings, counts and settings", async () => {
    await makeProduct({ categoryPath: "components/cpus", onHand: 4 });
    const listing = await getListing("components/cpus", { sort: "newest" });
    expect(listing.items).toHaveLength(1);
    survives(listing);
    survives(await getTopicCounts("components/cpus"));
    for (const read of Object.values(settings.shownSettings)) survives(await read());
  });

  it("a category the cache does not know yet is asked for in the database before it is a 404", async () => {
    clearCategoryCaches();
    await makeProduct({ categoryPath: "components/cpus" });
    expect(await getCategory(["components", "cpus"])).toBeTruthy();
    await makeProduct({ categoryPath: "monitors" });
    expect((await getCategoryTree()).map((c) => c.path)).toEqual(["components"]);
    expect((await getCategory(["monitors"]))?.node.path).toBe("monitors");
    expect(await getCategory(["nope"])).toBeFalsy();
    clearCategoryCaches();
  });

  it("a product that does not exist is no page, not an error", async () => {
    expect(await getProductPage("made-up-address")).toBeNull();
  });
});
