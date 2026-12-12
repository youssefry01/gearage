import { expect, type Page } from "@playwright/test";
import { fillAndSaveAddress } from "./address-ui";
import { seedGuestCart, type SeedLine } from "./cart-fixtures";
import { codeFrom, waitForEmail } from "./emails";
import { whenHydrated } from "./helpers";

/** Shared by the order-history specs: a throw-away verified account that has placed a real Cash on Delivery order. */
export const PASSWORD = "correct-horse-battery-staple-91";
export const KEYBOARD = "redragon-k552-kumara-mechanical-gaming-keyboard-tkl";
export const BUNDLE = "budget-gaming-pc-ryzen-5-5600-rtx-4060";
let counter = 0;
export const uniqueEmail = (label: string) => `${label}-${Date.now()}-${counter++}@example.test`;

export async function registerAndVerify(page: Page, email: string): Promise<void> {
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

/**
 * Registers, puts `lines` in the cart, adds the Cairo address and places the order through the real checkout page.
 * Returns the order's number and id (read from the confirmation URL). The page ends on the confirmation page.
 */
export async function placeOrderAsNewAccount(
  page: Page,
  baseURL: string,
  email: string,
  lines: readonly SeedLine[] = [{ slug: KEYBOARD, quantity: 1 }],
): Promise<{ number: number; orderId: string }> {
  await seedGuestCart(page.context(), baseURL, lines);
  await registerAndVerify(page, email);
  await page.goto("/en/cart");
  await expect(page.getByTestId("cart-line")).toHaveCount(lines.length);
  await page.goto("/en/checkout");
  const add = page.getByTestId("checkout-add-address");
  await whenHydrated(add);
  await add.click();
  await expect(page.getByTestId("address-form")).toBeVisible();
  await fillAndSaveAddress(page);
  await expect(page.getByTestId("checkout-address-option")).toBeChecked();
  await page.getByTestId("checkout-terms").check();
  const place = page.getByTestId("checkout-place-order");
  await expect(place).toBeEnabled();
  await place.click();
  await expect(page).toHaveURL(/\/en\/checkout\/confirmation\/[0-9a-f-]{36}$/);
  const orderId = /confirmation\/([0-9a-f-]{36})$/.exec(page.url())![1]!;
  const number = Number((await page.getByTestId("order-number").innerText()).trim());
  return { number, orderId };
}

/**
 * Registers, fills the cart, saves the Cairo address and leaves the page ON the checkout of `locale` with the address
 * selected and the terms ticked, ready to choose a payment method and place (M7a-2). The address is added on the English
 * page (the form's labels are the same helper everywhere) and the checkout is then opened in the wanted language.
 */
export async function reachCheckoutReady(
  page: Page,
  baseURL: string,
  email: string,
  locale: "en" | "ar" = "en",
  lines: readonly SeedLine[] = [{ slug: KEYBOARD, quantity: 1 }],
): Promise<void> {
  await seedGuestCart(page.context(), baseURL, lines);
  await registerAndVerify(page, email);
  await page.goto("/en/cart");
  await expect(page.getByTestId("cart-line")).toHaveCount(lines.length);
  await page.goto("/en/checkout");
  const add = page.getByTestId("checkout-add-address");
  await whenHydrated(add);
  await add.click();
  await expect(page.getByTestId("address-form")).toBeVisible();
  await fillAndSaveAddress(page);
  await expect(page.getByTestId("checkout-address-option")).toBeChecked();
  if (locale !== "en") {
    await page.goto(`/${locale}/checkout`);
    await expect(page.getByTestId("checkout-items").locator("li")).toHaveCount(lines.length);
    await expect(page.getByTestId("checkout-address-option")).toBeChecked();
  }
  await page.getByTestId("checkout-terms").check();
  await expect(page.getByTestId("checkout-place-order")).toBeEnabled();
}

/** Chooses card, places the order and returns the ids from the stand-in gateway page it lands on. */
export async function placeCardOrderReady(
  page: Page,
  locale: "en" | "ar" = "en",
): Promise<{ orderId: string; paymentId: string; number: number }> {
  await page.getByTestId("checkout-method-card").check();
  await page.getByTestId("checkout-place-order").click();
  await expect(page).toHaveURL(new RegExp(`/${locale}/checkout/mock-gateway/[0-9a-f-]{36}$`));
  const paymentId = /mock-gateway\/([0-9a-f-]{36})$/.exec(page.url())![1]!;
  const back = await page.getByTestId("mock-back").getAttribute("href");
  const orderId = /payment-return\/([0-9a-f-]{36})$/.exec(back ?? "")![1]!;
  const number = Number((await page.getByTestId("mock-order-number").innerText()).trim());
  return { orderId, paymentId, number };
}
