import { describe, expect, it } from "vitest";
import {
  openReasons,
  partRefund,
  planReturn,
  remainingBundles,
  restocksByDefault,
  withinWindow,
  type ReturnableLine,
  type ReturnablePart,
} from "./returns";

const part = (id: string, over: Partial<ReturnablePart> = {}): ReturnablePart => ({
  componentId: id,
  quantity: 1,
  paidTotal: 1000,
  takenQuantity: 0,
  takenAmount: 0,
  ...over,
});
const single: ReturnableLine = {
  itemId: "i1",
  isBundle: false,
  quantity: 3,
  parts: [part("a", { quantity: 3, paidTotal: 100 })],
};
const bundle: ReturnableLine = {
  itemId: "i2",
  isBundle: true,
  quantity: 2,
  parts: [part("gpu", { quantity: 2, paidTotal: 800 }), part("ram", { quantity: 4 })],
};
const lines = [single, bundle];
const delivered = new Date("2026-12-01T10:00:00Z");
const after = (days: number) => new Date(delivered.getTime() + days * 86_400_000);

describe("return windows", () => {
  it("gives 14 days for a change of mind and 30 for a fault, inclusive", () => {
    expect(withinWindow(delivered, "CHANGE_OF_MIND", after(14))).toBe(true);
    expect(withinWindow(delivered, "CHANGE_OF_MIND", after(14.001))).toBe(false);
    expect(withinWindow(delivered, "DEFECTIVE", after(30))).toBe(true);
    expect(openReasons(delivered, after(20))).toEqual(["DEFECTIVE", "DAMAGED", "WRONG_ITEM"]);
    expect(openReasons(delivered, after(31))).toEqual([]);
  });

  it("restocks only what nobody says is faulty", () => {
    expect(restocksByDefault("CHANGE_OF_MIND")).toBe(true);
    expect(restocksByDefault("DEFECTIVE")).toBe(false);
  });
});

describe("part refunds", () => {
  it("adds up to exactly what was paid, in any order of requests", () => {
    let p = part("a", { quantity: 3, paidTotal: 100 });
    let total = 0;
    for (let i = 0; i < 3; i++) {
      const amount = partRefund(p, 1);
      total += amount;
      p = { ...p, takenQuantity: p.takenQuantity + 1, takenAmount: p.takenAmount + amount };
    }
    expect(total).toBe(100);
  });

  it("never exceeds the paid total after an earlier request was cancelled", () => {
    const p = part("a", { quantity: 3, paidTotal: 100, takenQuantity: 1, takenAmount: 34 });
    expect(partRefund(p, 2)).toBe(66);
  });
});

describe("planReturn", () => {
  const plan = (
    reason: Parameters<typeof planReturn>[0]["reason"],
    selection: Parameters<typeof planReturn>[0]["selection"],
  ) => planReturn({ reason, lines, selection, shippingFee: 50 });

  it("refuses an empty selection, too many units, and a foreign part", () => {
    expect(plan("DEFECTIVE", [])).toEqual({ ok: false, issue: "nothing_selected" });
    expect(plan("DEFECTIVE", [{ componentId: "a", quantity: 4 }])).toMatchObject({ ok: false });
    expect(plan("DEFECTIVE", [{ componentId: "zz", quantity: 1 }])).toMatchObject({ ok: false });
    expect(plan("DEFECTIVE", [{ componentId: "a", quantity: -1 }])).toMatchObject({ ok: false });
  });

  it("lets one faulty bundle part come back alone", () => {
    expect(plan("DEFECTIVE", [{ componentId: "gpu", quantity: 1 }])).toEqual({
      ok: true,
      items: [{ componentId: "gpu", quantity: 1, amount: 400 }],
      itemsRefund: 400,
      shippingRefund: 0,
    });
  });

  it("asks for the whole bundle on a change of mind", () => {
    const only = [{ componentId: "gpu", quantity: 1 }];
    expect(plan("CHANGE_OF_MIND", only)).toEqual({ ok: false, issue: "whole_bundle_required" });
    expect(plan("CHANGE_OF_MIND", [...only, { componentId: "ram", quantity: 1 }])).toMatchObject({
      ok: false,
    });
    expect(plan("CHANGE_OF_MIND", [...only, { componentId: "ram", quantity: 2 }])).toMatchObject({
      ok: true,
      itemsRefund: 900,
    });
  });

  it("refunds delivery only when one request returns the whole order", () => {
    const all = [
      { componentId: "a", quantity: 3 },
      { componentId: "gpu", quantity: 2 },
      { componentId: "ram", quantity: 4 },
    ];
    expect(plan("CHANGE_OF_MIND", all)).toMatchObject({ ok: true, shippingRefund: 50 });
    expect(plan("CHANGE_OF_MIND", all.slice(0, 1))).toMatchObject({ ok: true, shippingRefund: 0 });
  });

  it("counts whole bundles left from the scarcest part", () => {
    const taken: ReturnableLine = {
      ...bundle,
      parts: [part("gpu", { quantity: 2, takenQuantity: 1 }), part("ram", { quantity: 4 })],
    };
    expect(remainingBundles(taken)).toBe(1);
  });
});
