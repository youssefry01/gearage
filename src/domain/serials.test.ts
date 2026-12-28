import { describe, expect, it } from "vitest";
import { parseSerials, warrantyEnd } from "./serials";

describe("serial numbers", () => {
  it("reads one per line or with commas, in capitals", () => {
    expect(parseSerials(" sn-001 \nSN.002, a1/b2\r\n", 3)).toEqual({
      ok: true,
      serials: ["SN-001", "SN.002", "A1/B2"],
    });
    expect(parseSerials("", 2)).toEqual({ ok: true, serials: [] });
  });
  it("names what is wrong", () => {
    expect(parseSerials("a b c d", 2)).toEqual({ ok: false, issue: "serial_format" });
    expect(parseSerials("SN1\nsn1", 2)).toEqual({ ok: false, issue: "serial_repeat" });
    expect(parseSerials("SN1\nSN2\nSN3", 2)).toEqual({ ok: false, issue: "serial_too_many" });
  });
});

describe("the end of a warranty", () => {
  const day = (s: string) => new Date(`${s}T12:00:00Z`);
  it("counts months from delivery and never skips into the next month", () => {
    expect(warrantyEnd(day("2026-12-28"), 36)).toEqual(day("2029-12-28"));
    expect(warrantyEnd(day("2027-01-31"), 1)).toEqual(day("2027-02-28"));
    expect(warrantyEnd(day("2028-02-29"), 12)).toEqual(day("2029-02-28"));
  });
  it("is absent before delivery and for goods without one", () => {
    expect(warrantyEnd(null, 12)).toBeNull();
    expect(warrantyEnd(day("2026-12-28"), 0)).toBeNull();
  });
});
