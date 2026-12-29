import { describe, expect, it } from "vitest";
import { productSchema, readSpecs, showcaseSchema, specText } from "./product-admin";
import type { SpecDef } from "./specs";

const id = "01a2ba39-6339-7223-8ea3-a808453040c6";
const base = {
  id: null,
  type: "PHYSICAL",
  status: "ACTIVE",
  ordersPaused: false,
  titleEn: "A",
  titleAr: "أ",
  slug: "a",
  sku: "cpu amd 1",
  mpn: "",
  ean: "",
  brandId: null,
  modelName: "",
  categoryId: id,
  shortDescriptionEn: "",
  shortDescriptionAr: "",
  descriptionEn: "",
  descriptionAr: "",
  condition: "NEW",
  price: "1,000",
  compareAtPrice: "",
  cost: "",
  taxClass: "STANDARD",
  lowStockThreshold: "3",
  warrantyMonths: "24",
  weightGrams: "",
  lengthMm: "",
  widthMm: "",
  heightMm: "",
  seoTitleEn: "",
  seoTitleAr: "",
  seoDescriptionEn: "",
  seoDescriptionAr: "",
  tagIds: [],
  specs: {},
  bundle: null,
};
const issues = (over: object) =>
  (productSchema.safeParse({ ...base, ...over }).error?.issues ?? []).map(
    (i) => `${i.path.join(".")}:${i.message}`,
  );

describe("the product form", () => {
  it("reads a complete product", () => {
    expect(productSchema.parse(base)).toMatchObject({
      price: 100_000,
      sku: "CPU-AMD-1",
      mpn: null,
      warrantyMonths: 24,
      weightGrams: null,
    });
  });
  it("explains each mistake at its field", () => {
    expect(issues({ price: "" })).toEqual(["price:required"]);
    // The database wants one for a draft too.
    expect(issues({ status: "DRAFT", price: "" })).toEqual(["price:required"]);
    expect(issues({ compareAtPrice: "900" })).toEqual(["compareAtPrice:compare_at"]);
    expect(issues({ slug: "Bad Slug", ean: "123" })).toEqual(["slug:slug", "ean:ean"]);
  });
  it("checks a bundle's parts and the figure its price mode needs", () => {
    const bundle = {
      mode: "FIXED",
      percent: null,
      discount: "",
      items: [{ componentId: id, quantity: 1 }],
    };
    expect(issues({ type: "BUNDLE", bundle })).toEqual(["bundle.items:two_parts"]);
    expect(
      issues({
        type: "BUNDLE",
        status: "DRAFT",
        bundle: { ...bundle, items: [...bundle.items, ...bundle.items] },
      }),
    ).toEqual(["bundle.items:duplicate_part"]);
    expect(
      issues({
        type: "BUNDLE",
        status: "DRAFT",
        price: "",
        bundle: { ...bundle, mode: "DISCOUNT_FIXED" },
      }),
    ).toEqual(["bundle.discount:required"]);
  });
  it("turns spec texts into values and back", () => {
    const def = (key: string, type: SpecDef["type"]): SpecDef => ({
      key,
      type,
      labelEn: key,
      labelAr: key,
      required: false,
      filterable: false,
      facet: "NONE",
    });
    const defs = [
      def("cores", "NUMBER"),
      def("ecc", "BOOLEAN"),
      def("ports", "STRING_LIST"),
      def("note", "STRING"),
    ];
    const values = readSpecs(defs, {
      cores: "8",
      ecc: "false",
      ports: "HDMI, DP",
      note: " ",
      gone: "x",
    });
    expect(values).toEqual({ cores: 8, ecc: false, ports: ["HDMI", "DP"] });
    expect(specText(values.ports)).toBe("HDMI, DP");
  });
  it("a showcase image needs its texts, credit and permission; a video must be an allowed one", () => {
    const block = { id: null, productId: id, type: "IMAGE", imageKey: "a/b.webp" };
    const of = (b: object) =>
      (showcaseSchema.safeParse(b).error?.issues ?? []).map((i) => i.path[0]);
    expect(of(block)).toEqual(["imageAltEn", "imageAltAr", "credit", "licenseNote"]);
    expect(
      of({ ...block, type: "VIDEO", videoUrl: "https://evil.test/watch?v=dQw4w9WgXcQ" }),
    ).toEqual(["videoUrl"]);
  });
});
