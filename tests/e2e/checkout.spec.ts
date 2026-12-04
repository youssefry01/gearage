import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { fillAndSaveAddress } from "./address-ui";
import { seedGuestCart } from "./cart-fixtures";
import { codeFrom, emailsFor, waitForEmail } from "./emails";
import { expect, test } from "./fixtures";
import { whenHydrated } from "./helpers";

// Checkout (M6b-2a, ADR 0034). Every test registers its own throw-away account: an order empties the account's cart
// and uses stock. Orders use the keyboard (50 in stock); one run places about six units.
const PASSWORD = "correct-horse-battery-staple-91";
const KEYBOARD = "redragon-k552-kumara-mechanical-gaming-keyboard-tkl";
let counter = 0;
const unique = (label: string) => `${label}-${Date.now()}-${counter++}@example.test`;

async function registerAndVerify(page: Page, email: string) {
  await page.goto("/en/register");
  await whenHydrated(page.getByRole("button", { name: "Create account" }));
  await page.getByLabel("First name").fill("Mona");
  await page.getByLabel("Last name").fill("Hassan");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Mobile number").fill("010 1234 5678");
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("checkbox", { name: /accept/i }).check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/en\/verify-email$/);
  const code = codeFrom(await waitForEmail(email));
  await whenHydrated(page.getByRole("button", { name: "Verify email" }));
  await page.getByLabel("6-digit code").fill(code);
  await expect(page).toHaveURL(/\/en\/account$/);
}

/** A new account with one keyboard in its cart (a guest cart that merges at sign-in), on the checkout page. */
async function signedInAtCheckout(page: Page, baseURL: string, email: string, locale = "en") {
  await seedGuestCart(page.context(), baseURL, [{ slug: KEYBOARD, quantity: 1 }]);
  await registerAndVerify(page, email);
  // The merge happens after sign-in: wait until the account's cart has the line before opening checkout.
  await page.goto("/en/cart");
  await expect(page.getByTestId("cart-line")).toHaveCount(1);
  await page.goto(`/${locale}/checkout`);
  await expect(page.getByTestId("checkout-items").locator("li")).toHaveCount(1);
}

async function addAddressOnPage(page: Page) {
  const add = page.getByTestId("checkout-add-address");
  await whenHydrated(add);
  await add.click();
  await expect(page.getByTestId("address-form")).toBeVisible();
  await fillAndSaveAddress(page);
  await expect(page.getByTestId("checkout-address-option")).toHaveCount(1);
  await expect(page.getByTestId("checkout-address-option")).toBeChecked();
}

const place = (page: Page) => page.getByTestId("checkout-place-order");

