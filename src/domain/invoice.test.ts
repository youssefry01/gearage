import { describe, expect, it } from "vitest";
import { creditAmounts, documentNumber } from "./invoice";

const part = { componentId: "a", paidTotal: 1000, vat: 123 };
const note = (quantity: number, amount: number, shippingRefund = 0) => ({
  items: [{ componentId: "a", quantity, amount }],
  shippingRefund,
});

describe("documentNumber", () => {
  it("pads without any store name", () => {
    expect(documentNumber("INV", 7)).toBe("INV-000007");
    expect(documentNumber("CN", 1234567)).toBe("CN-1234567");
  });
});

describe("creditAmounts", () => {
  it("splits VAT so the parts add up to exactly what was invoiced", () => {
    const notes = creditAmounts([part], [note(1, 333), note(1, 333), note(1, 334)]);
    expect(notes.map((n) => n.vat)).toEqual([40, 41, 42]);
    expect(notes.reduce((n, c) => n + c.vat, 0)).toBe(123);
    expect(notes.reduce((n, c) => n + c.total, 0)).toBe(1000);
  });

  it("never changes an earlier note when a later one is added", () => {
    const one = creditAmounts([part], [note(1, 333)]);
    const two = creditAmounts([part], [note(1, 333), note(2, 667)]);
    expect(two[0]).toEqual(one[0]);
  });

  it("adds the delivery fee to the total but gives it no VAT figure", () => {
    const [only] = creditAmounts([part], [note(3, 1000, 60)]);
    expect(only).toMatchObject({ shipping: 60, total: 1060, vat: 123 });
  });

  it("handles a free part and refuses one that was never invoiced", () => {
    const free = { componentId: "a", paidTotal: 0, vat: 0 };
    expect(creditAmounts([free], [note(1, 0)])[0]).toMatchObject({ total: 0, vat: 0 });
    expect(() => creditAmounts([], [note(1, 1)])).toThrow(/not on the invoice/);
  });
});
