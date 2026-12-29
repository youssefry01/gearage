import { describe, expect, it } from "vitest";
import { isFullyRefunded, looksLikeAccountNumber, refundBalance, type RefundFacts } from "./refund";

const base: RefundFacts = {
  status: "DELIVERED",
  paymentStatus: "PAID",
  paymentMethod: "CARD",
  total: 1000,
  succeededPayments: 1,
  wasDelivered: true,
  receivedReturns: [],
  refunds: [],
};
const owed = (over: Partial<RefundFacts>) => refundBalance({ ...base, ...over }).owed;

describe("refundBalance", () => {
  it("owes nothing on a delivered order without returns", () => {
    expect(owed({})).toBe(0);
  });

  it("owes a double charge until it is recorded", () => {
    expect(owed({ succeededPayments: 2 })).toBe(1000);
    expect(owed({ succeededPayments: 2, refunds: [1000] })).toBe(0);
  });

  it("owes what received returns promised", () => {
    expect(owed({ receivedReturns: [300, 200], refunds: [300] })).toBe(200);
    expect(owed({ paymentMethod: "COD", succeededPayments: 0, receivedReturns: [300] })).toBe(300);
  });

  it("owes everything collected on a cancelled or late-paid order", () => {
    const cancelled = { status: "CANCELLED", paymentStatus: "REFUND_DUE", wasDelivered: false };
    expect(owed(cancelled)).toBe(1000);
    expect(owed({ ...cancelled, succeededPayments: 2 })).toBe(2000);
    expect(owed({ ...cancelled, succeededPayments: 0 })).toBe(1000);
  });

  it("owes nothing on a cash parcel refused at the door, and everything on a card one", () => {
    const refused = { status: "RETURNED", wasDelivered: false };
    expect(owed({ ...refused, paymentMethod: "COD", succeededPayments: 0 })).toBe(0);
    expect(owed(refused)).toBe(1000);
  });

  it("never asks to send back more than was collected", () => {
    expect(owed({ receivedReturns: [5000] })).toBe(1000);
  });

  it("marks only a closed, fully paid-back order as refunded", () => {
    expect(isFullyRefunded({ ...base, receivedReturns: [1000], refunds: [1000] })).toBe(false);
    expect(
      isFullyRefunded({ ...base, status: "RETURNED", receivedReturns: [1000], refunds: [1000] }),
    ).toBe(true);
  });
});

describe("looksLikeAccountNumber", () => {
  it("finds card, account and phone numbers, however they are spaced", () => {
    for (const v of ["4111 1111 1111 1111", "0100-1234-567", "IBAN 12345678901"])
      expect(looksLikeAccountNumber(v)).toBe(true);
    for (const v of ["TRX-991", "Paymob 604596313", "2026-12-29"])
      expect(looksLikeAccountNumber(v)).toBe(false);
  });
});
