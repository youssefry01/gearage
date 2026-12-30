import { describe, expect, it } from "vitest";
import { giftYield } from "./gift-yield";
import type { SpecDef } from "./specs";

const defs: SpecDef[] = [
  {
    key: "region",
    type: "ENUM",
    labelEn: "Region",
    labelAr: "المنطقة",
    required: true,
    filterable: true,
    facet: "CHECKBOX",
    options: [
      { value: "us", labelEn: "United States", labelAr: "الولايات المتحدة" },
      { value: "europe", labelEn: "Europe", labelAr: "أوروبا" },
    ],
  },
];

describe("what a gift card gives", () => {
  it("reads one number, or one per game", () => {
    expect(giftYield({ vp: 1000 }, defs).points).toEqual([{ unit: "VP", amount: 1000 }]);
    expect(giftYield({ rp: 1240, vp: 1000 }, defs).points).toEqual([
      { unit: "VP", amount: 1000 },
      { unit: "RP", amount: 1240 },
    ]);
  });
  it("reads a number per region of the account, and leaves out what it cannot read", () => {
    const list = ["us: 1000", "europe:500", "mars: 7", "us", "europe: many", "us: 0"];
    expect(giftYield({ robux_by_region: list }, defs).byRegion).toEqual([
      { region: "us", label: { en: "United States", ar: "الولايات المتحدة" }, amount: 1000 },
      { region: "europe", label: { en: "Europe", ar: "أوروبا" }, amount: 500 },
    ]);
  });
  it("says nothing when nobody filled it in", () => {
    const nothing = { points: [], byRegion: [] };
    expect(giftYield({}, defs)).toEqual(nothing);
    expect(giftYield({ vp: "1000", rp: -1, robux_by_region: "us: 1" }, defs)).toEqual(nothing);
  });
});
