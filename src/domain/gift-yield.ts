import type { LocalText } from "@/i18n/text";
import type { SpecDef } from "./specs";

/**
 * What a gift card gives inside the game (ADR 0062). Staff fill it in per card; nothing is worked out here, because the games set
 * and change the numbers. Pure.
 */
export type Points = { unit: "VP" | "RP" | "Robux"; amount: number };
export type GiftYield = {
  /** One entry, or one per game when the buyer chooses the game. */
  points: Points[];
  /** For a card in money that works everywhere: what it gives depends on where the account is. */
  byRegion: { region: string; label: LocalText; amount: number }[];
};

const UNITS = [
  ["vp", "VP"],
  ["rp", "RP"],
  ["robux", "Robux"],
] as const;
/** Entries like "europe: 500", with the region written as in the card's own region field. */
export const BY_REGION_KEY = "robux_by_region";

const positive = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value > 0;

export function giftYield(
  specs: Readonly<Record<string, unknown>>,
  defs: readonly SpecDef[],
): GiftYield {
  const regions = defs.find((d) => d.key === "region")?.options ?? [];
  const list = specs[BY_REGION_KEY];
  return {
    points: UNITS.flatMap(([key, unit]) => {
      const amount = specs[key];
      return positive(amount) ? [{ unit, amount }] : [];
    }),
    byRegion: (Array.isArray(list) ? list : []).flatMap((entry) => {
      const [, name, digits] = /^\s*([\w-]+)\s*:\s*(\d+)\s*$/.exec(String(entry)) ?? [];
      const region = regions.find((r) => r.value === name);
      const amount = Number(digits);
      return region && positive(amount)
        ? [{ region: region.value, label: { en: region.labelEn, ar: region.labelAr }, amount }]
        : [];
    }),
  };
}
