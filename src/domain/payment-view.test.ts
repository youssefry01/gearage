import { describe, expect, it } from "vitest";
import { PAYMENT_WINDOW_SECONDS } from "./payment";
import {
  PAYMENT_WINDOW_MINUTES,
  canPayNow,
  displayStatus,
  isSafeGatewayUrl,
  payOutcome,
  returnState,
} from "./payment-view";

const placedAt = new Date("2026-12-08T10:00:00Z");
const at = (secondsAfter: number) => new Date(placedAt.getTime() + secondsAfter * 1000);
const card = (over: Partial<Parameters<typeof returnState>[0]> = {}) => ({
  status: "PENDING",
  paymentMethod: "CARD" as const,
  paymentStatus: "AWAITING" as const,
  placedAt,
  ...over,
});

describe("displayStatus", () => {
  it("calls an unpaid card order waiting for payment, never 'Received'", () => {
    expect(displayStatus(card())).toBe("AWAITING_PAYMENT");
  });
  it("keeps the real status for everything else", () => {
    expect(displayStatus(card({ paymentStatus: "PAID" }))).toBe("PENDING");
    expect(displayStatus(card({ status: "CANCELLED", paymentStatus: "ABANDONED" }))).toBe(
      "CANCELLED",
    );
    expect(
      displayStatus({ status: "PENDING", paymentMethod: "COD", paymentStatus: "UNPAID" }),
    ).toBe("PENDING");
  });
});

describe("returnState", () => {
  it("is not_card for Cash on Delivery", () => {
    expect(returnState(card({ paymentMethod: "COD", paymentStatus: "UNPAID" }), at(5))).toBe(
      "not_card",
    );
  });
  it("is paid only for PAID", () => {
    expect(returnState(card({ paymentStatus: "PAID" }), at(5))).toBe("paid");
  });
  it("is waiting while a payment page can still open", () => {
    expect(returnState(card(), at(60))).toBe("waiting");
    expect(returnState(card(), at(PAYMENT_WINDOW_SECONDS - 120))).toBe("waiting");
  });
  it("is window_closed when under two minutes remain or the window is over, but the order is still open", () => {
    expect(returnState(card(), at(PAYMENT_WINDOW_SECONDS - 119))).toBe("window_closed");
    expect(returnState(card(), at(PAYMENT_WINDOW_SECONDS + 300))).toBe("window_closed");
  });
  it("is closed for a cancelled or abandoned card order", () => {
    expect(returnState(card({ status: "CANCELLED", paymentStatus: "ABANDONED" }), at(5))).toBe(
      "closed",
    );
  });
  it("is refund_due when money arrived after the order closed", () => {
    expect(returnState(card({ status: "CANCELLED", paymentStatus: "REFUND_DUE" }), at(5))).toBe(
      "refund_due",
    );
  });
});

describe("canPayNow", () => {
  it("is true only in the waiting state", () => {
    expect(canPayNow(card(), at(30))).toBe(true);
    expect(canPayNow(card(), at(PAYMENT_WINDOW_SECONDS - 10))).toBe(false);
    expect(canPayNow(card({ paymentStatus: "PAID" }), at(30))).toBe(false);
    expect(canPayNow(card({ paymentMethod: "COD", paymentStatus: "UNPAID" }), at(30))).toBe(false);
  });
});

describe("isSafeGatewayUrl", () => {
  const origin = "http://localhost:3000";
  it("accepts https links and this site's own pages", () => {
    expect(isSafeGatewayUrl("https://accept.paymob.com/unifiedcheckout/?x=1", origin)).toBe(true);
    expect(isSafeGatewayUrl("http://localhost:3000/en/checkout/mock-gateway/abc", origin)).toBe(
      true,
    );
    expect(isSafeGatewayUrl("/en/checkout/mock-gateway/abc", origin)).toBe(true);
  });
  it("refuses script and data links, other plain-http hosts, and junk", () => {
    expect(isSafeGatewayUrl("javascript:alert(1)", origin)).toBe(false);
    expect(isSafeGatewayUrl("data:text/html,x", origin)).toBe(false);
    expect(isSafeGatewayUrl("http://evil.example/pay", origin)).toBe(false);
    expect(isSafeGatewayUrl("http://", origin)).toBe(false);
  });
});

describe("payOutcome", () => {
  it("maps the service's refusals to message keys", () => {
    expect(payOutcome({ issue: "payment_window_closed" })).toBe("closed");
    expect(payOutcome({ issue: "not_payable" })).toBe("notPayable");
    expect(payOutcome({ code: "UNAUTHENTICATED" })).toBe("signedOut");
    expect(payOutcome({ code: "RATE_LIMITED" })).toBe("rateLimited");
    expect(payOutcome({ code: "UNAVAILABLE" })).toBe("unavailable");
    expect(payOutcome(undefined)).toBe("generic");
  });
});

it("the window shown at checkout is the window the server holds", () => {
  expect(PAYMENT_WINDOW_MINUTES * 60).toBe(PAYMENT_WINDOW_SECONDS);
});
