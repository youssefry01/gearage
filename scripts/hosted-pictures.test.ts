import { describe, expect, it } from "vitest";
import { currentDrawing } from "./lib/hosted-pictures";

describe("renewing the drawings of a hosted store", () => {
  const next = currentDrawing(["seed/v2/products/abc-1.svg", "seed/v2/brands/acme.svg"]);

  it("finds the current drawing for an older one, versioned or not", () => {
    expect(next("seed/products/abc-1.svg")).toBe("seed/v2/products/abc-1.svg");
    expect(next("seed/v1/brands/acme.svg")).toBe("seed/v2/brands/acme.svg");
  });

  it.each([
    ["a drawing that is current already", "seed/v2/products/abc-1.svg"],
    ["a drawing the catalog does not have", "seed/products/gone-1.svg"],
    ["an official picture", "icecat/abc-0123.jpg"],
    ["an upload with the same name", "uploads/products/abc-1.svg"],
    ["a photo of the seed", "seed/products/abc-photo.webp"],
    ["no picture", null],
  ])("leaves %s alone", (_, key) => {
    expect(next(key)).toBeNull();
  });
});
