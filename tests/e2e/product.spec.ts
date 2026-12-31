import type { Locator, Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import ar from "../../messages/ar.json";
import en from "../../messages/en.json";
import { expect, test } from "./fixtures";
import { openTab, setQuantity, whenHydrated } from "./helpers";
import { pauseOrdersForE2E, saleForE2E } from "./restock";

// Needs the seeded catalog (CI seeds it; locally run `npm run db:seed` first).

const PART = "nvidia-geforce-rtx-5080-founders-edition-16gb"; // low stock, 3 showcase blocks incl. a video
const DISCOUNTED = "amd-ryzen-9-9950x-processor"; // put on sale by its test
const SOLD_OUT = "gigabyte-radeon-rx-7600-gaming-oc-8gb";
const BUNDLE = "budget-gaming-pc-ryzen-5-5600-rtx-4060";
const SHORT_BUNDLE = "high-end-gaming-pc-ryzen-7-7800x3d-rtx-5080";

const jsonLd = async (page: Page) =>
  (await page.locator('script[type="application/ld+json"]').allTextContents()).map(
    (t) => JSON.parse(t) as Record<string, unknown>,
  );

test.describe("product page", () => {
  test("shows title, price, stock, specs, showcase and breadcrumbs", async ({ page }) => {
    const res = await page.goto(`/en/p/${PART}`);
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("RTX 5080");
    await expect(page.getByTestId("product-price")).toContainText("EGP");
    await expect(page.getByTestId("stock-status")).toContainText("Only 2 left");
    await expect(page.getByTestId("showcase")).toBeVisible();
    await openTab(page, "Specifications");
    await expect(page.getByTestId("specs-table").getByRole("row").first()).toBeVisible();
    await expect(page.getByTestId("showcase")).toBeHidden();
    const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(crumbs.getByRole("link", { name: "Graphics Cards" })).toBeVisible();
    await expect(crumbs.getByText("RTX 5080", { exact: false })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.getByText(/Demo catalog/)).toBeVisible();
  });

  test("is indexable with canonical, hreflang and a product Open Graph title", async ({ page }) => {
    await page.goto(`/en/p/${PART}`);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      new RegExp(`/en/p/${PART}$`),
    );
    await expect(page.locator('link[rel="alternate"][hreflang="ar"]')).toHaveAttribute(
      "href",
      new RegExp(`/ar/p/${PART}$`),
    );
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /RTX 5080/);
  });

  test("structured data: Product (no offer while the catalog is demo) and BreadcrumbList", async ({
    page,
  }) => {
    await page.goto(`/en/p/${PART}`);
    const blocks = await jsonLd(page);
    const product = blocks.find((b) => b["@type"] === "Product");
    const crumbs = blocks.find((b) => b["@type"] === "BreadcrumbList");
    expect(product).toMatchObject({ "@context": "https://schema.org", sku: expect.any(String) });
    // Illustrative prices are never published as structured data.
    expect(product).not.toHaveProperty("offers");
    // A rating is published only when real reviews exist, and then it must match what the page shows: the
    // matrix seeds reviews on this product on a local database, a fresh CI database has none.
    const summary = page.getByTestId("rating-summary");
    if ((await summary.count()) === 0) {
      expect(JSON.stringify(blocks)).not.toMatch(/aggregateRating/);
    } else {
      const rating = product?.aggregateRating as
        | {
            "@type": string;
            ratingValue: number;
            reviewCount: number;
            bestRating: number;
            worstRating: number;
          }
        | undefined;
      expect(rating).toMatchObject({ "@type": "AggregateRating", bestRating: 5, worstRating: 1 });
      expect(rating!.ratingValue).toBeGreaterThanOrEqual(1);
      expect(rating!.ratingValue).toBeLessThanOrEqual(5);
      expect(rating!.reviewCount).toBeGreaterThanOrEqual(1);
      await expect(summary).toContainText(String(rating!.reviewCount));
      await openTab(page, /^Reviews/);
      // The filled part of the stars is the rating's share of five, not of whatever stands next to them.
      const filled = await summary
        .getByTestId("stars")
        .evaluate(
          (el) =>
            el.lastElementChild!.getBoundingClientRect().width /
            el.firstElementChild!.getBoundingClientRect().width,
        );
      expect(Math.abs(filled - rating!.ratingValue / 5)).toBeLessThan(0.03);
    }
    const items = (crumbs?.itemListElement ?? []) as {
      position: number;
      name: string;
      item?: string;
    }[];
    expect(items.length).toBeGreaterThanOrEqual(3);
    expect(items.at(-1)?.item).toMatch(new RegExp(`/en/p/${PART}$`));
  });

  test("a discounted part shows the old price, percent off and the saving", async ({ page }) => {
    await saleForE2E(DISCOUNTED, 10);
    try {
      // Changed behind the store's back, so it shows when the kept values are renewed (ADR 0058).
      await expect(async () => {
        await page.goto(`/en/p/${DISCOUNTED}`);
        await expect(page.getByText(/% off/)).toBeVisible({ timeout: 1000 });
        await expect(page.getByTestId("product-savings")).toContainText("You save", {
          timeout: 1000,
        });
      }).toPass();
    } finally {
      await saleForE2E(DISCOUNTED, null);
    }
  });

  test("a part whose orders are paused stays on the page and says so", async ({ page }) => {
    // No other spec uses this one.
    const slug = "logitech-g640-large-cloth-gaming-mouse-pad";
    await pauseOrdersForE2E(slug, true);
    try {
      for (const [locale, words] of [
        ["en", en],
        ["ar", ar],
      ] as const) {
        // Changed behind the store's back, so it shows when the kept values are renewed (ADR 0058).
        await expect(async () => {
          await page.goto(`/${locale}/p/${slug}`);
          await expect(page.getByTestId("stock-status")).toContainText(
            words.ProductCard.ordersPaused,
            { timeout: 1000 },
          );
        }).toPass();
        await expect(page.getByTestId("add-to-cart")).toHaveCount(0);
        await page.goto(`/${locale}/c/accessories/mouse-pads`);
        const card = page.getByTestId("product-card").filter({ hasText: "G640" });
        await expect(async () => {
          await page.reload();
          await expect(card).toContainText(words.ProductCard.ordersPaused, { timeout: 1000 });
        }).toPass();
        await expect(card.getByTestId("quick-add")).toHaveCount(0);
      }
    } finally {
      await pauseOrdersForE2E(slug, false);
    }
    await expect(async () => {
      await page.reload();
      await expect(page.getByTestId("quick-add").first()).toBeVisible({ timeout: 1000 });
    }).toPass();
  });

  test("key specifications and tags open the products that share them", async ({ page }) => {
    await page.goto(`/en/p/${PART}`);
    const topics = page.getByTestId("product-topics").getByRole("link");
    await expect(topics.filter({ hasText: "High-end" })).toHaveCount(1);
    await expect(topics.filter({ hasText: "Featured" })).toHaveCount(0);
    const memory = topics.filter({ hasText: "Memory type GDDR7" });
    await expect(memory).toHaveAttribute("rel", "nofollow");
    await memory.click();
    await expect(page).toHaveURL(/\/en\/c\/components\/graphics-cards\?spec\.memory_type=GDDR7$/);
    const cards = page.getByTestId("product-card");
    expect(await cards.count()).toBeGreaterThan(1);
    await expect(cards.filter({ hasText: "RTX 5080" })).toHaveCount(1);
    await expect(cards.filter({ hasText: "RX 7600" })).toHaveCount(0);
  });

  test("a sold-out part cannot be added to the cart", async ({ page }) => {
    await page.goto(`/en/p/${SOLD_OUT}`);
    await expect(page.getByTestId("stock-status")).toContainText("Out of stock");
    await expect(page.getByTestId("add-to-cart")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Currently unavailable" })).toBeDisabled();
  });

  test("adding to the cart updates the header badge and offers at most the stock on hand", async ({
    page,
  }) => {
    await page.goto(`/en/p/${PART}`);
    const qty = page.getByLabel("Quantity", { exact: true });
    // Stock is 2: neither plus nor typing goes past it.
    await expect(qty).toHaveAttribute("aria-valuemax", "2");
    await setQuantity(qty, 50);
    await expect(qty).toHaveValue("2");
    await expect(page.getByRole("status").filter({ hasText: "Up to 2 per order" })).toBeVisible();
    await qty.fill("");
    await qty.press("Tab");
    await expect(qty).toHaveValue("2"); // an emptied field goes back
    const add = page.getByTestId("add-to-cart");
    await whenHydrated(add);
    await add.click();
    await expect(page.getByRole("status").filter({ hasText: "added to your cart" })).toBeVisible();
    await expect(page.getByTestId("cart-badge")).toHaveText("2");
    // The cart already holds the maximum: another click is refused, not silently inflated.
    await add.click();
    await expect(page.getByText(/already have the maximum/)).toBeVisible();
    await expect(page.getByTestId("cart-badge")).toHaveText("2");
  });

  test("the parts of the page are tabs, by mouse, keyboard and links to the reviews", async ({
    page,
  }) => {
    await page.goto(`/en/p/${PART}`);
    const tabs = page.getByRole("tab");
    await expect(tabs).toHaveText([/^Description$/, /^Specifications$/, /^Questions/, /^Reviews/]);
    await whenHydrated(tabs.first());
    await tabs.first().focus();
    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(1)).toBeFocused();
    await expect(page.getByTestId("specs-table")).toBeVisible();

    // A link to the reviews opens them, also when it was followed before.
    for (let i = 0; i < 2; i += 1) {
      await page.evaluate(() => {
        const link = document.createElement("a");
        link.href = "#reviews";
        document.body.append(link);
        link.click();
        link.remove();
      });
      await expect(page.getByTestId("reviews")).toBeVisible();
      await expect(tabs.nth(3)).toBeInViewport();
      await openTab(page, "Specifications");
    }
    await page.goto(`/en/p/${PART}?rsort=newest#reviews`);
    await expect(page.getByTestId("reviews")).toBeVisible();
    // Everything is in the document for search engines, whichever tab is open.
    const html = await (await page.request.get(`/en/p/${PART}`)).text();
    expect(html).toContain('data-testid="specs-table"');
  });

  test("a product nobody described starts with its specifications", async ({ page }) => {
    await page.goto("/en/p/logitech-g502-hero-gaming-mouse");
    await expect(page.getByRole("tab").first()).toHaveText("Specifications");
    await expect(page.getByTestId("specs-table")).toBeVisible();
  });

  for (const locale of ["en", "ar"] as const)
    test(`${locale}: gallery, large view and the strip of small pictures in both`, async ({
      page,
    }) => {
      const words = locale === "en" ? en.Product : ar.Product;
      await page.goto(`/${locale}/p/${PART}`);
      const group = page.getByRole("group", { name: words.galleryLabel });
      const main = page.getByTestId("gallery-main");
      const first = await main.getAttribute("src");
      const thumbs = group.getByRole("listitem").getByRole("button");
      await whenHydrated(thumbs.nth(1));
      await thumbs.nth(1).click();
      await expect(thumbs.nth(1)).toHaveAttribute("aria-current", "true");
      await expect(main).not.toHaveAttribute("src", first ?? "");
      await expect(main).toBeInViewport({ ratio: 0.5 });

      // Pressing the picture opens it large, at the same one.
      // The others in the row are out of reach (`inert`).
      const picture = group.locator("[data-picture]:not([inert])");
      await expect(picture).toHaveCount(1);
      await expect(picture).toHaveAccessibleName(words.enlarge);
      await picture.click();
      const viewer = page.getByRole("dialog");
      const counter = viewer.getByRole("status");
      await expect(counter).toContainText("2");
      const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
      expect(violations.map((v) => v.id)).toEqual([]);
      const large = viewer.getByRole("listitem").getByRole("button");
      await large.first().click();
      await expect(large.first()).toHaveAttribute("aria-current", "true");
      // The arrow keys go where the picture is on screen, and after the last comes the first.
      await page.keyboard.press(locale === "en" ? "ArrowRight" : "ArrowLeft");
      await expect(large.nth(1)).toHaveAttribute("aria-current", "true");
      await page.keyboard.press(locale === "en" ? "ArrowRight" : "ArrowLeft");
      await expect(large.first()).toHaveAttribute("aria-current", "true");
      await viewer.getByRole("button", { name: words.previous }).click();
      await expect(large.nth(1)).toHaveAttribute("aria-current", "true");
      await viewer.getByRole("button", { name: words.next }).click();
      await expect(large.first()).toHaveAttribute("aria-current", "true");
      await page.keyboard.press("Escape");
      await expect(viewer).toBeHidden();
      // The page shows the picture the large view was left at, with the focus on it.
      await expect(thumbs.first()).toHaveAttribute("aria-current", "true");
      await expect(main).toHaveAttribute("src", first ?? "");
      await expect(picture).toBeFocused();
    });

  for (const locale of ["en", "ar"] as const)
    test(`${locale}: pictures are pulled with the mouse, go round without an end, and open with a click`, async ({
      page,
    }) => {
      const words = locale === "en" ? en.Product : ar.Product;
      await page.goto(`/${locale}/p/${PART}`);
      const group = page.getByRole("group", { name: words.galleryLabel });
      const strip = group.getByRole("listitem").getByRole("button");
      await whenHydrated(strip.first());
      const pull = async (row: Locator, by: number) => {
        const box = (await row.boundingBox())!;
        const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + by, y, { steps: 8 });
        await page.mouse.up();
      };
      const on = locale === "en" ? -1 : 1;
      const picture = group.locator("[data-picture]:not([inert])");
      const chosen = (n: number, of = strip) =>
        expect(of.nth(n)).toHaveAttribute("aria-current", "true");
      await expect(picture).toHaveCSS("cursor", "pointer");
      /** It arrives, and there is a picture on both sides to go on to. */
      const rests = (view: Locator) =>
        expect
          .poll(() => view.evaluate((el) => Math.abs(el.scrollLeft / el.clientWidth)))
          .toBeCloseTo(1, 1);
      const line = group.locator("[data-picture]").first().locator("..");
      await rests(line);
      await pull(picture, -on * 200); // before the first comes the last
      await chosen(1);
      // It slides there; it does not jump.
      const underway = await line.evaluate((el) => Math.abs(el.scrollLeft / el.clientWidth) % 1);
      expect(underway).toBeGreaterThan(0);
      await rests(line);
      for (const next of [0, 1, 0, 1]) {
        await pull(picture, on * 200);
        await chosen(next);
        await rests(line);
        await expect(picture).toBeInViewport({ ratio: 0.5 });
      }
      await expect(page.getByRole("dialog")).toBeHidden(); // a pull is not a click

      await picture.click();
      const viewer = page.getByRole("dialog");
      const large = viewer.getByRole("listitem").getByRole("button");
      await chosen(1, large);
      for (const next of [0, 1]) {
        await pull(viewer.getByRole("group"), -on * 300);
        await chosen(next, large);
        await rests(viewer.getByRole("group"));
      }
    });

  test("a tab shows the focus mark for the keyboard, not for the mouse", async ({ page }) => {
    await page.goto(`/en/p/${PART}`);
    const mark = (tab: Locator) =>
      tab.evaluate((el) => {
        // A ring of no width is still a list of shadows; only one with a width is seen.
        const ring = /[1-9]\d*px/.test(getComputedStyle(el, "::before").boxShadow);
        return ring || getComputedStyle(el).outlineStyle !== "none";
      });
    await openTab(page, "Specifications");
    const tabs = page.getByRole("tab");
    expect(await mark(tabs.nth(1))).toBe(false);
    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(2)).toBeFocused();
    expect(await mark(tabs.nth(2))).toBe(true);
    await tabs.first().click();
    expect(await mark(tabs.first())).toBe(false);
  });

  for (const width of [320, 390, 768, 1280])
    test(`a strip of twelve pictures scrolls inside itself at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/en/p/${PART}`);
      const group = page.getByRole("group", { name: en.Product.galleryLabel });
      await whenHydrated(group.getByRole("listitem").getByRole("button").first());
      // The drawn catalog has two pictures per product; real ones have up to twelve.
      await group.getByRole("list").evaluate((strip) => {
        while (strip.children.length < 12) strip.append(strip.children[0]!.cloneNode(true));
      });
      const sizes = await page.evaluate(() => ({
        page: document.documentElement.scrollWidth,
        window: document.documentElement.clientWidth,
      }));
      expect(sizes.page).toBeLessThanOrEqual(sizes.window);
      const strip = (await group.getByRole("list").boundingBox())!;
      expect(strip.x + strip.width).toBeLessThanOrEqual(width);
    });

  test("showcase video loads from YouTube only after pressing play", async ({ page }) => {
    const requested: string[] = [];
    page.on("request", (r) => requested.push(r.url()));
    await page.goto(`/en/p/${PART}`);
    await expect(page.locator("iframe")).toHaveCount(0);
    expect(requested.some((u) => u.includes("youtube"))).toBe(false);
    const play = page.getByRole("button", { name: /Play video/ });
    await whenHydrated(play);
    await play.click();
    await expect(page.locator("iframe")).toHaveAttribute(
      "src",
      /^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}/,
    );
  });

  test("a part lists the bundles it is included in", async ({ page }) => {
    await page.goto(`/en/p/${PART}`);
    await expect(page.getByRole("heading", { name: "Included in these bundles" })).toBeVisible();
  });

  test("related products never include the product itself", async ({ page }) => {
    await page.goto(`/en/p/${PART}`);
    const related = page
      .getByRole("region")
      .filter({ has: page.getByRole("heading", { name: "You may also like" }) });
    await expect(related.getByTestId("product-card").first()).toBeVisible();
    await expect(related.getByRole("link", { name: /RTX 5080 Founders Edition/ })).toHaveCount(0);
  });

  test("Arabic: RTL, translated labels, Western digits in the price", async ({ page }) => {
    await page.goto(`/ar/p/${PART}`);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    const tabs = page.getByRole("tab");
    // The first tab stands on the right.
    expect((await tabs.first().boundingBox())!.x).toBeGreaterThan(
      (await tabs.last().boundingBox())!.x,
    );
    await openTab(page, "المواصفات");
    await expect(page.getByTestId("specs-table")).toBeVisible();
    await expect(page.getByRole("button", { name: "أضف إلى السلة", exact: true })).toBeVisible();
    await expect(page.getByTestId("product-price")).toContainText(/\d/);
    await expect(page.getByTestId("product-price")).not.toContainText(/[٠-٩]/);
  });

  test("unknown, malformed and out-of-catalog slugs answer 404", async ({ page }) => {
    for (const slug of ["no-such-product", "Not_A_Slug"]) {
      const res = await page.goto(`/en/p/${slug}`);
      expect(res?.status(), slug).toBe(404);
    }
  });
});

