import { describe, expect, it } from "vitest";
import {
  PAYMENT_GRACE_SECONDS,
  PAYMENT_WINDOW_SECONDS,
  canAttemptTransition,
  decideCallback,
  isDoubleCharge,
  orderAwaitsPayment,
  sessionSeconds,
  sweepCutoff,
  type DecisionInput,
  type GatewayEvent,
} from "./payment";

const event = (over: Partial<GatewayEvent> = {}): GatewayEvent => ({
  provider: "paymob",
  eventId: "tx1:SUCCEEDED",
  kind: "SUCCEEDED",
  providerRef: "900",
  merchantReference: "pay-1",
  transactionId: "tx1",
  amount: 125_000,
  currency: "EGP",
  ...over,
});

const input = (over: Partial<DecisionInput> = {}): DecisionInput => ({
  event: event(),
  payment: { status: "CREATED", amount: 125_000, currency: "EGP" },
  order: { status: "PENDING", paymentStatus: "AWAITING", paymentMethod: "CARD" },
  reservationAlive: true,
  ...over,
});

describe("attempt state machine", () => {
  it("lets a declined attempt still succeed (retry inside one gateway session)", () => {
    expect(canAttemptTransition("CREATED", "FAILED")).toBe(true);
    expect(canAttemptTransition("FAILED", "SUCCEEDED")).toBe(true);
  });
  it("never leaves SUCCEEDED", () => {
    for (const to of ["CREATED", "FAILED", "EXPIRED"] as const)
      expect(canAttemptTransition("SUCCEEDED", to)).toBe(false);
  });
  it("never goes back to CREATED", () => {
    for (const from of ["FAILED", "EXPIRED", "SUCCEEDED"] as const)
      expect(canAttemptTransition(from, "CREATED")).toBe(false);
  });
});

