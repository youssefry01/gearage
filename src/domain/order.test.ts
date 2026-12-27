import { describe, expect, it } from "vitest";
import { allocate } from "./money";
import {
  ORDER_STATUSES,
  buildLineSnapshots,
  canTransition,
  customerCanCancel,
  isCancellableStatus,
  isFinalStatus,
  nextStatuses,
  orderMoney,
  restockEntries,
  selfPart,
  type LineSource,
  type PartSource,
} from "./order";
import { currentLegalVersion } from "./legal";
import { CONSENT_VERSIONS } from "./auth";

const part = (id: string, price: number, over: Partial<PartSource> = {}): PartSource => ({
  productId: id,
  sku: `SKU-${id}`,
  titleEn: `Part ${id}`,
  titleAr: `قطعة ${id}`,
  unitPrice: price,
  unitCost: Math.floor(price * 0.88),
  taxClass: "STANDARD",
  warrantyMonths: 12,
  quantity: 1,
  ...over,
});

const physical = (id: string, price: number, quantity: number): LineSource => ({
  productId: id,
  type: "PHYSICAL",
  sku: `SKU-${id}`,
  titleEn: id,
  titleAr: id,
  brandEn: null,
  brandAr: null,
  unitPrice: price,
  quantity,
  parts: [selfPart(part(id, price))],
});

const bundle = (id: string, price: number, quantity: number, parts: PartSource[]): LineSource => ({
  productId: id,
  type: "BUNDLE",
  sku: `SKU-${id}`,
  titleEn: id,
  titleAr: id,
  brandEn: null,
  brandAr: null,
  unitPrice: price,
  quantity,
  parts,
});

describe("order status machine", () => {
  it("follows pending, confirmed, packed, shipped, delivered", () => {
    expect(canTransition("PENDING", "CONFIRMED")).toBe(true);
    expect(canTransition("CONFIRMED", "PACKED")).toBe(true);
    expect(canTransition("PACKED", "SHIPPED")).toBe(true);
    expect(canTransition("SHIPPED", "DELIVERED")).toBe(true);
  });
  it("never skips a step or goes backwards", () => {
    expect(canTransition("PENDING", "PACKED")).toBe(false);
    expect(canTransition("PENDING", "DELIVERED")).toBe(false);
    expect(canTransition("DELIVERED", "SHIPPED")).toBe(false);
    expect(canTransition("CONFIRMED", "PENDING")).toBe(false);
  });
  it("lets an order be cancelled only until the parcel leaves", () => {
    for (const s of ["PENDING", "CONFIRMED", "PACKED"] as const)
      expect(isCancellableStatus(s)).toBe(true);
    for (const s of ["SHIPPED", "DELIVERED", "CANCELLED", "RETURNED"] as const)
      expect(isCancellableStatus(s)).toBe(false);
  });
  it("returns a shipped or delivered order, and nothing else", () => {
    expect(canTransition("SHIPPED", "RETURNED")).toBe(true);
    expect(canTransition("DELIVERED", "RETURNED")).toBe(true);
    expect(canTransition("PACKED", "RETURNED")).toBe(false);
  });
  it("has two final states and no way out of them", () => {
    expect(isFinalStatus("CANCELLED")).toBe(true);
    expect(isFinalStatus("RETURNED")).toBe(true);
    for (const s of ORDER_STATUSES.filter(isFinalStatus)) expect(nextStatuses(s)).toEqual([]);
    expect(ORDER_STATUSES.filter(isFinalStatus)).toHaveLength(2);
  });
  it("lets a shopper cancel only a PENDING order", () => {
    expect(ORDER_STATUSES.filter((s) => customerCanCancel(s))).toEqual(["PENDING"]);
  });
  it("lets a shopper cancel a PENDING order, paid or not", () => {
    expect(customerCanCancel("PENDING", "UNPAID")).toBe(true); // Cash on Delivery
    expect(customerCanCancel("PENDING", "AWAITING")).toBe(true); // card, nothing charged yet
    expect(customerCanCancel("PENDING", "PAID")).toBe(true); // becomes REFUND_DUE (M8b-2)
    expect(customerCanCancel("PENDING", "REFUND_DUE")).toBe(false);
    expect(customerCanCancel("PENDING", "ABANDONED")).toBe(false);
    expect(customerCanCancel("PENDING", "REFUNDED")).toBe(false);
    expect(customerCanCancel("CONFIRMED", "AWAITING")).toBe(false);
  });
  it("can reach every status from PENDING", () => {
    const seen = new Set<string>(["PENDING"]);
    const queue = ["PENDING"] as (typeof ORDER_STATUSES)[number][];
    while (queue.length) {
      for (const n of nextStatuses(queue.shift()!))
        if (!seen.has(n)) {
          seen.add(n);
          queue.push(n);
        }
    }
    expect([...seen].sort()).toEqual([...ORDER_STATUSES].sort());
  });
});

