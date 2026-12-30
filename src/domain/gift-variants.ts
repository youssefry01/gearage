import type { Bilingual } from "./product-page";

/**
 * Gift cards of one brand come in regions and amounts (ADR 0059). Each combination is a product of its own, with its own price,
 * codes and page; this turns them into the two choices a product page shows. Pure.
 */
export type GiftVariant = {
  slug: string;
  region: string;
  regionLabel: Bilingual;
  amount: number;
  /** An ISO currency code, or a game's own unit (VP, RP, Robux). */
  currency: string;
  /** Something to buy right now. */
  inStock: boolean;
};

export type GiftChoices = {
  regions: { region: string; label: Bilingual; slug: string; current: boolean; inStock: boolean }[];
  amounts: { amount: number; currency: string; slug: string; current: boolean; inStock: boolean }[];
};

/** The variant of another region a shopper most likely wants: the same amount, else the nearest one; what is in stock first. */
function closest(to: GiftVariant, options: readonly GiftVariant[]): GiftVariant {
  return [...options].sort(
    (a, b) =>
      Number(b.amount === to.amount && b.currency === to.currency) -
        Number(a.amount === to.amount && a.currency === to.currency) ||
      Number(b.inStock) - Number(a.inStock) ||
      Math.abs(a.amount - to.amount) - Math.abs(b.amount - to.amount) ||
      a.amount - b.amount,
  )[0]!;
}

/** Null when there is nothing to choose: the product is the only card of its brand. */
export function giftChoices(slug: string, variants: readonly GiftVariant[]): GiftChoices | null {
  const current = variants.find((v) => v.slug === slug);
  if (!current || variants.length < 2) return null;
  const byRegion = Map.groupBy(variants, (v) => v.region);
  return {
    regions: [...byRegion.entries()]
      .map(([region, options]) => ({
        region,
        label: options[0]!.regionLabel,
        slug: region === current.region ? slug : closest(current, options).slug,
        current: region === current.region,
        inStock: options.some((v) => v.inStock),
      }))
      .sort((a, b) => a.label.en.localeCompare(b.label.en, "en")),
    amounts: byRegion
      .get(current.region)!
      .toSorted((a, b) => a.currency.localeCompare(b.currency) || a.amount - b.amount)
      .map((v) => ({
        amount: v.amount,
        currency: v.currency,
        slug: v.slug,
        current: v.slug === slug,
        inStock: v.inStock,
      })),
  };
}

const ISO = /^[A-Z]{3}$/;
/** "$10", "€20", "475 VP". Digits stay Latin in every language, like all prices. */
export function giftAmount(amount: number, currency: string, locale: string): string {
  const number = { numberingSystem: "latn", maximumFractionDigits: 2 } as const;
  if (!ISO.test(currency))
    return `${new Intl.NumberFormat(locale, number).format(amount)} ${currency}`;
  // The card's own money, written as it is printed on the card, whatever language the page is in.
  return new Intl.NumberFormat("en", {
    ...number,
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}