describe("decideCallback", () => {
  it("pays the waiting order and converts the live reservation", () => {
    expect(decideCallback(input())).toEqual({
      action: "pay_order",
      stock: "convert_reservation",
      outcome: "applied",
    });
  });
  it("pays a late success by re-acquiring stock when the hold had lapsed", () => {
    expect(decideCallback(input({ reservationAlive: false }))).toEqual({
      action: "pay_order",
      stock: "reacquire",
      outcome: "applied_late",
    });
  });
  it("refuses a wrong amount or currency before anything else", () => {
    expect(decideCallback(input({ event: event({ amount: 100 }) }))).toEqual({
      action: "reject",
      outcome: "amount_mismatch",
    });
    expect(decideCallback(input({ event: event({ currency: "USD" }) }))).toEqual({
      action: "reject",
      outcome: "amount_mismatch",
    });
  });
  it("records a repeated success without acting", () => {
    expect(
      decideCallback(input({ payment: { status: "SUCCEEDED", amount: 125_000, currency: "EGP" } })),
    ).toEqual({
      action: "record",
      outcome: "duplicate_success",
    });
  });
  it("flags a second successful attempt on an order that is already paid", () => {
    expect(
      decideCallback(
        input({ order: { status: "PENDING", paymentStatus: "PAID", paymentMethod: "CARD" } }),
      ),
    ).toEqual({ action: "mark_attempt_paid_only", outcome: "double_payment" });
  });
  it("owes the money back when the order was closed first", () => {
    for (const paymentStatus of ["ABANDONED", "REFUND_DUE"] as const)
      expect(
        decideCallback(
          input({ order: { status: "CANCELLED", paymentStatus, paymentMethod: "CARD" } }),
        ),
      ).toEqual({ action: "refund_due", outcome: "paid_after_close" });
    // a card order that is somehow past PENDING but unpaid is also not payable
    expect(
      decideCallback(
        input({ order: { status: "CONFIRMED", paymentStatus: "AWAITING", paymentMethod: "CARD" } }),
      ),
    ).toEqual({ action: "refund_due", outcome: "paid_after_close" });
  });
  it("rejects a payment for a Cash on Delivery order", () => {
    expect(
      decideCallback(
        input({ order: { status: "PENDING", paymentStatus: "UNPAID", paymentMethod: "COD" } }),
      ),
    ).toEqual({ action: "reject", outcome: "unexpected_order" });
  });
  it("marks only a CREATED attempt as failed and leaves the order waiting", () => {
    const failed = event({ kind: "FAILED", eventId: "tx1:FAILED" });
    expect(decideCallback(input({ event: failed }))).toEqual({
      action: "mark_failed",
      outcome: "failed_recorded",
    });
    expect(
      decideCallback(
        input({ event: failed, payment: { status: "FAILED", amount: 125_000, currency: "EGP" } }),
      ),
    ).toEqual({
      action: "record",
      outcome: "failed_ignored",
    });
    // a late FAILED can never undo a payment
    expect(
      decideCallback(
        input({
          event: failed,
          payment: { status: "SUCCEEDED", amount: 125_000, currency: "EGP" },
        }),
      ),
    ).toEqual({
      action: "record",
      outcome: "failed_ignored",
    });
  });
  it("only records pending, refunded and voided notifications", () => {
    for (const kind of ["PENDING", "REFUNDED", "VOIDED"] as const)
      expect(decideCallback(input({ event: event({ kind, eventId: `tx1:${kind}` }) })).action).toBe(
        "record",
      );
  });
  it("lets the refund rules look at money sent back for a payment we received, in its currency", () => {
    const paid = { status: "SUCCEEDED", amount: 125_000, currency: "EGP" } as const;
    for (const kind of ["REFUNDED", "VOIDED"] as const) {
      expect(decideCallback(input({ event: event({ kind }), payment: paid }))).toEqual({
        action: "refund",
      });
      expect(
        decideCallback(input({ event: event({ kind, currency: "USD" }), payment: paid })),
      ).toEqual({ action: "record", outcome: "refund_needs_staff" });
    }
  });
  it("never pays on a non-success event, whatever the order looks like", () => {
    for (const kind of ["PENDING", "FAILED", "REFUNDED", "VOIDED"] as const)
      expect(decideCallback(input({ event: event({ kind }) })).action).not.toBe("pay_order");
  });
});

describe("helpers", () => {
  it("knows which orders still await payment", () => {
    expect(
      orderAwaitsPayment({ status: "PENDING", paymentStatus: "AWAITING", paymentMethod: "CARD" }),
    ).toBe(true);
    expect(
      orderAwaitsPayment({ status: "PENDING", paymentStatus: "PAID", paymentMethod: "CARD" }),
    ).toBe(false);
    expect(
      orderAwaitsPayment({ status: "CANCELLED", paymentStatus: "AWAITING", paymentMethod: "CARD" }),
    ).toBe(false);
    expect(
      orderAwaitsPayment({ status: "PENDING", paymentStatus: "UNPAID", paymentMethod: "COD" }),
    ).toBe(false);
  });
  it("computes the sweep cutoff as window plus grace", () => {
    const now = new Date("2026-12-05T12:00:00Z");
    expect(now.getTime() - sweepCutoff(now).getTime()).toBe(
      (PAYMENT_WINDOW_SECONDS + PAYMENT_GRACE_SECONDS) * 1000,
    );
  });
  it("never opens a gateway session past the stock hold", () => {
    const placed = new Date("2026-12-05T12:00:00Z");
    expect(sessionSeconds(placed, placed)).toBe(PAYMENT_WINDOW_SECONDS);
    expect(sessionSeconds(placed, new Date(placed.getTime() + 600_000))).toBe(
      PAYMENT_WINDOW_SECONDS - 600,
    );
    expect(sessionSeconds(placed, new Date(placed.getTime() + 3_600_000))).toBe(0);
  });
  it("calls a second success on one order a double charge", () => {
    expect(isDoubleCharge(1)).toBe(false);
    expect(isDoubleCharge(2)).toBe(true);
  });
});
