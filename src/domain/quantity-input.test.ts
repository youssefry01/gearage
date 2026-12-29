import { describe, expect, it } from "vitest";
import { readQuantity } from "./quantity-input";

describe("readQuantity", () => {
  it.each([
    ["3", 10, 3, false],
    ["10", 10, 10, false],
    ["007", 10, 7, false],
    ["11", 10, 10, true],
    ["999", 2, 2, true],
  ])("reads %s with a limit of %i as %i", (typed, max, quantity, capped) => {
    expect(readQuantity(typed, max)).toEqual({ quantity, capped });
  });

  it.each(["", "0", "000", "-1", "1.5", "two", " 2"])("goes back for %j", (typed) => {
    expect(readQuantity(typed, 10)).toBeNull();
  });

  it("has nothing to offer when nothing can be bought", () => {
    expect(readQuantity("1", 0)).toBeNull();
  });
});
