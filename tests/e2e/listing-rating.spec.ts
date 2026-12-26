import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { whenHydrated } from "./helpers";

// Rating on cards, the rating sort and the "4 stars and up" filter (M8a-1b, ADR 0040). The matrix seeds reviews for
// the budget bundle (4 and 5 stars) and the RTX 5080 (5, 4 and 2) on the LOCAL database (reviews-seed.ts); the rules
// themselves (the SQL against its TypeScript twins) are proven on real PostgreSQL in tests/db/listing-rating.db.test.ts.
// Here the same rules are seen through the page. Totals are never asserted: reviews persist on a long-lived database.
const BUNDLES = "/c/pc-bundles";
const GPUS = "/c/components/graphics-cards";

/** The numbers a card announces: "Rated 4.5 out of 5 from 2 reviews" (English) -> { average, count }. */
async function ratingOf(card: Locator): Promise<{ average: number; count: number } | null> {
  const el = card.getByTestId("card-rating");
  if ((await el.count()) === 0) return null;
  const text = (await el.locator(".sr-only").textContent()) ?? "";
  const m = /([\d.]+) out of 5 from (\d+) review/.exec(text);
  return m ? { average: Number(m[1]), count: Number(m[2]) } : null;
}

/** Every rated card is followed only by rated cards: unrated products sort last. */
async function ratingsOnPage(page: Page) {
  const cards = page.getByTestId("product-card");
  await expect(cards.first()).toBeVisible();
  const out: ({ average: number; count: number } | null)[] = [];
  for (const card of await cards.all()) out.push(await ratingOf(card));
  return out;
}

async function needsSeededReviews(page: Page): Promise<void> {
  await page.goto(`/en${BUNDLES}`);
  const rated = await ratingsOnPage(page);
  test.skip(
    !rated.some((r) => r !== null),
    "needs the matrix reviews that global setup writes to the local database",
  );
}

test.describe("rating on cards", () => {
  test("a rated product shows stars, the average and the count; an unrated one shows nothing", async ({
    page,
  }) => {
    await needsSeededReviews(page);
    const bundle = page.getByTestId("product-card").filter({ hasText: "Budget Gaming PC" }).first();
    const rating = await ratingOf(bundle);
    expect(rating?.count).toBeGreaterThanOrEqual(2);
    expect(rating?.average).toBeGreaterThanOrEqual(1);
    // The visible figures are the same numbers, and the card is still one link (no nested interactive element).
    await expect(bundle.getByTestId("card-rating")).toContainText(String(rating?.average));
    await expect(bundle.getByRole("link")).toHaveCount(1);

    await page.goto("/en/c/components/cpus");
    await expect(page.getByTestId("product-card").first()).toBeVisible();
    await expect(page.getByTestId("card-rating")).toHaveCount(0);
  });

  test("Arabic cards announce the rating in Arabic", async ({ page }) => {
    await needsSeededReviews(page);
    await page.goto(`/ar${BUNDLES}`);
    const first = page.getByTestId("card-rating").first();
    await expect(first).toBeVisible();
    await expect(first.locator(".sr-only")).toContainText("من 5");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  });
});

test.describe("rating sort", () => {
  test("the sort list has Top rated, and a category page does not offer Most relevant", async ({
    page,
  }) => {
    await page.goto(`/en${GPUS}`);
    const sort = page.getByRole("combobox", { name: "Sort by" });
    await whenHydrated(sort);
    const options = await sort.locator("option").allTextContents();
    expect(options).toContain("Top rated");
    expect(options).not.toContain("Most relevant");
    expect(await sort.inputValue()).toBe("popular");
  });

  test("Top rated puts rated products first, is noindex and canonicalizes to itself", async ({
    page,
  }) => {
    await needsSeededReviews(page);
    await page.goto(`/en${GPUS}`);
    const sort = page.getByRole("combobox", { name: "Sort by" });
    await whenHydrated(sort);
    await sort.selectOption("rating");
    await expect(page).toHaveURL(/sort=rating$/);
    const ratings = await ratingsOnPage(page);
    expect(ratings[0], "the first card is rated").not.toBeNull();
    const firstUnrated = ratings.findIndex((r) => r === null);
    if (firstUnrated !== -1)
      expect(ratings.slice(firstUnrated).every((r) => r === null)).toBe(true);

    await page.goto(`/en${GPUS}?sort=rating`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\?sort=rating$/);
  });

  test("the search page offers it too and keeps the term", async ({ page }) => {
    await page.goto("/en/search?q=rtx");
    const sort = page.getByRole("combobox", { name: "Sort by" });
    await whenHydrated(sort);
    expect(await sort.inputValue()).toBe("relevance");
    await sort.selectOption("rating");
    await expect(page).toHaveURL(/q=rtx/);
    await expect(page).toHaveURL(/sort=rating/);
  });
});

