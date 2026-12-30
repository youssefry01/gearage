import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { minTarget, whenHydrated } from "./helpers";
import { BUNDLE, KEYBOARD, placeOrderAsNewAccount, uniqueEmail } from "./order-ui";
import { advanceOrderForE2E, receiveReturnForE2E, restockForE2E } from "./restock";

// Invoices and credit notes (ADR 0045).
test.beforeAll(async () => {
  await restockForE2E(KEYBOARD);
  await restockForE2E(BUNDLE);
});

const axe = async (page: Page) =>
  (
    await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()
  ).violations.map((v) => v.id);

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

async function delivered(page: Page, baseURL: string, slug: string, quantity = 1) {
  const order = await placeOrderAsNewAccount(page, baseURL, uniqueEmail("invoice"), [
    { slug, quantity },
  ]);
  await advanceOrderForE2E(order.orderId, "DELIVERED");
  await page.goto(`/en/account/orders/${order.orderId}`);
  return order;
}

test.describe("invoices", () => {
  test("a delivered order has a bilingual invoice that prints on its own", async ({
    page,
    baseURL,
  }) => {
    const { orderId, number } = await delivered(page, baseURL!, BUNDLE);
    await page.getByTestId("order-invoice-link").click();
    await expect(page).toHaveURL(new RegExp(`/en/account/orders/${orderId}/invoice$`));
    const doc = page.getByTestId("document");
    await expect(page.getByTestId("document-number")).toHaveText(/^INV-\d{6,}$/);
    await expect(doc).toContainText("Invoice / فاتورة");
    await expect(doc).toContainText("not a tax e-invoice");
    await expect(doc).toContainText("ليس فاتورة ضريبية إلكترونية");
    await expect(doc).toContainText(String(number));
    // A bundle is invoiced part by part.
    expect(await page.getByTestId("document-line").count()).toBeGreaterThan(3);
    await expect(page.getByTestId("document-adjustments")).toHaveCount(0);

    await whenHydrated(page.getByTestId("document-print"));
    await page.evaluate(() => {
      window.print = () => document.body.setAttribute("data-printed", "yes");
    });
    await page.getByTestId("document-print").click();
    await expect(page.locator("body")).toHaveAttribute("data-printed", "yes");

    // Paper is light even from the dark theme, and carries the document alone.
    const screenInk = await doc.evaluate((el) => getComputedStyle(el).color);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("body > header").first()).toBeHidden();
    await expect(page.getByTestId("document-print")).toBeHidden();
    await expect(page.getByTestId("account-nav-orders")).toBeHidden();
    await expect(doc).toBeVisible();
    await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
    expect(await doc.evaluate((el) => getComputedStyle(el).color)).not.toBe(screenInk);
  });

  test("a received return gets a credit note and the invoice shows the new position", async ({
    page,
    baseURL,
  }) => {
    const { orderId } = await delivered(page, baseURL!, KEYBOARD, 2);
    await page.getByTestId("order-return-start").click();
    await whenHydrated(page.getByTestId("return-submit"));
    await page.getByTestId("return-quantity").selectOption("1");
    await page.getByTestId("return-submit").click();
    await expect(page.getByTestId("return-sent")).toBeVisible();
    await expect(page.getByTestId("order-credit-link")).toHaveCount(0);

    await receiveReturnForE2E(orderId);
    await page.goto(`/en/account/orders/${orderId}`);
    await page.getByTestId("order-credit-link").click();
    await expect(page.getByTestId("document-number")).toHaveText(/^CN-\d{6,}$/);
    await expect(page.getByTestId("document")).toContainText("Credit note / إشعار دائن");
    await expect(page.getByTestId("document-line")).toHaveCount(1);
    await expect(page).toHaveTitle(/Credit note/);
    expect(await axe(page)).toEqual([]);

    await page.goto(`/en/account/orders/${orderId}/invoice`);
    await expect(page.getByTestId("document-adjustments")).toContainText("CN-");
    await expect(page.getByTestId("document-net")).toBeVisible();
  });

  test("only the owner, and only after delivery", async ({ page, baseURL, browser }) => {
    // Two people sign up and order.
    test.setTimeout(90_000);
    const { orderId } = await placeOrderAsNewAccount(page, baseURL!, uniqueEmail("undelivered"));
    await page.goto(`/en/account/orders/${orderId}/invoice`);
    await expect(page).toHaveURL(new RegExp(`/en/account/orders/${orderId}$`));
    await expect(page.getByTestId("order-documents")).toHaveCount(0);

    await advanceOrderForE2E(orderId, "DELIVERED");
    const missing = await page.goto(`/en/account/orders/${orderId}/credit-note/999999`);
    expect(missing!.status()).toBe(404);

    const other = await browser.newContext({ baseURL });
    const signedOut = await other.newPage();
    await signedOut.goto(`/en/account/orders/${orderId}/invoice`);
    await expect(signedOut).toHaveURL(/\/en\/login/);
    await other.close();

    const second = await browser.newContext({ baseURL });
    const stranger = await second.newPage();
    await placeOrderAsNewAccount(stranger, baseURL!, uniqueEmail("stranger"));
    const theirs = await stranger.goto(`/en/account/orders/${orderId}/invoice`);
    expect(theirs!.status()).toBe(404);
    await second.close();
  });

  test("the invoice fits every width in both languages and themes", async ({ page, baseURL }) => {
    test.setTimeout(120_000);
    const { orderId } = await delivered(page, baseURL!, BUNDLE);
    for (const locale of ["en", "ar"] as const) {
      for (const theme of ["light", "dark"] as const) {
        // The store's own setting decides the theme (dark by default), not the system's.
        await page.evaluate((t) => localStorage.setItem("theme", t), theme);
        await page.goto(`/${locale}/account/orders/${orderId}/invoice`);
        await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        await expect(page.getByTestId("document")).toBeVisible();
        expect(await axe(page)).toEqual([]);
        for (const width of [320, 390, 768, 1024, 1440, 2560]) {
          await page.setViewportSize({ width, height: 800 });
          expect(await overflow(page)).toBeLessThanOrEqual(0);
          // A long value (the payment method) must not crush its label into a column of single letters.
          const labels = await page
            .getByTestId("document-totals")
            .locator("dt")
            .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width));
          expect(Math.min(...labels)).toBeGreaterThan(80);
          const box = await page.getByTestId("document-print").boundingBox();
          expect(Math.round(box!.height)).toBeGreaterThanOrEqual(await minTarget(page));
        }
      }
    }
  });
});
