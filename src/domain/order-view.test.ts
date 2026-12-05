import { describe, expect, it } from "vitest";
import {
  FULFILMENT_PATH,
  ORDERS_PAGE_SIZE,
  buildTimeline,
  cancelOutcome,
  pageCount,
  parsePageParam,
} from "./order-view";
import { ORDER_STATUSES, type OrderStatus } from "./order";

const t = (n: number) => new Date(Date.UTC(2026, 11, 1, 10, n));
const placed = t(0);
const ev = (toStatus: OrderStatus, n: number) => ({ toStatus, createdAt: t(n) });

describe("buildTimeline", () => {
  it("a new order: received is current, everything after it is upcoming with no time", () => {
    const steps = buildTimeline("PENDING", [ev("PENDING", 0)], placed);
    expect(steps.map((s) => [s.status, s.state])).toEqual([
      ["PENDING", "current"],
      ["CONFIRMED", "upcoming"],
      ["PACKED", "upcoming"],
      ["SHIPPED", "upcoming"],
      ["DELIVERED", "upcoming"],
    ]);
    expect(steps[0]?.at).toEqual(t(0));
    expect(steps.slice(1).every((s) => s.at === null)).toBe(true);
  });

  it("an order on its way: earlier steps are done with their time, the present one is current", () => {
    const steps = buildTimeline(
      "SHIPPED",
      [ev("PENDING", 0), ev("CONFIRMED", 5), ev("PACKED", 9), ev("SHIPPED", 20)],
      placed,
    );
    expect(steps.map((s) => s.state)).toEqual(["done", "done", "done", "current", "upcoming"]);
    expect(steps[2]?.at).toEqual(t(9));
    expect(steps[3]?.at).toEqual(t(20));
  });

  it("a delivered order has every step done and none current", () => {
    const steps = buildTimeline(
      "DELIVERED",
      [ev("PENDING", 0), ev("CONFIRMED", 1), ev("PACKED", 2), ev("SHIPPED", 3), ev("DELIVERED", 4)],
      placed,
    );
    expect(steps.every((s) => s.state === "done")).toBe(true);
    expect(steps).toHaveLength(FULFILMENT_PATH.length);
  });

  it("a cancelled order shows only what it reached, then the cancellation, and promises nothing more", () => {
    const steps = buildTimeline("CANCELLED", [ev("PENDING", 0), ev("CANCELLED", 3)], placed);
    expect(steps.map((s) => [s.status, s.state])).toEqual([
      ["PENDING", "done"],
      ["CANCELLED", "stopped"],
    ]);
    expect(steps[1]?.at).toEqual(t(3));
    const later = buildTimeline(
      "CANCELLED",
      [ev("PENDING", 0), ev("CONFIRMED", 1), ev("PACKED", 2), ev("CANCELLED", 4)],
      placed,
    );
    expect(later.map((s) => s.status)).toEqual(["PENDING", "CONFIRMED", "PACKED", "CANCELLED"]);
  });

  it("a returned order keeps the steps it went through (a parcel refused at the door never shows Delivered)", () => {
    const refused = buildTimeline(
      "RETURNED",
      [ev("PENDING", 0), ev("CONFIRMED", 1), ev("PACKED", 2), ev("SHIPPED", 3), ev("RETURNED", 9)],
      placed,
    );
    expect(refused.map((s) => s.status)).toEqual([
      "PENDING",
      "CONFIRMED",
      "PACKED",
      "SHIPPED",
      "RETURNED",
    ]);
    expect(refused.at(-1)?.state).toBe("stopped");
  });

  it("falls back to the placement time when the history has no first row, and uses the latest event per status", () => {
    const steps = buildTimeline("CONFIRMED", [ev("CONFIRMED", 4), ev("CONFIRMED", 7)], placed);
    expect(steps[0]).toMatchObject({ status: "PENDING", state: "done", at: placed });
    expect(steps[1]).toMatchObject({ status: "CONFIRMED", state: "current", at: t(7) });
  });

  it("every status produces exactly one current-or-stopped-or-all-done answer and never throws", () => {
    for (const status of ORDER_STATUSES) {
      const steps = buildTimeline(status, [], placed);
      expect(steps.length).toBeGreaterThan(0);
      expect(
        steps.filter((s) => s.state === "current" || s.state === "stopped").length,
      ).toBeLessThanOrEqual(1);
    }
  });
});

describe("page numbers", () => {
  it("reads ?page= as typed and never fails", () => {
    expect(parsePageParam(undefined)).toBe(1);
    expect(parsePageParam("3")).toBe(3);
    expect(parsePageParam(["4", "9"])).toBe(4);
    for (const bad of ["0", "-1", "abc", "2.5", "1e3", " 2", "", "1234567"])
      expect(parsePageParam(bad)).toBe(1);
  });
  it("counts pages, with one page for no orders", () => {
    expect(pageCount(0)).toBe(1);
    expect(pageCount(ORDERS_PAGE_SIZE)).toBe(1);
    expect(pageCount(ORDERS_PAGE_SIZE + 1)).toBe(2);
    expect(pageCount(95, 10)).toBe(10);
  });
});

describe("cancelOutcome", () => {
  it("a cancel and a repeat of it are both calm successes that re-read the page", () => {
    expect(cancelOutcome({ data: { status: "cancelled" } })).toEqual({
      messageKey: "cancelled",
      ok: true,
      refresh: true,
    });
    expect(cancelOutcome({ data: { status: "already_cancelled" } })).toMatchObject({
      messageKey: "alreadyCancelled",
      ok: true,
      refresh: true,
    });
  });
  it("a race (the order moved on) is one calm message and a re-read, not an error", () => {
    expect(cancelOutcome({ error: { code: "CONFLICT", issue: "not_cancellable" } })).toEqual({
      messageKey: "notCancellable",
      ok: false,
      refresh: true,
    });
  });
  it("maps the rest without re-reading", () => {
    expect(cancelOutcome({ error: { code: "UNAUTHENTICATED" } }).messageKey).toBe("signedOut");
    expect(cancelOutcome({ error: { code: "RATE_LIMITED" } }).messageKey).toBe("rateLimited");
    expect(cancelOutcome({ error: { code: "UNAVAILABLE" } }).messageKey).toBe("unavailable");
    expect(cancelOutcome({ error: { code: "INTERNAL" } })).toEqual({
      messageKey: "generic",
      ok: false,
      refresh: false,
    });
    expect(cancelOutcome({})).toMatchObject({ messageKey: "generic", ok: false });
  });
});
