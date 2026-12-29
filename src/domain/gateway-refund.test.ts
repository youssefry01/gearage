import { describe, expect, it } from "vitest";
import { planGatewayRefund, unrecordedGatewayRefund } from "./gateway-refund";

const base = {
  reference: "Paymob 77",
  refundedTotal: 1000,
  paid: 1000,
  owed: 1000,
  refunds: [],
  returns: [],
};
const plan = (over: Partial<Parameters<typeof planGatewayRefund>[0]> = {}) =>
  planGatewayRefund({ ...base, ...over });
const card = (amount: number, reference: string) => ({
  amount,
  reference,
  method: "CARD_REVERSAL",
});

describe("a refund the gateway reports", () => {
  it("is recorded when that money is owed", () => {
    expect(plan()).toEqual({
      action: "record",
      amount: 1000,
      reference: "Paymob 77",
      returnId: null,
    });
  });
  it("records only what is new when the running total grows", () => {
    const first = [card(300, "Paymob 77")];
    expect(plan({ refundedTotal: 300, owed: 700, refunds: first }).action).toBe("nothing");
    expect(plan({ refundedTotal: 1000, owed: 700, refunds: first })).toMatchObject({
      amount: 700,
      reference: "Paymob 77 (2)",
    });
  });
  it("never counts money twice that staff typed in themselves", () => {
    const typed = [card(500, "TRX-1")];
    expect(plan({ owed: 0, refunds: [card(1000, "TRX-1")] }).action).toBe("nothing");
    expect(plan({ refundedTotal: 500, owed: 500, refunds: typed }).action).toBe("ask_staff");
  });
  it("asks staff when nothing or less is owed, or the total is unknown or impossible", () => {
    for (const over of [
      { owed: 0 },
      { owed: 999 },
      { refundedTotal: null },
      { refundedTotal: 1001, owed: 5000 },
    ])
      expect(plan(over)).toEqual({ action: "ask_staff" });
  });
  it("belongs to a return only when exactly one return waits for that amount", () => {
    const two = [
      { id: "a", remaining: 300 },
      { id: "b", remaining: 200 },
    ];
    expect(plan({ refundedTotal: 200, owed: 500, returns: two })).toMatchObject({ returnId: "b" });
    expect(plan({ refundedTotal: 250, owed: 500, returns: two }).action).toBe("ask_staff");
    expect(plan({ refundedTotal: 500, owed: 500, returns: two }).action).toBe("ask_staff");
    const same = two.map((r) => ({ ...r, remaining: 200 }));
    expect(plan({ refundedTotal: 200, owed: 400, returns: same }).action).toBe("ask_staff");
  });
  it("keeps the refund of a double charge apart from the other payment's", () => {
    expect(plan({ owed: 1000, refunds: [card(1000, "Paymob 11")] })).toMatchObject({
      action: "record",
      amount: 1000,
      reference: "Paymob 77",
    });
  });
});

describe("what staff are told", () => {
  const reports = [{ reference: "Paymob 77", refundedTotal: 1000 }];
  it("names money that went back and is not recorded", () => {
    expect(unrecordedGatewayRefund(reports, [])).toEqual({ amount: 1000, reference: "Paymob 77" });
    expect(unrecordedGatewayRefund(reports, [card(400, "Paymob 77")])?.amount).toBe(600);
    expect(unrecordedGatewayRefund(reports, [{ ...card(1000, "x"), method: "CASH" }])?.amount).toBe(
      1000,
    );
  });
  it("says nothing when the records agree", () => {
    expect(unrecordedGatewayRefund(reports, [card(1000, "TRX-1")])).toBeNull();
    expect(unrecordedGatewayRefund([], [])).toBeNull();
  });
});
