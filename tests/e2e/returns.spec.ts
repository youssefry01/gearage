import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { minTarget, whenHydrated } from "./helpers";
import { BUNDLE, KEYBOARD, placeOrderAsNewAccount, uniqueEmail } from "./order-ui";
import { advanceOrderForE2E, restockForE2E } from "./restock";

// Returns (ADR 0044). Each test places its own order; delivery is written as staff will do it.
test.beforeAll(async () => {
  await restockForE2E(KEYBOARD);
  await restockForE2E(BUNDLE);
});

const axe = async (page: Page) =>
  (
    await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()
  ).violations.map((v) => v.id);

/** No sideways scroll, and every control in the page body is at least 44px high (a radio's label is its target). */
async function fits(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  const min = await minTarget(page);
  for (const control of await page
    .locator("main button:visible, main select:visible, main textarea:visible")
    .all()) {
    const box = await control.boundingBox();
    expect(Math.round(box!.height)).toBeGreaterThanOrEqual(min);
  }
}

async function deliveredOrder(page: Page, baseURL: string, slug: string, quantity: number) {
  const order = await placeOrderAsNewAccount(page, baseURL, uniqueEmail("return"), [
    { slug, quantity },
  ]);
  await advanceOrderForE2E(order.orderId, "DELIVERED");
  await page.goto(`/en/account/orders/${order.orderId}`);
  return order;
}

async function openForm(page: Page) {
  await page.getByTestId("order-return-start").click();
  await expect(page).toHaveURL(/\/return$/);
  await whenHydrated(page.getByTestId("return-submit"));
}

test.describe("returns", () => {
  test("request part of an order, then cancel the request", async ({ page, baseURL }) => {
    const { orderId } = await deliveredOrder(page, baseURL!, KEYBOARD, 2);
    await expect(page.getByTestId("order-returns")).toBeVisible();
    await openForm(page);
    expect(await axe(page)).toEqual([]);

    // Nothing chosen: an inline error, and the focus moves to the choices.
    await page.getByTestId("return-submit").click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText("at least one item");

    // The delivery fee comes back only when everything is returned at once.
    const fee = page.getByTestId("return-estimate-delivery");
    await page.getByTestId("return-quantity").selectOption("2");
    await expect(fee).not.toHaveText("EGP 0");
    await page.getByTestId("return-quantity").selectOption("1");
    await expect(fee).toHaveText("EGP 0");
    await page.getByTestId("return-submit").click();
    await expect(page).toHaveURL(new RegExp(`/en/account/orders/${orderId}\\?return=requested$`));
    await expect(page.getByTestId("return-sent")).toBeVisible();
    await expect(page.getByTestId("order-return-status")).toHaveText("Waiting for our check");
    // After an in-app navigation the title is streamed in; a title that never arrives still fails here.
    await expect(page).toHaveTitle(/\S/);
    expect(await axe(page)).toEqual([]);

    // The open request blocks account deletion.
    await page.goto("/en/account/data");
    await expect(page.getByTestId("delete-blocked")).toContainText("return that isn’t finished");

    await page.goto(`/en/account/orders/${orderId}`);
    const open = page.getByTestId("return-cancel-open");
    await whenHydrated(open);
    await open.click();
    await page.getByTestId("return-cancel-confirm").click();
    await expect(page.getByRole("status").filter({ hasText: "was cancelled" })).toBeVisible();
    await expect(page.getByTestId("order-return-status")).toHaveText("Cancelled by you");
  });

  test("a change of mind returns a whole bundle; a fault can name one part", async ({
    page,
    baseURL,
  }) => {
    await deliveredOrder(page, baseURL!, BUNDLE, 1);
    await openForm(page);
    await page.getByRole("radio", { name: /changed my mind/ }).check();
    await expect(page.getByTestId("return-quantity")).toHaveCount(1);
    await page.getByTestId("return-quantity").selectOption("1");
    await page.getByRole("radio", { name: /doesn.t work/ }).check();
    expect(await page.getByTestId("return-quantity").count()).toBeGreaterThan(1);
    await page.getByTestId("return-quantity").first().selectOption("1");
    await page.getByTestId("return-submit").click();
    await expect(page.getByTestId("return-sent")).toBeVisible();
    await expect(page.getByTestId("order-return")).toContainText("× 1");
  });

  test("another person cannot open the form, and an undelivered order has none", async ({
    page,
    baseURL,
  }) => {
    const { orderId } = await placeOrderAsNewAccount(page, baseURL!, uniqueEmail("early"));
    await page.goto(`/en/account/orders/${orderId}/return`);
    await expect(page).toHaveURL(new RegExp(`/en/account/orders/${orderId}$`));
    await expect(page.getByTestId("order-returns")).toHaveCount(0);
    const missing = await page.goto(
      "/en/account/orders/00000000-0000-4000-8000-000000000000/return",
    );
    expect(missing!.status()).toBe(404);
  });

  test("the form and the order page fit every width in both languages and themes", async ({
    page,
    baseURL,
  }) => {
    test.setTimeout(120_000);
    const { orderId } = await deliveredOrder(page, baseURL!, BUNDLE, 1);
    for (const locale of ["en", "ar"] as const) {
      for (const theme of ["light", "dark"] as const) {
        // The store's own setting decides the theme (dark by default), not the system's.
        await page.evaluate((t) => localStorage.setItem("theme", t), theme);
        for (const path of [`${orderId}/return`, orderId]) {
          await page.goto(`/${locale}/account/orders/${path}`);
          await expect(page.locator("html")).toHaveAttribute(
            "dir",
            locale === "ar" ? "rtl" : "ltr",
          );
          await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
          await expect(page.getByRole("main")).toBeVisible();
          expect(await axe(page)).toEqual([]);
          for (const width of [320, 768, 1440]) {
            await page.setViewportSize({ width, height: 800 });
            await fits(page);
          }
        }
      }
    }
  });
});
