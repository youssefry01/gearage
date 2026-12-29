import { expect, test } from "./fixtures";
import { whenHydrated } from "./helpers";

// Needs the seeded catalog (CI seeds it; locally run `npm run db:seed` first).

test.describe("home", () => {
  test("shows the hero, the featured bundle as a parts list, every shelf and the demo notice (en)", async ({
    page,
  }) => {
    await page.goto("/en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Everything for your next PC build",
    );
    await expect(page.getByText(/Demo catalog/)).toBeVisible();

    const slider = page.getByTestId("home-slider");
    const second = slider.getByRole("button", { name: "Show slide 2" });
    await whenHydrated(second);
    await second.click();
    const hero = page.getByTestId("hero-bundle");
    await expect(hero).toBeInViewport({ ratio: 0.9 });
    await expect(hero.getByRole("listitem").first()).toBeVisible();
    expect(await hero.getByRole("listitem").count()).toBeGreaterThan(2);
    await expect(hero.getByRole("link", { name: /View bundle/ })).toBeVisible();
    await expect(hero.getByText(/You save/)).toBeVisible();

    for (const name of [
      "Shop by category",
      "Deals",
      "Featured",
      "Best sellers",
      "New arrivals",
      "Most viewed",
      "Shop by brand",
    ])
      await expect(page.getByRole("heading", { level: 2, name, exact: true })).toBeVisible();

    expect(await page.getByTestId("category-tile").count()).toBeGreaterThanOrEqual(6);
    expect(await page.getByTestId("product-rail").count()).toBe(5);
    for (const rail of await page.getByTestId("product-rail").all())
      expect(await rail.getByTestId("product-card").count()).toBeGreaterThan(0);
    expect(await page.getByTestId("brand-chip").count()).toBeGreaterThan(5);
  });

  test("every category tile and brand chip opens a real page (no 404 from the front page)", async ({
    page,
    request,
  }) => {
    await page.goto("/en");
    const hrefs = await page
      .locator('[data-testid="category-tile"], [data-testid="brand-chip"]')
      .evaluateAll((els) => els.map((e) => e.getAttribute("href") ?? ""));
    expect(hrefs.length).toBeGreaterThan(10);
    for (const href of hrefs) {
      expect(href.startsWith("/en/c/"), href).toBe(true);
      expect((await request.get(href)).status(), href).toBe(200);
    }
  });

  test("a category tile navigates to its listing; a brand chip opens it filtered by that brand", async ({
    page,
  }) => {
    await page.goto("/en");
    const tile = page.getByTestId("category-tile").first();
    const tileHref = await tile.getAttribute("href");
    await tile.click();
    await expect(page).toHaveURL(new RegExp(`${tileHref}$`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto("/en");
    const chip = page.getByTestId("brand-chip").first();
    await chip.click();
    await expect(page).toHaveURL(/\?brand=/);
    await expect(page.getByTestId("product-card").first()).toBeVisible();
    // A brand filter is a refined URL: noindex (ADR 0016).
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("the Deals shelf leads to every deal", async ({ page }) => {
    await page.goto("/en");
    const shelf = page.locator("#deals");
    await shelf.getByRole("link", { name: /View all/ }).click();
    await expect(page).toHaveURL(/\/en\/search\?.*sale=1/);
    await expect(page.getByTestId("product-card").first()).toBeVisible();
  });

  test("the slider moves by button and dot, pauses, and keeps other slides out of the keyboard's way", async ({
    page,
  }) => {
    await page.goto("/en");
    const slider = page.getByTestId("home-slider");
    const slides = slider.locator("[aria-roledescription=slide]");
    const next = slider.getByRole("button", { name: "Next slide" });
    await whenHydrated(next);
    const total = await slides.count();
    expect(total).toBeGreaterThan(1);
    await expect(slides.first()).toBeInViewport({ ratio: 0.9 });

    await next.click();
    await expect(slides.nth(1)).toBeInViewport({ ratio: 0.9 });
    // Only the current slide can be reached.
    await expect(slides.nth(1)).not.toHaveAttribute("inert");
    await expect(slides.first()).toHaveAttribute("inert");

    await slider.getByRole("button", { name: `Show slide ${total}` }).click();
    await expect(slides.nth(total - 1)).toBeInViewport({ ratio: 0.9 });
    // From the last one the arrow starts again at the first.
    await next.click();
    await expect(slides.first()).toBeInViewport({ ratio: 0.9 });

    await slider.getByRole("button", { name: "Pause the slides" }).click();
    await expect(slider.getByRole("button", { name: "Play the slides" })).toBeVisible();
  });

  test("shelves never show an out-of-stock product", async ({ page }) => {
    await page.goto("/en");
    for (const rail of await page.getByTestId("product-rail").all())
      await expect(rail.getByText("Out of stock")).toHaveCount(0);
  });

  test("metadata: one self-canonical, hreflang, Organization and WebSite JSON-LD with a search action", async ({
    page,
  }) => {
    await page.goto("/en");
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/en$/);
    await expect(page.locator('link[rel="alternate"][hreflang="ar"]')).toHaveCount(1);
    const blocks = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((els) => els.map((e) => JSON.parse(e.textContent ?? "null")));
    const flat = blocks.flat() as {
      "@type": string;
      potentialAction?: { "@type": string; target: { urlTemplate: string }; "query-input": string };
    }[];
    expect(flat.map((b) => b["@type"])).toEqual(
      expect.arrayContaining(["Organization", "WebSite"]),
    );
    const site = flat.find((b) => b["@type"] === "WebSite");
    expect(site?.potentialAction?.["@type"]).toBe("SearchAction");
    expect(site?.potentialAction?.target.urlTemplate).toMatch(
      /\/en\/search\?q=\{search_term_string\}$/,
    );
    expect(site?.potentialAction?.["query-input"]).toBe("required name=search_term_string");
    // the Organization carries no search action
    expect(flat.find((b) => b["@type"] === "Organization")?.potentialAction).toBeUndefined();
  });

  test("Arabic: right-to-left, Arabic copy and Arabic product names", async ({ page }) => {
    await page.goto("/ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "كل ما تحتاجه لتجميع جهازك القادم",
    );
    await expect(page.getByRole("heading", { level: 2, name: "الأكثر مبيعًا" })).toBeVisible();
    const title = await page.getByTestId("product-card").first().locator("h3").textContent();
    expect(title ?? "").toMatch(/[\u0600-\u06FF]/);
  });
});