test.describe("checkout", () => {
  test("a guest is sent to sign in, and the cart's checkout link says so", async ({
    page,
    baseURL,
  }) => {
    await page.goto("/en/checkout");
    await expect(page).toHaveURL(/\/en\/login\?next=%2Fcheckout/);
    await seedGuestCart(page.context(), baseURL!, [{ slug: KEYBOARD, quantity: 1 }]);
    await page.goto("/en/cart");
    const link = page.getByTestId("cart-checkout");
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", /\/en\/login\?next=%2Fcheckout/);
  });

  test("an empty cart shows the empty state and nothing can be placed", async ({ page }) => {
    await registerAndVerify(page, unique("empty"));
    await page.goto("/en/checkout");
    await expect(page.getByTestId("checkout-empty")).toBeVisible();
    await expect(place(page)).toHaveCount(0);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });

  test("places a Cash on Delivery order: address, terms, confirmation, email, empty cart", async ({
    page,
    baseURL,
  }) => {
    const email = unique("order");
    await signedInAtCheckout(page, baseURL!, email);

    // No address yet: the page says so and the button is off, with the reason.
    await expect(page.getByTestId("checkout-no-address")).toBeVisible();
    await expect(place(page)).toBeDisabled();
    await addAddressOnPage(page);

    // Delivery is priced for the chosen address and is labelled an estimate until the real zones are confirmed.
    await expect(page.getByTestId("checkout-delivery-fee")).toBeVisible();
    await expect(page.getByTestId("checkout-delivery-eta")).toBeVisible();
    await expect(page.getByTestId("checkout-summary")).toContainText(/estimate/i);

    // Terms are required.
    await expect(place(page)).toBeDisabled();
    await page.getByTestId("checkout-terms").check();
    await expect(place(page)).toBeEnabled();
    const totalShown = (await page.getByTestId("checkout-total").innerText()).trim();

    await place(page).click();
    await expect(page).toHaveURL(/\/en\/checkout\/confirmation\/[0-9a-f-]{36}$/);
    const number = Number((await page.getByTestId("order-number").innerText()).trim());
    expect(number).toBeGreaterThanOrEqual(100001);
    // The order stored what the review showed.
    expect((await page.getByTestId("order-total").innerText()).trim()).toBe(totalShown);
    await expect(page.getByTestId("order-confirmation")).toContainText("Cash on Delivery");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

    // The confirmation email: queued with the order, sent after the response.
    const mail = await waitForEmail(email, 2); // verification code, then the order
    expect(mail.subject).toContain(String(number));
    expect(mail.text).toContain(String(number));
    expect(mail.text).toContain("Nasr City");

    // The cart is empty afterwards, and a reload of the confirmation shows the same order.
    await page.goto("/en/cart");
    await expect(page.getByTestId("cart-empty")).toBeVisible();
    await page.goBack();
    await expect(page.getByTestId("order-number")).toHaveText(String(number));
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });

  test("a price change between review and Place order refuses the order and returns to the cart", async ({
    page,
    baseURL,
  }) => {
    const email = unique("stale");
    await signedInAtCheckout(page, baseURL!, email);
    await addAddressOnPage(page);
    await page.getByTestId("checkout-terms").check();
    await expect(place(page)).toBeEnabled();

    // From now on, while the page is on checkout, the priced cart it sees is 1 piastre too high: the total the
    // shopper "saw" is not the one the server computes.
    await page.route(/\/api\/cart\?/, async (route) => {
      const res = await route.fetch();
      const body = (await res.json()) as {
        totals?: { goodsTotal: number };
        data?: { totals: { goodsTotal: number } };
      };
      const totals = body.data?.totals ?? body.totals;
      if (totals && page.url().includes("/checkout")) totals.goodsTotal += 1;
      await route.fulfill({ response: res, json: body });
    });
    await page.reload();
    await expect(page.getByTestId("checkout-items").locator("li")).toHaveCount(1);
    await page.getByTestId("checkout-terms").check();
    await expect(place(page)).toBeEnabled();
    await place(page).click();

    await expect(page).toHaveURL(/\/en\/cart$/);
    await expect(page.getByTestId("cart-checkout-notice")).toContainText(/no order was placed/i);
    await expect(page.getByTestId("cart-line")).toHaveCount(1);
    // Nothing was ordered: no confirmation email was sent.
    await page.waitForTimeout(500);
    expect((await emailsFor(email)).filter((m) => /order/i.test(m.subject))).toHaveLength(0);
  });

  test("a double click is one order", async ({ page, baseURL }) => {
    const email = unique("double");
    await signedInAtCheckout(page, baseURL!, email);
    await addAddressOnPage(page);
    await page.getByTestId("checkout-terms").check();
    await expect(place(page)).toBeEnabled();
    await place(page).dblclick();
    await expect(page).toHaveURL(/\/en\/checkout\/confirmation\//);
    await waitForEmail(email, 2);
    await page.waitForTimeout(500);
    const orderMails = (await emailsFor(email)).filter((m) => /\d{6}/.test(m.subject));
    expect(orderMails).toHaveLength(1);
  });

  test("works in Arabic: right-to-left, Arabic confirmation and email", async ({
    page,
    baseURL,
  }) => {
    const email = unique("arabic");
    await signedInAtCheckout(page, baseURL!, email, "en");
    await addAddressOnPage(page);
    await page.goto("/ar/checkout");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1, name: "إتمام الطلب" })).toBeVisible();
    await expect(page.getByTestId("checkout-address-option")).toBeChecked();
    await page.getByTestId("checkout-terms").check();
    await expect(place(page)).toBeEnabled();
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
    await place(page).click();
    await expect(page).toHaveURL(/\/ar\/checkout\/confirmation\//);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("تم استلام طلبك");
    const mail = await waitForEmail(email, 2);
    expect(mail.html).toContain('dir="rtl"');
    expect(mail.subject).toMatch(/\d{6}/);
  });

  test("another account cannot open someone else's confirmation", async ({
    page,
    baseURL,
    browser,
  }) => {
    await signedInAtCheckout(page, baseURL!, unique("owner"));
    await addAddressOnPage(page);
    await page.getByTestId("checkout-terms").check();
    await place(page).click();
    await expect(page).toHaveURL(/\/en\/checkout\/confirmation\//);
    const url = page.url();

    const other = await browser.newContext({ baseURL });
    const consent = encodeURIComponent(JSON.stringify({ v: 1, analytics: false, ts: 1 }));
    await other.addCookies([{ name: "consent", value: consent, url: baseURL! }]);
    const otherPage = await other.newPage();
    await registerAndVerify(otherPage, unique("intruder"));
    const res = await otherPage.goto(url);
    expect(res?.status()).toBe(404);
    // A signed-out visitor is sent to sign in instead, and told nothing about the order.
    const anon = await browser.newContext({ baseURL });
    const anonPage = await anon.newPage();
    await anonPage.goto(url);
    await expect(anonPage).toHaveURL(/\/en\/login\?next=/);
    await other.close();
    await anon.close();
  });
});
