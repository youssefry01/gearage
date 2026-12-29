// @vitest-environment node
import { describe, expect, it } from "vitest";
import { textBlocks } from "@/domain/text-blocks";
import { loadSeedData } from "../prisma/seed/data";
import { descriptions } from "../prisma/seed/data/descriptions";
import { ICECAT_PRODUCTS } from "./lib/icecat";
import { SHEETS } from "./lib/product-sheets";

/** Western numbers in a text, without separators: both languages must name the same ones. */
const numbers = (text: string) =>
  [...text.replace(/(\d),(\d{3})/g, "$1$2").matchAll(/\d+(?:\.\d+)?/g)].map((m) => m[0]).sort();
const arabic = /[\u0600-\u06FF]/;

describe("long descriptions", () => {
  const products = new Map(loadSeedData().products.map((p) => [p.sku, p]));

  it.each(Object.entries(descriptions))("%s: both languages say the same", (sku, text) => {
    expect(products.has(sku)).toBe(true);
    const [en, ar] = [textBlocks(text.en), textBlocks(text.ar)];
    expect(en.map((b) => b.kind)).toEqual(["paragraph", "heading", "list"]);
    expect(ar.map((b) => b.kind)).toEqual(en.map((b) => b.kind));
    const points = (blocks: typeof en) => blocks.flatMap((b) => (b.kind === "list" ? b.items : []));
    expect(points(ar)).toHaveLength(points(en).length);
    expect(text.ar).toMatch(arabic);
    expect(text.en).not.toMatch(arabic);
  });

  it("name the memory, speed and power the specifications name", () => {
    const wrong: string[] = [];
    const keys = ["vram_gb", "recommended_psu_w", "max_memory_gb", "speed_mhz", "refresh_hz"];
    for (const sku of [...Object.keys(descriptions)]) {
      const { specs } = products.get(sku)!;
      const said = new Set([
        ...numbers(descriptions[sku]!.en),
        ...numbers(descriptions[sku]!.ar).map((n) => `ar${n}`),
      ]);
      for (const key of [...keys, "read_mbps", "write_mbps", "wattage_w", "battery_wh"]) {
        const value = specs[key];
        if (value === undefined) continue;
        for (const as of [String(value), `ar${value}`])
          if (!said.has(as)) wrong.push(`${sku} ${key} ${as}`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it("are there for every product that has official pictures", () => {
    for (const sku of Object.keys(ICECAT_PRODUCTS))
      expect(products.get(sku)?.description, sku).toBeTruthy();
  });
});

describe("feature sheets", () => {
  it.each(Object.entries(SHEETS))("%s: every part is complete in both languages", (sku, sheet) => {
    expect(ICECAT_PRODUCTS).toHaveProperty(sku);
    const ids = sheet.rows.map((r) => r.picture);
    expect(new Set(ids).size).toBe(ids.length);
    for (const { title, body } of [...sheet.rows, ...sheet.cards]) {
      expect(title.ar).toMatch(arabic);
      expect(body.ar).toMatch(arabic);
      expect(numbers(body.ar), body.en).toEqual(numbers(body.en));
    }
  });
});
