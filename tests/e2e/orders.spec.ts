import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { waitForEmail } from "./emails";
import { expect, test } from "./fixtures";
import {
  BUNDLE,
  KEYBOARD,
  placeOrderAsNewAccount,
  registerAndVerify,
  uniqueEmail,
} from "./order-ui";
import { advanceOrderForE2E, cloneOrderForE2E, restockForE2E } from "./restock";

// Order history, order detail and cancel (M6b-2b, ADR 0035). Every test registers its own throw-away account, because
// an order is permanent and a cancel changes it. Stock for the two products used is topped up once per file.
test.beforeAll(async () => {
  await restockForE2E(KEYBOARD);
  await restockForE2E(BUNDLE);
});

const axe = async (page: Page) =>
  (
    await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()
  ).violations.map((v) => v.id);

test.describe("order history", () => {
  test("a guest is sent to sign in for the list and for an order page", async ({ page }) => {
    await page.goto("/en/account/orders");
    await expect(page).toHaveURL(/\/en\/login/);
    await page.goto("/en/account/orders/00000000-0000-4000-8000-000000000000");
    await expect(page).toHaveURL(/\/en\/login/);
  });

  test("a new account sees an empty list with a way to start shopping, and Orders is in the account menu", async ({
    page,
  }) => {
    await registerAndVerify(page, uniqueEmail("empty"));
    await expect(page.getByTestId("account-nav-orders")).toBeVisible();
    await page.getByTestId("account-nav-orders").click();
    await expect(page).toHaveURL(/\/en\/account\/orders$/);
    await expect(page.getByTestId("account-nav-orders")).toHaveAttribute("aria-current", "page");
    await expect(page.getByTestId("orders-empty")).toBeVisible();
    await expect(page.getByRole("link", { name: "Start shopping" })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    expect(await axe(page)).toEqual([]);
  });

  test("a placed order shows in the list and on its page with parts, totals and a timeline; cancelling it works", async ({
    page,
    baseURL,
  }) => {
    const email = uniqueEmail("history");
    const { number, orderId } = await placeOrderAsNewAccount(page, baseURL!, email, [
      { slug: KEYBOARD, quantity: 1 },
      { slug: BUNDLE, quantity: 1 },
    ]);
    const confirmedTotal = (await page.getByTestId("order-total").innerText()).trim();

    // The confirmation page now links to the history.
    await page.getByTestId("order-my-orders").click();
    await expect(page).toHaveURL(/\/en\/account\/orders$/);
    await expect(page.getByTestId("order-card")).toHaveCount(1);
    const card = page.getByTestId("order-card");
    await expect(card).toContainText(`Order ${number}`);
    await expect(card).toContainText("Received");
    await expect(card).toContainText("2 items");
    await expect(card).toContainText("1 other product");
    await expect(card).toContainText(confirmedTotal);
    await expect(page.getByTestId("orders-count")).toHaveText("1 order");

    // The whole card is one link to the order.
    await page.getByTestId("order-link").click();
    await expect(page).toHaveURL(new RegExp(`/en/account/orders/${orderId}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Order ${number}`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.getByTestId("order-status")).toHaveText("Received");
    await expect(page.getByTestId("order-total")).toHaveText(confirmedTotal);
    await expect(page.getByTestId("order-item")).toHaveCount(2);
    // The bundle is ONE line with its parts listed under it; the plain part has none.
    await expect(page.getByTestId("order-item-parts")).toHaveCount(1);
    expect(await page.getByTestId("order-item-parts").locator("li").count()).toBeGreaterThanOrEqual(
      2,
    );
    await expect(page.getByTestId("order-tracking")).toHaveCount(0);

    // Timeline: received is the current step, the rest has not happened yet.
    const steps = page.getByTestId("order-timeline").locator("li");
    await expect(steps).toHaveCount(5);
    await expect(steps.first()).toHaveAttribute("data-state", "current");
    await expect(steps.first()).toHaveAttribute("aria-current", "step");
    await expect(steps.nth(1)).toHaveAttribute("data-state", "upcoming");
    expect(await axe(page)).toEqual([]);

    // Cancel: the question has the safe choice focused; keeping returns to the button; confirming cancels.
    await page.getByTestId("order-cancel-open").click();
    await expect(page.getByTestId("order-cancel-keep")).toBeFocused();
    await page.getByTestId("order-cancel-keep").click();
    await expect(page.getByTestId("order-cancel-open")).toBeFocused();
    await expect(page.getByTestId("order-status")).toHaveText("Received");
    await page.getByTestId("order-cancel-open").click();
    await page.getByTestId("order-cancel-confirm").click();
    await expect(page.getByTestId("order-status")).toHaveText("Cancelled");
    await expect(page.getByTestId("order-cancel-notice")).toHaveText("Your order was cancelled.");
    await expect(page.getByTestId("order-cancel-open")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    // The shopper is told by email (M8a-2a): the newest message is the cancellation, with the number and a link to the order.
    const mail = await waitForEmail(email, 3); // verification code, order placed, order cancelled
    expect(mail.subject).toContain(String(number));
    expect(mail.subject).toMatch(/cancelled/i);
    expect(mail.text).toContain("As you asked");
    expect(mail.text).toContain(`/account/orders/${orderId}`);
    // The timeline stops at the cancellation instead of promising a delivery.
    await expect(page.getByTestId("order-timeline").locator("li")).toHaveCount(2);
    await expect(page.getByTestId("order-timeline").locator("li").last()).toHaveAttribute(
      "data-state",
      "stopped",
    );
    expect(await axe(page)).toEqual([]);

    // The list agrees, and a reload shows the same.
    await page.getByTestId("order-back").click();
    await expect(page.getByTestId("order-card")).toContainText("Cancelled");
  });

  test("if the shop confirms the order while the question is open, cancelling says so calmly and shows the real state", async ({
    page,
    baseURL,
  }) => {
    const { orderId } = await placeOrderAsNewAccount(page, baseURL!, uniqueEmail("race"));
    await page.goto(`/en/account/orders/${orderId}`);
    await page.getByTestId("order-cancel-open").click();
    await advanceOrderForE2E(orderId, "CONFIRMED");
    await page.getByTestId("order-cancel-confirm").click();
    await expect(page.getByTestId("order-cancel-notice")).toContainText("can't be cancelled here");
    await expect(page.getByTestId("order-status")).toHaveText("Confirmed");
    await expect(page.getByTestId("order-cancel-open")).toHaveCount(0);
    await expect(page.getByTestId("order-cancel-confirm")).toHaveCount(0);
    await expect(page.getByTestId("order-timeline").locator("li").nth(1)).toHaveAttribute(
      "data-state",
      "current",
    );
  });

  test("a shipped order shows its tracking, has no cancel button and no apology about it", async ({
    page,
    baseURL,
  }) => {
    const { orderId } = await placeOrderAsNewAccount(page, baseURL!, uniqueEmail("ship"));
    await advanceOrderForE2E(orderId, "CONFIRMED");
    await page.goto(`/en/account/orders/${orderId}`);
    // Confirmed: being prepared, so the page explains why there is no button.
    await expect(page.getByTestId("order-cancel-open")).toHaveCount(0);
    await expect(page.getByTestId("order-cancel-locked")).toBeVisible();
    await advanceOrderForE2E(orderId, "PACKED");
    await advanceOrderForE2E(orderId, "SHIPPED", { carrier: "Bosta", number: "BO-123456" });
    await page.reload();
    await expect(page.getByTestId("order-status")).toHaveText("Shipped");
    await expect(page.getByTestId("order-tracking")).toContainText("BO-123456");
    await expect(page.getByTestId("order-tracking")).toContainText("Bosta");
    await expect(page.getByTestId("order-cancel-open")).toHaveCount(0);
    await expect(page.getByTestId("order-cancel-locked")).toHaveCount(0);
    const steps = page.getByTestId("order-timeline").locator("li");
    await expect(steps.nth(3)).toHaveAttribute("data-state", "current");
    await expect(steps.nth(2)).toHaveAttribute("data-state", "done");
    await expect(steps.nth(4)).toHaveAttribute("data-state", "upcoming");
    expect(await axe(page)).toEqual([]);
  });

  test("someone else's order and an unknown id are the same 404", async ({
    page,
    baseURL,
    browser,
  }) => {
    const { orderId } = await placeOrderAsNewAccount(page, baseURL!, uniqueEmail("owner"));
    const other = await browser.newContext({ baseURL });
    const otherPage = await other.newPage();
    await registerAndVerify(otherPage, uniqueEmail("stranger"));
    const theirs = await otherPage.goto(`/en/account/orders/${orderId}`);
    expect(theirs?.status()).toBe(404);
    const unknown = await otherPage.goto("/en/account/orders/00000000-0000-4000-8000-000000000000");
    expect(unknown?.status()).toBe(404);
    const notAnId = await otherPage.goto("/en/account/orders/not-an-id");
    expect(notAnId?.status()).toBe(404);
    await expect(otherPage.getByText(orderId)).toHaveCount(0);
    await other.close();
  });

  test("more than ten orders are numbered pages; a page past the end goes to the last one", async ({
    page,
    baseURL,
  }) => {
    const { orderId } = await placeOrderAsNewAccount(page, baseURL!, uniqueEmail("pages"));
    await cloneOrderForE2E(orderId, 11);
    await page.goto("/en/account/orders");
    await expect(page.getByTestId("orders-count")).toHaveText("12 orders");
    await expect(page.getByTestId("order-card")).toHaveCount(10);
    const nav = page.getByRole("navigation", { name: "Pagination" });
    await expect(nav.locator('[aria-current="page"]')).toContainText("1");
    expect(await axe(page)).toEqual([]);
    await nav.getByRole("link", { name: "Go to page 2" }).click();
    await expect(page).toHaveURL(/\/en\/account\/orders\?page=2$/);
    await expect(page.getByTestId("order-card")).toHaveCount(2);
    await expect(page.getByTestId("order-card").last()).toContainText("Received");
    // A stale or typed page number never shows an empty list; nonsense is page 1.
    await page.goto("/en/account/orders?page=99");
    await expect(page).toHaveURL(/\/en\/account\/orders\?page=2$/);
    await page.goto("/en/account/orders?page=abc");
    await expect(page.getByTestId("order-card")).toHaveCount(10);
  });

  test("Arabic: the list and the order page are right-to-left, translated and accessible", async ({
    page,
    baseURL,
  }) => {
    const { orderId, number } = await placeOrderAsNewAccount(
      page,
      baseURL!,
      uniqueEmail("arabic"),
      [
        { slug: KEYBOARD, quantity: 1 },
        { slug: BUNDLE, quantity: 1 },
      ],
    );
    await page.goto("/ar/account/orders");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByTestId("order-card")).toContainText("تم الاستلام");
    expect(await axe(page)).toEqual([]);
    await page.goto(`/ar/account/orders/${orderId}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(String(number));
    await expect(page.getByTestId("order-status")).toHaveText("تم الاستلام");
    await expect(page.getByTestId("order-cancel-open")).toHaveText("إلغاء الطلب");
    expect(await axe(page)).toEqual([]);
    // The question and its safe default work in Arabic too.
    await page.getByTestId("order-cancel-open").click();
    await expect(page.getByTestId("order-cancel-keep")).toBeFocused();
    expect(await axe(page)).toEqual([]);
  });
});
