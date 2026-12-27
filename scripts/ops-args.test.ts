import { describe, expect, it } from "vitest";
import { parseArgs, parseEgp, parseNumber } from "./lib/ops-args";

describe("ops arguments", () => {
  it("reads money exactly, without floats", () => {
    expect(parseEgp("1234.5")).toBe(123450);
    expect(parseEgp("0.01")).toBe(1);
    expect(parseEgp("19999")).toBe(1999900);
    for (const bad of ["0", "-1", "1,000", "1.234", "abc", ""])
      expect(() => parseEgp(bad)).toThrow();
  });

  it("separates words from options and refuses unknown ones", () => {
    const a = parseArgs(["return", "reject", "3", "--note", "used item"]);
    expect(a.words).toEqual(["return", "reject", "3"]);
    expect(a.flags.get("note")).toBe("used item");
    expect(() => parseArgs(["--force"])).toThrow();
    expect(() => parseArgs(["--amount"])).toThrow();
    expect(() => parseNumber("x", "order")).toThrow();
  });
});
