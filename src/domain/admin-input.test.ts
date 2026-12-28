import { describe, expect, it } from "vitest";
import { optionalPounds, optionalText, parsePounds, pounds, poundsText } from "./admin-input";

describe("amounts typed by staff", () => {
  it.each([
    ["1250", 125000],
    ["1,250.5", 125050],
    ["0.05", 5],
    ["١٢٥٠٫٥", 125050],
  ])("reads %s exactly", (text, piastres) => expect(parsePounds(text)).toBe(piastres));
  it.each(["", "-5", "1.234", "abc", "1e3", "999999999"])("refuses %j", (text) =>
    expect(parsePounds(text)).toBeNull(),
  );
  it("shows what it read", () => {
    for (const n of [0, 5, 125000, 125050]) expect(parsePounds(poundsText(n))).toBe(n);
    expect(poundsText(null)).toBe("");
  });
  it("tells an empty optional field from a wrong one", () => {
    expect(optionalPounds.parse(" ")).toBeNull();
    expect(optionalPounds.safeParse("x").error?.issues[0]?.message).toBe("amount");
    expect(pounds.safeParse("").success).toBe(false);
    expect(optionalText(5).parse("  ")).toBeNull();
  });
});