describe("buildLineSnapshots", () => {
  it("gives a physical line exactly one part, itself", () => {
    const [line] = buildLineSnapshots([physical("a", 1_000_00, 2)], new Map());
    expect(line?.lineSubtotal).toBe(2_000_00);
    expect(line?.parts).toHaveLength(1);
    expect(line?.parts[0]).toMatchObject({
      productId: "a",
      quantity: 2,
      allocatedSubtotal: 2_000_00,
    });
    expect(line?.warrantyMonths).toBe(12);
  });
  it("takes the promo share off the line and its part", () => {
    const [line] = buildLineSnapshots([physical("a", 1_000_00, 1)], new Map([["a", 150_00]]));
    expect(line).toMatchObject({ promoShare: 150_00, lineTotal: 850_00 });
    expect(line?.parts[0]).toMatchObject({ promoShare: 150_00, allocatedTotal: 850_00 });
  });
  it("includes 14% VAT in a standard price and none in a zero-rated one", () => {
    const std = buildLineSnapshots([physical("a", 11_400, 1)], new Map())[0];
    expect(std?.vatAmount).toBe(1_400);
    const zero = buildLineSnapshots(
      [{ ...physical("z", 11_400, 1), parts: [selfPart(part("z", 11_400, { taxClass: "ZERO" }))] }],
      new Map(),
    )[0];
    expect(zero?.vatAmount).toBe(0);
  });
  it("allocates a bundle's price, promo and units to its components, summing exactly", () => {
    const parts = [
      part("cpu", 9_000_00),
      part("gpu", 20_000_00),
      part("ram", 2_500_00, { quantity: 2 }),
    ];
    const [line] = buildLineSnapshots(
      [bundle("b", 28_333_33, 3, parts)],
      new Map([["b", 1_001_01]]),
    );
    expect(line?.parts.map((p) => p.quantity)).toEqual([3, 3, 6]);
    expect(line?.parts.reduce((n, p) => n + p.allocatedSubtotal, 0)).toBe(28_333_33 * 3);
    expect(line?.parts.reduce((n, p) => n + p.promoShare, 0)).toBe(1_001_01);
    expect(line?.parts.reduce((n, p) => n + p.vatAmount, 0)).toBe(line?.vatAmount);
    expect(line?.warrantyMonths).toBe(0);
    // The dearest part carries the biggest share.
    expect(line?.parts[1]?.allocatedSubtotal).toBeGreaterThan(
      line?.parts[0]?.allocatedSubtotal ?? 0,
    );
  });
  it("sums costs per part and leaves an unknown cost unknown", () => {
    const [line] = buildLineSnapshots(
      [
        bundle("b", 5_000, 2, [
          part("a", 3_000, { unitCost: 2_000, quantity: 2 }),
          part("b2", 2_000, { unitCost: null }),
        ]),
      ],
      new Map(),
    );
    expect(line?.parts[0]?.costTotal).toBe(2_000 * 4);
    expect(line?.parts[1]?.costTotal).toBeNull();
  });
  it("refuses a promo share larger than the line and a line without parts", () => {
    expect(() => buildLineSnapshots([physical("a", 100, 1)], new Map([["a", 101]]))).toThrow();
    expect(() =>
      buildLineSnapshots([{ ...physical("a", 100, 1), parts: [] }], new Map()),
    ).toThrow();
  });
  it("allocates a free bundle by units", () => {
    const [line] = buildLineSnapshots(
      [bundle("b", 0, 1, [part("a", 0), part("c", 0, { quantity: 3 })])],
      new Map(),
    );
    expect(line?.lineSubtotal).toBe(0);
    expect(line?.parts.every((p) => p.allocatedSubtotal === 0)).toBe(true);
  });

  it("reconciles to the piastre for 400 random orders (lines, promo, parts, VAT)", () => {
    let seed = 20261201;
    const rnd = (n: number) => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed % n;
    };
    const classes = ["STANDARD", "ZERO", "EXEMPT"] as const;
    for (let round = 0; round < 400; round += 1) {
      const lines: LineSource[] = [];
      for (let i = 0; i < 1 + rnd(5); i += 1) {
        const qty = 1 + rnd(4);
        if (rnd(3) === 0) {
          const parts = Array.from({ length: 2 + rnd(5) }, (_, k) =>
            part(`p${round}-${i}-${k}`, rnd(60_000_00), {
              quantity: 1 + rnd(3),
              taxClass: classes[rnd(3)]!,
              unitCost: rnd(2) ? null : rnd(50_000_00),
            }),
          );
          lines.push(bundle(`b${round}-${i}`, rnd(200_000_00), qty, parts));
        } else lines.push(physical(`a${round}-${i}`, rnd(80_000_00), qty));
      }
      const subtotals = lines.map((l) => l.unitPrice * l.quantity);
      const total = subtotals.reduce((a, b) => a + b, 0);
      const discount = total === 0 ? 0 : rnd(total + 1);
      const shares =
        discount === 0 || total === 0 ? subtotals.map(() => 0) : allocate(discount, subtotals);
      const built = buildLineSnapshots(
        lines,
        new Map(lines.map((l, i) => [l.productId, shares[i] ?? 0])),
      );
      const money = orderMoney(built, 7_000);
      expect(money.subtotal).toBe(total);
      expect(money.promoDiscount).toBe(discount);
      expect(money.total).toBe(total - discount + 7_000);
      for (const l of built) {
        expect(l.lineTotal).toBe(l.lineSubtotal - l.promoShare);
        expect(l.parts.reduce((n, p) => n + p.allocatedSubtotal, 0)).toBe(l.lineSubtotal);
        expect(l.parts.reduce((n, p) => n + p.promoShare, 0)).toBe(l.promoShare);
        expect(l.parts.reduce((n, p) => n + p.vatAmount, 0)).toBe(l.vatAmount);
        for (const p of l.parts) expect(p.allocatedTotal).toBe(p.allocatedSubtotal - p.promoShare);
      }
      expect(money.vatTotal).toBeLessThanOrEqual(money.subtotal - money.promoDiscount);
    }
  });
});

describe("restockEntries", () => {
  it("aggregates a product that appears twice, skips unlinked parts, and sorts by id", () => {
    expect(
      restockEntries([
        { productId: "b", quantity: 2 },
        { productId: "a", quantity: 1 },
        { productId: "b", quantity: 3 },
        { productId: null, quantity: 9 },
      ]),
    ).toEqual([
      { productId: "a", quantity: 1 },
      { productId: "b", quantity: 5 },
    ]);
  });
});

describe("currentLegalVersion", () => {
  it("is backed by the registration constants until the legal-documents model exists", () => {
    expect(currentLegalVersion("terms")).toBe(CONSENT_VERSIONS.terms);
    expect(currentLegalVersion("privacy")).toBe(CONSENT_VERSIONS.privacy);
  });
});
