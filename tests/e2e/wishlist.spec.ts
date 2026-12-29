import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import ar from "../../messages/ar.json";
import en from "../../messages/en.json";
import { expect, test } from "./fixtures";
import { whenHydrated } from "./helpers";
import { registerAndVerify, uniqueEmail } from "./order-ui";
import { SOLD_OUT_SLUG } from "./wishlist-seed";

// Wishlist and back-in-stock alerts (ADR 0042). Every test registers its own throw-away account (the saved list
// is per account and these tests change it). The rules (limits, idempotence, ownership, the job and its daily slot) are
// proven against real PostgreSQL in tests/db; here the same behaviour is seen through the pages, in both languages.
const axe = async (page: Page) =>
  (
    await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()
  ).violations.map((v) => v.id);

const TEXT = { en: en.Wishlist, ar: ar.Wishlist } as const;
const NOTES = { en: en.Account.notifications, ar: ar.Account.notifications } as const;
const LISTING = "/c/components/graphics-cards";
// A different product from the first listing card (the 5080), so the two saves are two list entries.
const IN_STOCK_PRODUCT = "/p/budget-gaming-pc-ryzen-5-5600-rtx-4060";
const SOLD_OUT = `/p/${SOLD_OUT_SLUG}`;

const firstHeart = (page: Page) =>
  page.getByTestId("product-card").first().getByTestId("wishlist-toggle");

test.describe("guests", () => {
  test("a guest who presses a heart or the alert button is sent to sign in and back", async ({
    page,
  }) => {
    await page.goto(`/en${LISTING}`);
    const heart = firstHeart(page);
    await whenHydrated(heart);
    await heart.click();
    await expect(page).toHaveURL(new RegExp(`/en/login\\?next=${encodeURIComponent(LISTING)}`));

    await page.goto(`/en${SOLD_OUT}`);
    const ask = page.getByTestId("stock-alert-ask");
    await whenHydrated(ask);
    await ask.click();
    await expect(page).toHaveURL(new RegExp(`/en/login\\?next=${encodeURIComponent(SOLD_OUT)}`));
  });

  test("/wishlist is a plain page for a guest, and its sign-in button leads back to the list", async ({
    page,
  }) => {
    const res = await page.goto("/en/wishlist");
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.Wishlist.title);
    await page.locator("main").getByRole("link", { name: en.Wishlist.signIn }).click();
    await expect(page).toHaveURL(/\/en\/login\?next=%2Faccount%2Fwishlist/);
    await page.goto("/en/account/wishlist");
    await expect(page).toHaveURL(/\/en\/login\?next=%2Faccount%2Fwishlist/);
  });

  test("the saved-state endpoint tells a guest nothing and is never cached", async ({
    request,
  }) => {
    const res = await request.get("/api/account/saved");
    expect(res.status()).toBe(200);
    expect(res.headers()["cache-control"]).toContain("no-store");
    const body = (await res.json()) as { data?: unknown } & Record<string, unknown>;
    expect(body.data ?? body).toMatchObject({ signedIn: false, wishlist: [], alerts: [] });
  });
});

