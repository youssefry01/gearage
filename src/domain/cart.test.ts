import { describe, expect, it } from "vitest";
import {
  MAX_CART_LINES,
  mergeCartLines,
  parseLines,
  priceCart,
  sanitizeLines,
  serializeLines,
  type CartLineInput,
  type CartProduct,
  withPromoDiscount,
} from "./cart";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const line = (n: number, quantity: number, seenPrice: number | null = null): CartLineInput => ({
  productId: id(n),
  quantity,
  seenPrice,
});
const product = (n: number, over: Partial<CartProduct> = {}): CartProduct => ({
  productId: id(n),
  type: "PHYSICAL",
  slug: `p-${n}`,
  categoryPath: "components/cpus",
  titleEn: `Product ${n}`,
  titleAr: `منتج ${n}`,
  brandNameEn: null,
  brandNameAr: null,
  imageUrl: null,
  imageAltEn: null,
  imageAltAr: null,
  visible: true,
  effectivePrice: 100_000,
  listTotal: 100_000,
  compareAtPrice: null,
  available: 20,
  ordersPaused: false,
  lowStockThreshold: 3,
  ...over,
});
const catalog = (...ps: CartProduct[]) => new Map(ps.map((p) => [p.productId, p]));

describe("sanitizeLines and the query-string format", () => {
  it("keeps valid lines, drops bad ids and quantities, one line per product, first wins", () => {
    const out = sanitizeLines([
      { productId: id(1), quantity: 2, seenPrice: 500 },
      { productId: id(1), quantity: 9, seenPrice: 1 },
      { productId: "nope", quantity: 1 },
      { productId: id(2), quantity: 0 },
      { productId: id(3), quantity: 11 },
      { productId: id(4), quantity: 1.5 },
      { productId: id(5), quantity: "3" },
      null,
      { productId: id(6), quantity: 10, seenPrice: -5 },
    ]);
    expect(out).toEqual([line(1, 2, 500), line(6, 10, null)]);
  });
  it("lower-cases ids and caps the number of lines", () => {
    const many = Array.from({ length: MAX_CART_LINES + 5 }, (_, i) => line(i + 1, 1));
    expect(sanitizeLines(many)).toHaveLength(MAX_CART_LINES);
    expect(sanitizeLines([{ productId: id(1).toUpperCase(), quantity: 1 }])[0]?.productId).toBe(
      id(1),
    );
  });
  it("round-trips through the query string", () => {
    const lines = [line(1, 2, 12_345), line(2, 1)];
    expect(parseLines(serializeLines(lines))).toEqual(lines);
  });
  it("parseLines survives garbage and oversize input (a bad price only clears the price)", () => {
    expect(parseLines(null)).toEqual([]);
    expect(parseLines("")).toEqual([]);
    expect(parseLines("x".repeat(5000))).toEqual([]);
    expect(parseLines(`${id(1)}.abc,${id(2)}.3.zz,,,${id(3)}.2.-4`)).toEqual([
      line(2, 3, null),
      line(3, 2, null),
    ]);
  });
});

describe("mergeCartLines (larger quantity, capped by stock and 10)", () => {
  const caps = new Map([
    [id(1), 10],
    [id(2), 3],
    [id(3), 0],
    [id(4), 10],
  ]);
  it("takes the larger quantity, never the sum", () => {
    const { lines, summary } = mergeCartLines([line(1, 4)], [line(1, 3)], caps);
    expect(lines).toEqual([line(1, 4)]);
    expect(summary).toEqual({ added: 0, raised: 0, reduced: 0, dropped: 0 });
  });
  it("raises a line when the guest wants more, and adds new products", () => {
    const { lines, summary } = mergeCartLines([line(1, 2)], [line(1, 5), line(4, 1)], caps);
    expect(lines).toEqual([line(1, 5), line(4, 1)]);
    expect(summary).toEqual({ added: 1, raised: 1, reduced: 0, dropped: 0 });
  });
  it("caps a touched line by stock, and says so", () => {
    const { lines, summary } = mergeCartLines([], [line(2, 8)], caps);
    expect(lines).toEqual([line(2, 3)]);
    expect(summary.reduced).toBe(1);
  });
  it("caps at 10 even when stock is higher", () => {
    const { lines } = mergeCartLines([line(4, 10)], [line(4, 10)], new Map([[id(4), 500]]));
    expect(lines[0]?.quantity).toBe(10);
  });
  it("keeps a sold-out product as one visible line", () => {
    const { lines } = mergeCartLines([], [line(3, 4)], caps);
    expect(lines).toEqual([line(3, 1)]);
  });
  it("never changes an account line the guest did not touch", () => {
    const { lines } = mergeCartLines([line(2, 9)], [line(4, 1)], caps);
    expect(lines.find((l) => l.productId === id(2))?.quantity).toBe(9);
  });
  it("drops unknown products and respects the line cap (account lines first)", () => {
    const server = Array.from({ length: MAX_CART_LINES }, (_, i) => line(100 + i, 1));
    const bigCaps = new Map([...server.map((l) => [l.productId, 5] as const), [id(1), 5]]);
    const { lines, summary } = mergeCartLines(server, [line(1, 1), line(99, 1)], bigCaps);
    expect(lines).toHaveLength(MAX_CART_LINES);
    expect(summary.dropped).toBe(2);
  });
  it("keeps the price note of the side whose quantity won; the account's on a tie", () => {
    expect(mergeCartLines([line(1, 2, 100)], [line(1, 5, 200)], caps).lines[0]?.seenPrice).toBe(
      200,
    );
    expect(mergeCartLines([line(1, 2, 100)], [line(1, 2, 200)], caps).lines[0]?.seenPrice).toBe(
      100,
    );
    expect(mergeCartLines([line(1, 2, 100)], [line(1, 5, null)], caps).lines[0]?.seenPrice).toBe(
      100,
    );
  });
  it("is idempotent: merging the same guest cart again changes nothing", () => {
    const once = mergeCartLines([line(1, 2)], [line(1, 5), line(2, 2)], caps).lines;
    const twice = mergeCartLines(once, [line(1, 5), line(2, 2)], caps).lines;
    expect(twice).toEqual(once);
  });
});

