import { describe, expect, it } from "vitest";
import {
  cairoToUtc,
  contactSchema,
  isOpenAt,
  promoSchema,
  utcToCairo,
  type OpeningHours,
} from "./store-content";

describe("times staff type", () => {
  it("are Cairo times, in winter and in summer", () => {
    expect(cairoToUtc("2026-12-28T14:30")?.toISOString()).toBe("2026-12-28T12:30:00.000Z");
    expect(cairoToUtc("2026-07-01T14:30")?.toISOString()).toBe("2026-07-01T11:30:00.000Z");
    for (const t of ["2026-12-28T14:30", "2026-07-01T00:05"])
      expect(utcToCairo(cairoToUtc(t)!)).toBe(t);
    expect(cairoToUtc("tomorrow")).toBeNull();
  });
});
describe("opening hours", () => {
  const day = { open: "10:00", close: "22:00" };
  const hours: OpeningHours = [day, day, day, day, day, { open: "18:00", close: "02:00" }, null];
  it("knows open, closed and past midnight", () => {
    expect(isOpenAt(hours, new Date("2026-12-28T08:30:00Z"))).toBe(true); // Monday 10:30
    expect(isOpenAt(hours, new Date("2026-12-28T20:00:00Z"))).toBe(false); // Monday 22:00
    expect(isOpenAt(hours, new Date("2026-12-31T23:30:00Z"))).toBe(true); // Friday 01:30, Thursday's evening
    expect(isOpenAt(hours, new Date("2027-01-01T10:00:00Z"))).toBe(false); // Friday noon, closed
  });
});
describe("promo form", () => {
  const base = {
    id: null,
    code: " save 10 ",
    description: "x",
    kind: "PERCENT",
    percent: "10",
    amount: "",
    minOrder: "",
    maxDiscount: "",
    startsAt: "2026-12-01T00:00",
    expiresAt: "",
    usageLimit: "",
    perUserLimit: "1",
    isActive: true,
    categoryIds: [],
  };
  it("reads a code and explains mistakes", () => {
    expect(promoSchema.parse(base)).toMatchObject({
      code: "SAVE10",
      expiresAt: null,
      usageLimit: null,
      perUserLimit: 1,
    });
    const bad = (o: object) =>
      promoSchema
        .safeParse({ ...base, ...o })
        .error?.issues.map((i) => `${String(i.path[0])}:${i.message}`);
    expect(bad({ kind: "FIXED" })).toEqual(["amount:required"]);
    expect(bad({ expiresAt: "2026-11-01T00:00" })).toEqual(["expiresAt:date_order"]);
  });
});
describe("contact form", () => {
  it("cleans the address and wants a real message", () => {
    const base = {
      name: "Mona",
      email: " Mona@Example.com ",
      topic: "ORDER",
      orderNumber: "100001",
      body: "Where is my order?",
      locale: "en",
    };
    expect(contactSchema.parse(base)).toMatchObject({
      email: "mona@example.com",
      orderNumber: 100001,
    });
    expect(contactSchema.safeParse({ ...base, body: "hi" }).error?.issues[0]?.message).toBe(
      "too_short",
    );
  });
});