for (const locale of ["en", "ar"] as const) {
  test.describe(`signed in (${locale})`, () => {
    test(`${locale}: save from a card and the product page, see the list, remove, empty state`, async ({
      page,
    }) => {
      const t = TEXT[locale];
      await registerAndVerify(page, uniqueEmail(`wish-${locale}`));

      // From a listing card: the heart is a toggle button and keeps its state after a reload.
      await page.goto(`/${locale}${LISTING}`);
      const heart = firstHeart(page);
      await whenHydrated(heart);
      await expect(heart).toHaveAttribute("aria-pressed", "false");
      const moves = () => heart.locator("svg").evaluate((el) => getComputedStyle(el).animationName);
      expect(await moves()).toBe("none");
      await heart.click();
      await expect(heart).toHaveAttribute("aria-pressed", "true");
      expect(await moves()).toBe("heart-on");
      await page.reload();
      await expect(firstHeart(page)).toHaveAttribute("aria-pressed", "true");
      expect(await moves()).toBe("none"); // it answers a press, not a page load

      // From a product page: the text button says what it will do, then what it did.
      await page.goto(`/${locale}${IN_STOCK_PRODUCT}`);
      const full = page.getByTestId("wishlist-toggle-full");
      await whenHydrated(full);
      await expect(full).toHaveText(t.saveText);
      await expect(page.getByTestId("stock-alert")).toHaveCount(0); // in stock: no alert to ask for
      await full.click();
      await expect(full).toHaveText(t.savedText);
      await expect(page.getByRole("status").filter({ hasText: t.added })).toBeVisible();

      // The header's heart leads to the list, which shows both and passes axe in this language.
      await page.goto(`/${locale}`);
      await page.locator('header a[href$="/wishlist"]').first().click();
      await expect(page).toHaveURL(new RegExp(`/${locale}/account/wishlist$`));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.title);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
      if (locale === "ar") await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      await expect(page.getByTestId("wishlist-item")).toHaveCount(2);
      await expect(page.getByTestId("wishlist-toggle")).toHaveCount(0); // Remove replaces the heart here
      expect(await axe(page)).toEqual([]);

      // Remove both: announced, focus moves to the summary, then the empty state.
      const remove = page.getByTestId("wishlist-remove").first();
      await whenHydrated(remove);
      await remove.click();
      await expect(page.getByTestId("wishlist-item")).toHaveCount(1);
      await expect(page.getByTestId("wishlist-live")).toHaveText(t.removed);
      await expect(page.getByTestId("wishlist-summary")).toBeFocused();
      await page.getByTestId("wishlist-remove").first().click();
      await expect(page.getByTestId("wishlist-empty")).toBeVisible();
      expect(await axe(page)).toEqual([]);
    });

    test(`${locale}: ask for an alert on a sold-out product, see it under Notifications, cancel it`, async ({
      page,
    }) => {
      const t = TEXT[locale];
      const n = NOTES[locale];
      await registerAndVerify(page, uniqueEmail(`alert-${locale}`));

      await page.goto(`/${locale}${SOLD_OUT}`);
      const ask = page.getByTestId("stock-alert-ask");
      await whenHydrated(ask);
      await expect(ask).toHaveText(t.alertAsk);
      await ask.click();
      await expect(page.getByTestId("stock-alert-set")).toHaveText(t.alertSet);
      await expect(page.getByRole("status").filter({ hasText: t.alertAdded })).toBeVisible();
      await page.reload();
      await expect(page.getByTestId("stock-alert-set")).toBeVisible();

      await page.goto(`/${locale}/account/notifications`);
      await expect(page.getByRole("heading", { name: n.alertsHeading })).toBeVisible();
      const items = page.getByTestId("alert-item");
      await expect(items).toHaveCount(1);
      await expect(items.first()).toContainText(n.alertWaiting);
      expect(await axe(page)).toEqual([]);

      const cancel = page.getByTestId("alert-cancel");
      await whenHydrated(cancel);
      await cancel.click();
      await expect(page.getByTestId("alerts-empty")).toBeVisible();
      await expect(page.getByRole("status").filter({ hasText: n.alertCancelled })).toBeVisible();

      // Back on the product page it can be asked for again, and cancelled from there.
      await page.goto(`/${locale}${SOLD_OUT}`);
      await expect(page.getByTestId("stock-alert-ask")).toBeVisible();
      await page.getByTestId("stock-alert-ask").click();
      await expect(page.getByTestId("stock-alert-set")).toBeVisible();
      // The note shows at once (optimistic); the Cancel button is disabled until the server has answered.
      await expect(page.getByRole("status").filter({ hasText: t.alertAdded })).toBeVisible();
      await expect(page.getByTestId("stock-alert-set")).toBeFocused();
      await page.getByTestId("stock-alert-cancel").click();
      await expect(page.getByTestId("stock-alert-ask")).toBeVisible();
      await expect(page.getByTestId("stock-alert-ask")).toBeFocused();
      await expect(page.getByRole("status").filter({ hasText: t.alertRemoved })).toBeVisible();
    });
  });
}

test("another account never sees the first one's saved products or alerts", async ({ page }) => {
  await registerAndVerify(page, uniqueEmail("wish-owner"));
  await page.goto(`/en${SOLD_OUT}`);
  const save = page.getByTestId("wishlist-toggle-full");
  await whenHydrated(save);
  await save.click();
  await expect(save).toHaveText(en.Wishlist.savedText);
  await page.getByTestId("stock-alert-ask").click();
  await expect(page.getByTestId("stock-alert-set")).toBeVisible();

  await page.context().clearCookies();
  await registerAndVerify(page, uniqueEmail("wish-other"));
  await page.goto(`/en${SOLD_OUT}`);
  await whenHydrated(page.getByTestId("wishlist-toggle-full"));
  await expect(page.getByTestId("wishlist-toggle-full")).toHaveText(en.Wishlist.saveText);
  await expect(page.getByTestId("stock-alert-ask")).toBeVisible();
  await page.goto("/en/account/wishlist");
  await expect(page.getByTestId("wishlist-empty")).toBeVisible();
  await page.goto("/en/account/notifications");
  await expect(page.getByTestId("alerts-empty")).toBeVisible();
});
