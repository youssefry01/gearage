import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { fillsFrame } from "./fills-frame";

const box = {
  input: { create: { width: 120, height: 120, channels: 3 as const, background: "#222" } },
};
const picture = (
  background: string | { r: number; g: number; b: number; alpha: number },
  at = 40,
) =>
  sharp({ create: { width: 200, height: 200, channels: 4, background } })
    .composite([{ ...box, left: at, top: 40 }])
    .png()
    .toBuffer();

describe("fillsFrame", () => {
  it.each([
    ["on white", "#ffffff"],
    ["on nearly white", "#f4f4f4"],
    ["on nothing", { r: 0, g: 0, b: 0, alpha: 0 }],
  ])("a product %s keeps its space", async (_, background) => {
    expect(await fillsFrame(await picture(background))).toBe(false);
  });

  it("a product on white that touches one side is still a studio picture", async () => {
    expect(await fillsFrame(await picture("#ffffff", 80))).toBe(false);
  });

  it("a scene runs to the edges", async () => {
    expect(await fillsFrame(await picture("#1b2a55"))).toBe(true);
  });
});