describe("priceCart", () => {
  it("totals what is bought, in piastres", () => {
    const priced = priceCart(
      [line(1, 2), line(2, 1)],
      catalog(product(1, { effectivePrice: 150_050 }), product(2, { effectivePrice: 99_900 })),
    );
    expect(priced.totals.goodsTotal).toBe(2 * 150_050 + 99_900);
    expect(priced.totals.itemCount).toBe(3);
    expect(priced.totals.hasNotes).toBe(false);
    expect(priced.lines.map((l) => l.status)).toEqual(["ok", "ok"]);
  });
  it("reduces the quantity to what is available and says so", () => {
    const { lines, totals } = priceCart([line(1, 5)], catalog(product(1, { available: 2 })));
    expect(lines[0]).toMatchObject({
      status: "reduced",
      requestedQuantity: 5,
      quantity: 2,
      maxQuantity: 2,
    });
    expect(totals.goodsTotal).toBe(200_000);
    expect(totals.hasNotes).toBe(true);
  });
  it("leaves an out-of-stock line out of the total but keeps it", () => {
    const { lines, totals } = priceCart(
      [line(1, 1), line(2, 2)],
      catalog(product(1, { available: 0 }), product(2)),
    );
    expect(lines[0]).toMatchObject({ status: "out_of_stock", quantity: 0, lineTotal: 0 });
    expect(totals.goodsTotal).toBe(200_000);
    expect(totals.purchasableLines).toBe(1);
  });
  it("says why a paused product cannot be bought: it is not simply out of stock", () => {
    const paused = product(1, { available: 0, ordersPaused: true });
    const { lines, totals } = priceCart([line(1, 2)], catalog(paused));
    expect(lines[0]).toMatchObject({ status: "out_of_stock", stockLevel: "paused", quantity: 0 });
    expect(totals.purchasableLines).toBe(0);
  });
  it("marks a hidden product unavailable and gives it no link", () => {
    const { lines, totals } = priceCart([line(1, 3)], catalog(product(1, { visible: false })));
    expect(lines[0]).toMatchObject({
      status: "unavailable",
      slug: null,
      quantity: 0,
      maxQuantity: 0,
    });
    expect(totals.goodsTotal).toBe(0);
  });
  it("totals at the NEW price and reports the change", () => {
    const { lines, totals } = priceCart([line(1, 2, 90_000)], catalog(product(1)));
    expect(lines[0]?.priceChange).toEqual({ from: 90_000, to: 100_000 });
    expect(totals.goodsTotal).toBe(200_000);
    expect(totals.hasNotes).toBe(true);
  });
  it("reports no change when the seen price is unknown or equal", () => {
    expect(priceCart([line(1, 1, null)], catalog(product(1))).lines[0]?.priceChange).toBeNull();
    expect(priceCart([line(1, 1, 100_000)], catalog(product(1))).lines[0]?.priceChange).toBeNull();
  });
  it("returns unknown ids instead of showing them", () => {
    const priced = priceCart([line(1, 1), line(9, 1)], catalog(product(1)));
    expect(priced.unknownIds).toEqual([id(9)]);
    expect(priced.lines).toHaveLength(1);
  });
  it("computes savings from compare-at (physical) and from the parts total (bundle)", () => {
    const { lines, totals } = priceCart(
      [line(1, 2), line(2, 1)],
      catalog(
        product(1, { compareAtPrice: 120_000 }),
        product(2, { type: "BUNDLE", effectivePrice: 900_000, listTotal: 1_000_000 }),
      ),
    );
    expect(lines[0]?.wasPrice).toBe(120_000);
    expect(lines[1]?.wasPrice).toBe(1_000_000);
    expect(totals.savings).toBe(2 * 20_000 + 100_000);
  });
  it("treats a product that is not stock-tracked as always available up to 10", () => {
    const { lines } = priceCart(
      [line(1, 7)],
      catalog(product(1, { type: "GIFT_CARD", available: null })),
    );
    expect(lines[0]).toMatchObject({ status: "ok", quantity: 7, maxQuantity: 10 });
  });
  it("an empty cart is a zero total", () => {
    expect(priceCart([], catalog()).totals).toEqual({
      itemCount: 0,
      purchasableLines: 0,
      subtotal: 0,
      promoDiscount: 0,
      goodsTotal: 0,
      savings: 0,
      hasNotes: false,
    });
  });
});

describe("withPromoDiscount", () => {
  const priced = () => priceCart([line(1, 2)], catalog(product(1))).totals;
  it("priceCart leaves the promo at zero: goodsTotal equals the subtotal", () => {
    const t = priced();
    expect(t.promoDiscount).toBe(0);
    expect(t.goodsTotal).toBe(t.subtotal);
    expect(t.subtotal).toBe(200_000);
  });
  it("takes the discount off goodsTotal and keeps the subtotal", () => {
    const t = withPromoDiscount(priced(), 30_000);
    expect(t).toMatchObject({ subtotal: 200_000, promoDiscount: 30_000, goodsTotal: 170_000 });
  });
  it("never goes below zero and ignores a negative discount", () => {
    expect(withPromoDiscount(priced(), 999_999_999).goodsTotal).toBe(0);
    expect(withPromoDiscount(priced(), -5)).toMatchObject({
      promoDiscount: 0,
      goodsTotal: 200_000,
    });
  });
});
