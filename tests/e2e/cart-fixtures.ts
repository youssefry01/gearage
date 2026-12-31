import type { BrowserContext, Page } from "@playwright/test";

/** Seeded products the cart specs use. Stock and prices come from the seed (illustrative), so tests read them live. */
export const SLUGS = {
  /** 3 in stock, 3,700 EGP: below the 5,000 EGP threshold alone, above it with two. */
  cheap: "cooler-master-masterliquid-ml240l-v2-rgb-240mm-aio",
  /** 2 in stock. */
  scarce: "nvidia-geforce-rtx-5080-founders-edition-16gb",
  outOfStock: "intel-arc-b580-limited-edition-12gb",
  plenty: "asus-dual-geforce-rtx-4060-oc-edition-8gb",
  bundle: "budget-gaming-pc-ryzen-5-5600-rtx-4060",
  /** A keyboard, 1,350 EGP, 50 in stock: the one product the category-restricted code PERIPHERALS15 applies to. */
  keyboard: "redragon-k552-kumara-mechanical-gaming-keyboard-tkl",
} as const;

export type Card = { id: string; slug: string; effectivePrice: number; available: number | null };

let cached: Promise<Map<string, Card>> | null = null;

/** Product ids and live figures for the seeded slugs (one request per worker, through the public cards endpoint). */
export function seededCards(baseURL: string): Promise<Map<string, Card>> {
  cached ??= (async () => {
    const res = await fetch(
      `${baseURL}/api/products/cards?slugs=${Object.values(SLUGS).join(",")}`,
    );
    const body = (await res.json()) as { data: { items: Card[] } };
    return new Map(body.data.items.map((c) => [c.slug, c]));
  })();
  return cached;
}

export type SeedLine = { slug: string; quantity: number; seenPrice?: number | "current" | null };

/** The guest cart as the app stores it in localStorage. */
export async function guestCartJson(baseURL: string, lines: readonly SeedLine[]): Promise<string> {
  const cards = await seededCards(baseURL);
  const state = { lines: {} as Record<string, number>, seen: {} as Record<string, number> };
  for (const l of lines) {
    const card = cards.get(l.slug);
    if (!card) throw new Error(`seeded product missing: ${l.slug}`);
    state.lines[card.id] = l.quantity;
    if (l.seenPrice === "current") state.seen[card.id] = card.effectivePrice;
    else if (typeof l.seenPrice === "number") state.seen[card.id] = l.seenPrice;
  }
  return JSON.stringify({ state, version: 2 });
}

/** Puts a guest cart in localStorage before the first page script runs, only if the browser has none yet. */
export async function seedGuestCart(
  context: BrowserContext,
  baseURL: string,
  lines: readonly SeedLine[],
): Promise<void> {
  const json = await guestCartJson(baseURL, lines);
  await context.addInitScript((value) => {
    try {
      if (!localStorage.getItem("cart")) localStorage.setItem("cart", value);
    } catch {
      // storage unavailable: the test will say so
    }
  }, json);
}

/** Replaces the stored guest cart on the current page (for a test that wants to change it mid-way). */
export async function setStoredCart(page: Page, json: string): Promise<void> {
  await page.evaluate((value) => localStorage.setItem("cart", value), json);
}