test.describe("bundle page", () => {
  test("shows the parts table with links, a real saving and a verified compatibility badge", async ({
    page,
  }) => {
    await page.goto(`/en/p/${BUNDLE}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Budget Gaming PC");
    const rows = page.getByTestId("bundle-part");
    expect(await rows.count()).toBeGreaterThanOrEqual(5);
    await expect(rows.first().getByRole("link")).toBeVisible();
    await expect(page.getByTestId("bundle-saving")).toContainText("EGP");
    await expect(page.getByTestId("product-savings")).toContainText("You save");
    const badge = page.getByTestId("compat-badge");
    await expect(badge).toHaveAttribute("data-status", /^(ok|notes)$/);
    await expect(badge).not.toContainText("Compatibility problem");
    await expect(page.getByText("At a glance")).toBeVisible();
  });

  test("a part's link opens that part's own page", async ({ page }) => {
    await page.goto(`/en/p/${BUNDLE}`);
    const link = page.getByTestId("bundle-part").first().getByRole("link");
    const name = (await link.textContent())?.trim() ?? "";
    await link.click();
    await expect(page).toHaveURL(/\/en\/p\//);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  });

  test("bundle structured data is a Product too, and the page is indexable", async ({ page }) => {
    await page.goto(`/en/p/${BUNDLE}`);
    expect((await jsonLd(page)).some((b) => b["@type"] === "Product")).toBe(true);
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  });

  test("low bundle stock is shown and the picker is capped by it", async ({ page }) => {
    await page.goto(`/en/p/${SHORT_BUNDLE}`);
    await expect(page.getByTestId("stock-status")).toContainText("Only 2 left");
    await expect(page.getByLabel("Quantity", { exact: true })).toHaveAttribute(
      "aria-valuemax",
      "2",
    );
  });

  test("Arabic bundle page: RTL table and translated compatibility text", async ({ page }) => {
    await page.goto(`/ar/p/${BUNDLE}`);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByTestId("compat-badge")).toContainText(/توافق/);
    await expect(page.getByRole("columnheader", { name: "القطعة" })).toBeVisible();
  });
});
