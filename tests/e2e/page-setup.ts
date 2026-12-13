import { expect, type BrowserContext, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { AUTH_STATE_FILE, MATRIX_ORDER_FILE } from "./e2e-env";
import { seedGuestCart } from "./cart-fixtures";
import { addPendingVerification } from "./pending-cookie";
import {
  CARD_ORDER_DETAIL_PAGE,
  FILLED_CART_PAGES,
  MOCK_GATEWAY_PAGE,
  MY_REVIEWS_PAGE,
  PAYMENT_RETURN_PAGE,
  FILLED_CART_PROMO_BAD_PAGE,
  FILLED_CART_PROMO_PAGE,
  FILLED_CHECKOUT_PAGE,
  ORDER_DETAIL_PAGE,
  SIGNED_IN_PAGES,
  STATUS_PAGE,
  VERIFY_PAGE,
} from "./viewports";

/** The path to open for a matrix entry: the order detail placeholder becomes the matrix account's real order. */
export async function resolvePagePath(path: string): Promise<string> {
  if (
    path !== ORDER_DETAIL_PAGE &&
    path !== CARD_ORDER_DETAIL_PAGE &&
    path !== PAYMENT_RETURN_PAGE &&
    path !== MOCK_GATEWAY_PAGE
  )
    return path;
  const ids = JSON.parse(await readFile(MATRIX_ORDER_FILE, "utf8")) as {
    orderId: string;
    cardOrderId: string;
    cardPaymentId: string;
  };
  if (path === ORDER_DETAIL_PAGE) return `/account/orders/${ids.orderId}`;
  if (path === CARD_ORDER_DETAIL_PAGE) return `/account/orders/${ids.cardOrderId}`;
  if (path === PAYMENT_RETURN_PAGE) return `/checkout/payment-return/${ids.cardOrderId}`;
  return `/checkout/mock-gateway/${ids.cardPaymentId}`;
}

/** Gives a context what a page in the matrices needs: the pending-verification cookie, or a signed-in session. */
export async function preparePage(
  context: BrowserContext,
  baseURL: string,
  path: string,
): Promise<void> {
  if (path === VERIFY_PAGE) await addPendingVerification(context, baseURL);
  // A cart page with every kind of line on it (ok, reduced with a price note, bundle, out of stock), as a guest.
  if (FILLED_CART_PAGES.includes(path)) {
    await seedGuestCart(context, baseURL, [
      { slug: "nvidia-geforce-rtx-5080-founders-edition-16gb", quantity: 10, seenPrice: 1 },
      { slug: "budget-gaming-pc-ryzen-5-5600-rtx-4060", quantity: 1, seenPrice: "current" },
      { slug: "asus-dual-geforce-rtx-4060-oc-edition-8gb", quantity: 2 },
      { slug: "intel-arc-b580-limited-edition-12gb", quantity: 1 },
    ]);
  }
  // The checkout page: two purchasable lines in the guest cart; signing in merges them into the matrix account's cart.
  if (path === FILLED_CHECKOUT_PAGE) {
    await seedGuestCart(context, baseURL, [
      { slug: "redragon-k552-kumara-mechanical-gaming-keyboard-tkl", quantity: 1 },
      { slug: "asus-dual-geforce-rtx-4060-oc-edition-8gb", quantity: 1 },
    ]);
  }
  // A code in the browser before the first script runs: a good sample code, or one the server will refuse.
  const code =
    path === FILLED_CART_PROMO_PAGE
      ? "SAVE200"
      : path === FILLED_CART_PROMO_BAD_PAGE
        ? "NOPE404"
        : null;
  if (code) await seedPromoCode(context, code);
  if ((SIGNED_IN_PAGES as readonly string[]).includes(path.split("?")[0]!)) {
    const state = JSON.parse(await readFile(AUTH_STATE_FILE, "utf8")) as {
      cookies: Parameters<BrowserContext["addCookies"]>[0];
    };
    await context.addCookies(state.cookies);
  }
}

/** Puts a promo code in localStorage (`cart.promo`) before the first page script runs. */
export async function seedPromoCode(context: BrowserContext, code: string): Promise<void> {
  await context.addInitScript((value) => {
    try {
      if (!localStorage.getItem("cart.promo"))
        localStorage.setItem("cart.promo", JSON.stringify({ state: { code: value }, version: 1 }));
    } catch {
      // storage unavailable: the test will say so
    }
  }, code);
}

/**
 * Waits until the page shows the content its matrix entry is about. The filled cart is drawn after a client fetch, so
 * measuring right after `load` can look at an empty skeleton and pass without testing anything (this raced on a fast
 * run and hid two real undersized links). Other pages render on the server and need no wait.
 */
export async function waitForPageContent(page: Page, path: string): Promise<void> {
  if (path === ORDER_DETAIL_PAGE) {
    // Server-rendered, but the heading is the cheap proof the real order (not a 404) is on screen before measuring.
    await expect(page.getByTestId("order-timeline")).toBeVisible();
    await expect(page.getByTestId("order-item").first()).toBeVisible();
    return;
  }
  if (path === CARD_ORDER_DETAIL_PAGE) {
    // Server-rendered. The order is waiting for payment (or, late in a long run, still waiting inside its grace).
    await expect(page.getByTestId("order-awaiting")).toBeVisible();
    await expect(page.getByTestId("order-item").first()).toBeVisible();
    return;
  }
  if (path === PAYMENT_RETURN_PAGE) {
    await expect(page.getByTestId("payment-return")).toBeVisible();
    await expect(page.getByTestId("payment-return-body")).toBeVisible();
    return;
  }
  if (path === MOCK_GATEWAY_PAGE) {
    await expect(page.getByTestId("mock-gateway")).toBeVisible();
    await expect(page.getByTestId("mock-amount")).toBeVisible();
    return;
  }
  if (path === MY_REVIEWS_PAGE) {
    // Server-rendered; either the list or the empty note proves the signed-in page (not a redirect to sign-in) is on screen.
    await expect(
      page.getByTestId("my-reviews-list").or(page.getByTestId("my-reviews-empty")),
    ).toBeVisible();
    return;
  }
  if (path === STATUS_PAGE) {
    // The shell is static; the board is drawn after a client fetch. Measuring the skeleton would test nothing.
    await expect(page.getByTestId("status-board")).toHaveAttribute("data-view", "ready");
    await expect(page.getByTestId("status-row")).toHaveCount(5);
    return;
  }
  if (path === FILLED_CHECKOUT_PAGE) {
    // Drawn after a client fetch of the priced cart, and the address cards arrive with the page: wait for both and
    // for the delivery row, so the scan measures the real page and not the skeleton.
    await expect(page.getByTestId("checkout-items").locator("li").first()).toBeVisible();
    await expect(page.getByTestId("checkout-address-option").first()).toBeVisible();
    await expect(page.getByTestId("checkout-delivery-fee")).toBeVisible();
    return;
  }
  if (!FILLED_CART_PAGES.includes(path)) return;
  await expect(page.getByTestId("cart-line").first()).toBeVisible();
  if (path === FILLED_CART_PROMO_PAGE)
    await expect(page.getByTestId("cart-promo-applied")).toBeVisible();
  if (path === FILLED_CART_PROMO_BAD_PAGE)
    await expect(page.getByTestId("cart-promo-message").locator("p")).toBeVisible();
}
