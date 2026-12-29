import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { remPx, whenHydrated } from "./helpers";

// Needs the seeded catalog. Issue 124: the catalog filter rail and the product gallery stick 1rem below the REAL header
// (the --header-sticky-h variable), not at a fixed offset. Same measurement as the account side menu test.

const WIDTHS = [1024, 1280, 1440] as const;

async function expectStuckBelowHeader(page: Page, selector: string, label: string) {
  await page.evaluate(() => window.scrollTo(0, 500));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  const rem = await remPx(page);
  const { headerBottom, top } = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) throw new Error(`missing ${sel}`);
    return {
      headerBottom: document.querySelector("header")!.getBoundingClientRect().bottom,
      top: el.getBoundingClientRect().top,
    };
  }, selector);
  expect(Math.abs(top - (headerBottom + rem)), label).toBeLessThanOrEqual(1);
}

for (const locale of ["en", "ar"] as const) {
  test.describe(`sticky offsets (${locale})`, () => {
    for (const width of WIDTHS) {
      test(`the catalog rail sticks 1rem below the real header at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(`/${locale}/c/components/cpus`);
        const rail = page.locator("aside[aria-labelledby='filters-heading']");
        await expect(rail).toBeVisible();
        await whenHydrated(page.getByTestId("product-card").first());
        await expect
          .poll(() =>
            page.evaluate(() =>
              document.documentElement.style.getPropertyValue("--header-sticky-h"),
            ),
          )
          .toMatch(/^\d+px$/);
        await expectStuckBelowHeader(
          page,
          "aside[aria-labelledby='filters-heading']",
          `rail ${width}px`,
        );
        // It never grows taller than the space left under the header.
        const fits = await page.evaluate(() => {
          const r = document
            .querySelector("aside[aria-labelledby='filters-heading']")!
            .getBoundingClientRect();
          return r.bottom <= window.innerHeight + 1;
        });
        expect(fits, `rail fits the viewport at ${width}px`).toBe(true);
      });

      test(`the product gallery sticks 1rem below the real header at ${width}px`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(`/${locale}/c/components/cpus`);
        // Go to the product URL directly: a client-side navigation resets the scroll position after the click,
        // which raced the scroll below.
        const href = await page
          .getByTestId("product-card")
          .first()
          .getByRole("link")
          .first()
          .getAttribute("href");
        expect(href).toMatch(/\/p\//);
        await page.goto(href!);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await whenHydrated(page.getByRole("heading", { level: 1 }));
        await expect
          .poll(() =>
            page.evaluate(() =>
              document.documentElement.style.getPropertyValue("--header-sticky-h"),
            ),
          )
          .toMatch(/^\d+px$/);
        // The gallery's wrapper is the sticky element. Whether it visibly sticks depends on the info column being taller
        // than the gallery (it is not at every width for every product), so the test checks the OFFSET it sticks at
        // (its resolved `top`) and that it never slides under the header while scrolling.
        const selector = "main .lg\\:sticky";
        const { top, headerBottom } = await page.evaluate((sel) => {
          const el = document.querySelector(sel);
          if (!el) throw new Error(`missing ${sel}`);
          return {
            top: parseFloat(getComputedStyle(el).top),
            headerBottom: document.querySelector("header")!.getBoundingClientRect().bottom,
          };
        }, selector);
        // Unscrolled, the header's top bar is still in view, so measure against the variable, which is what the CSS uses.
        const variable = await page.evaluate(() =>
          parseFloat(document.documentElement.style.getPropertyValue("--header-sticky-h")),
        );
        expect(
          Math.abs(top - (variable + (await remPx(page)))),
          `gallery top ${width}px`,
        ).toBeLessThanOrEqual(1);
        await page.evaluate(() => window.scrollTo(0, 400));
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
        const stuckHeaderBottom = await page.evaluate(
          () => document.querySelector("header")!.getBoundingClientRect().bottom,
        );
        expect(
          Math.abs(stuckHeaderBottom - variable),
          `variable = stuck header ${width}px`,
        ).toBeLessThanOrEqual(1);
        expect(headerBottom).toBeGreaterThan(0);
      });
    }
  });
}