test.describe("4 stars and up", () => {
  test("a URL with rating=4 lists only products that show 4.0 or more, with a chip that removes it", async ({
    page,
  }) => {
    await needsSeededReviews(page);
    await page.goto(`/en${BUNDLES}?rating=4`);
    const ratings = await ratingsOnPage(page);
    expect(ratings.length).toBeGreaterThan(0);
    for (const r of ratings) expect(r?.average ?? 0).toBeGreaterThanOrEqual(4);

    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
    const chip = page.getByRole("link", { name: "Remove filter: 4 stars and up" });
    await expect(chip).toBeVisible();
    await chip.click();
    await expect(page).toHaveURL(/\/en\/c\/pc-bundles$/);
  });

  test("a value that is not offered is ignored and the page stays indexable", async ({ page }) => {
    await page.goto(`/en${BUNDLES}?rating=3`);
    await expect(page.getByTestId("product-card").first()).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/c\/pc-bundles$/);
  });

  test("the sidebar checkbox applies it, with the count beside it", async ({ page, isMobile }) => {
    test.skip(isMobile, "the sidebar is desktop-only; the drawer is covered below");
    await needsSeededReviews(page);
    await page.goto(`/en${BUNDLES}`);
    const box = page.getByLabel("4 stars and up").first();
    await whenHydrated(box);
    await box.check();
    await expect(page).toHaveURL(/rating=4$/);
    await expect(page.getByRole("link", { name: "Remove filter: 4 stars and up" })).toBeVisible();
  });

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

    test("the Filters drawer applies it", async ({ page }) => {
      await needsSeededReviews(page);
      await page.goto(`/en${BUNDLES}`);
      const open = page.getByRole("button", { name: /^Filters/ });
      await whenHydrated(open);
      await open.click();
      const dialog = page.getByRole("dialog", { name: "Filter products" });
      await dialog.getByLabel("4 stars and up").check();
      await dialog.getByRole("button", { name: "Show results" }).click();
      await expect(page).toHaveURL(/rating=4/);
      await expect(dialog).toBeHidden();
    });
  });

  test("Arabic: the chip and the sort say it in Arabic and the language switch keeps the filter", async ({
    page,
    isMobile,
  }) => {
    await needsSeededReviews(page);
    await page.goto(`/ar${BUNDLES}?rating=4`);
    await expect(page.getByRole("link", { name: /فأكثر/ }).first()).toBeVisible();
    const sort = page.getByRole("combobox", { name: /ترتيب/ });
    expect(await sort.locator("option").allTextContents()).toContain("الأعلى تقييمًا");
    if (!isMobile) {
      await page.goto(`/en${BUNDLES}?rating=4`);
      const arabic = page.getByRole("link", { name: "العربية" }).first();
      // The server-rendered link has no query yet; it gains the filters when the page hydrates.
      await expect(arabic).toHaveAttribute("href", /rating=4/);
      await arabic.click();
      await expect(page).toHaveURL(/\/ar\/c\/pc-bundles\?rating=4$/);
    }
  });
});

test.describe("accessibility of the rating controls", () => {
  for (const locale of ["en", "ar"] as const) {
    test(`no axe violations on a rated listing (${locale})`, async ({ page }) => {
      await page.goto(`/${locale}${BUNDLES}?rating=4&sort=rating`);
      await expect(page.getByTestId("product-card").first()).toBeVisible();
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    });
  }
});
