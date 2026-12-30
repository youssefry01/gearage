import { describe, expect, it } from "vitest";
import { deleteAccountSchema, deletionBlockers, type DeletionFacts } from "./account-data";

const order = (over: Partial<DeletionFacts["orders"][number]> = {}) => ({
  status: "DELIVERED",
  paymentStatus: "PAID",
  paymentMethod: "COD" as const,
  succeededPayments: 0,
  total: 1000,
  wasDelivered: true,
  receivedReturns: [] as number[],
  refunds: [] as number[],
  openReturns: 0,
  ...over,
});
const blockers = (orders: DeletionFacts["orders"], liveEmailRevert = false) =>
  deletionBlockers({ orders, liveEmailRevert });

describe("deletionBlockers", () => {
  it("lets an account with no orders, or only finished ones, be deleted", () => {
    expect(blockers([])).toEqual([]);
    expect(
      blockers([
        order(),
        order({ status: "CANCELLED", paymentStatus: "UNPAID", wasDelivered: false }),
      ]),
    ).toEqual([]);
  });

  it.each(["PENDING", "CONFIRMED", "PACKED", "SHIPPED"])("blocks on a %s order", (status) => {
    expect(blockers([order({ status })])).toEqual(["open_order"]);
  });

  it("blocks while money is owed: refund due, charged twice, or a returned card order", () => {
    for (const o of [
      order({ status: "CANCELLED", paymentStatus: "REFUND_DUE", paymentMethod: "CARD" }),
      order({ paymentMethod: "CARD", succeededPayments: 2 }),
      order({ status: "RETURNED", paymentMethod: "CARD" }),
    ]) {
      expect(blockers([o])).toEqual(["refund_owed"]);
    }
  });

  it("blocks on an open return, and on a received one until its refund is recorded", () => {
    expect(blockers([order({ openReturns: 1 })])).toEqual(["open_return"]);
    expect(blockers([order({ openReports: 1 })])).toEqual(["open_report"]);
    expect(blockers([order({ receivedReturns: [400] })])).toEqual(["refund_owed"]);
    expect(blockers([order({ receivedReturns: [400], refunds: [400] })])).toEqual([]);
  });

  it("is cleared by a recorded refund, for a double charge too", () => {
    const twice = { paymentMethod: "CARD" as const, succeededPayments: 2, refunds: [1000] };
    expect(blockers([order(twice)])).toEqual([]);
  });

  it("blocks while an email change can be undone, and reports each reason once in a fixed order", () => {
    expect(blockers([], true)).toEqual(["recent_email_change"]);
    expect(
      blockers(
        [order({ status: "PENDING" }), order({ status: "SHIPPED", paymentStatus: "REFUND_DUE" })],
        true,
      ),
    ).toEqual(["open_order", "refund_owed", "recent_email_change"]);
  });

  it("requires the confirmation box", () => {
    expect(deleteAccountSchema.safeParse({ password: "x", confirm: false }).success).toBe(false);
    expect(deleteAccountSchema.safeParse({ password: "x", confirm: true }).success).toBe(true);
  });
});
