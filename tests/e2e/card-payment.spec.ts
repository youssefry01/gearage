import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { waitForEmail } from "./emails";
import { expect, test } from "./fixtures";
import { whenHydrated } from "./helpers";
import { signOut } from "./helpers";
import {
  placeCardOrderReady,
  reachCheckoutReady,
  registerAndVerify,
  uniqueEmail,
} from "./order-ui";
import { KEYBOARD } from "./order-ui";
import { markRefundDueForE2E, restockForE2E } from "./restock";

// Card payment (ADR 0037). Test mode always selects the stand-in gateway, so these specs pay on its page: the
// button asks the SERVER to answer as a gateway would (a signed message to the real handler), so the signature check,
// the amount check, the stock conversion and the "Paid by card" email all run for real. Each test registers its own
// account; one run holds or takes about seven keyboards.
test.beforeAll(async () => {
  await restockForE2E(KEYBOARD);
});

const noViolations = async (page: Page) => {
  // After a client-side navigation the title streams in a moment after the content: scan the finished page.
  await expect(page).toHaveTitle(/\S/);
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
};

test.describe("card payment", () => {
  test("checkout offers both methods, Cash on Delivery first, and the button follows the choice", async ({
    page,
    baseURL,
  }) => {
    await reachCheckoutReady(page, baseURL!, uniqueEmail("methods"));
    const place = page.getByTestId("checkout-place-order");
    await expect(page.getByTestId("checkout-method-cod")).toBeChecked();
    await expect(page.getByTestId("checkout-method-card")).not.toBeChecked();
    await expect(place).toHaveText("Place order");

    await page.getByTestId("checkout-method-card").check();
    await expect(place).toHaveText("Continue to payment");
    await expect(page.getByTestId("checkout-payment")).toContainText(
      /never see or store your card/i,
    );
    await expect(page.getByTestId("checkout-payment")).toContainText("30 minutes");
    await expect(page.getByTestId("checkout-summary")).toContainText(/payment page/i);

    // Back to cash: the original button and note return.
    await page.getByTestId("checkout-method-cod").check();
    await expect(place).toHaveText("Place order");
    await noViolations(page);
  });

  test("pays by card: gateway page, confirmation, email, order page, then cancel for a refund", async ({
    page,
    baseURL,
  }) => {
    test.slow(); // Pays and then cancels: two full flows with their emails and axe runs.
    const email = uniqueEmail("cardpaid");
    await reachCheckoutReady(page, baseURL!, email);
    const totalShown = (await page.getByTestId("checkout-total").innerText()).trim();
    const { orderId, paymentId, number } = await placeCardOrderReady(page);

    // The stand-in gateway page shows what the order asked for.
    await expect(page.getByTestId("mock-amount")).toHaveText(totalShown);
    await noViolations(page);

    // Nothing was confirmed yet: the order is waiting and the confirmation page says "pay first".
    await page.goto(`/en/checkout/confirmation/${orderId}`);
    await expect(page).toHaveURL(new RegExp(`/en/checkout/payment-return/${orderId}$`));
    await expect(page.getByTestId("payment-return")).toHaveAttribute("data-state", "waiting");

    await page.goto(`/en/checkout/mock-gateway/${paymentId}`);
    await expect(page.getByTestId("mock-gateway")).toBeVisible();
    await whenHydrated(page.getByTestId("mock-pay"));
    await page.getByTestId("mock-pay").click();
    await expect(page).toHaveURL(new RegExp(`/en/checkout/confirmation/${orderId}$`));
    await expect(page.getByTestId("order-confirmation")).toContainText("Paid by card");
    await expect(page.getByTestId("order-confirmation")).not.toContainText("Pay in cash");
    await expect(page.getByTestId("order-total")).toHaveText(totalShown);
    await noViolations(page);

    // The email is queued when the payment is confirmed, and says so.
    const mail = await waitForEmail(email, 2);
    expect(mail.subject).toContain(String(number));
    expect(mail.text).toContain("Paid by card");

    // The order page: received, paid by card, and still cancellable (the money is then owed back).
    await page.goto(`/en/account/orders/${orderId}`);
    await expect(page.getByTestId("order-status")).toHaveAttribute("data-status", "PENDING");
    await expect(page.getByTestId("order-payment-method")).toHaveText("Paid by card");
    await expect(page.getByTestId("order-cancel-open")).toBeVisible();
    await expect(page.getByTestId("pay-now")).toHaveCount(0);
    await noViolations(page);

    // The list says "Card" and the paid order is not "waiting".
    await page.goto("/en/account/orders");
    await expect(page.getByRole("main")).toContainText("Card");
    await expect(page.getByTestId("order-status").first()).not.toHaveAttribute(
      "data-status",
      "AWAITING_PAYMENT",
    );

    // The stand-in page of a paid attempt is closed: no second payment from it.
    await page.goto(`/en/checkout/payment-return/${orderId}`);
    await expect(page).toHaveURL(new RegExp(`/en/checkout/confirmation/${orderId}$`));

    // Cancelling a paid order says a refund follows, restocks, and emails once.
    await page.goto(`/en/account/orders/${orderId}`);
    const cancel = page.getByTestId("order-cancel-open");
    await whenHydrated(cancel);
    await cancel.click();
    await expect(page.getByTestId("order-cancel")).toContainText("refund your card payment");
    await noViolations(page);
    await page.getByTestId("order-cancel-confirm").click();
    await expect(page.getByTestId("order-status")).toHaveAttribute("data-status", "CANCELLED");
    await expect(page.getByTestId("order-payment-state")).toContainText("owed back to you");
    await expect(page.getByTestId("order-refund-owed")).toBeVisible();
    expect((await waitForEmail(email, 3)).text).toContain("send your money back");
  });

  test("a declined card keeps the order waiting; Pay now opens a new attempt that can be paid", async ({
    page,
    baseURL,
  }) => {
    await reachCheckoutReady(page, baseURL!, uniqueEmail("declined"));
    const first = await placeCardOrderReady(page);
    await whenHydrated(page.getByTestId("mock-decline"));
    await page.getByTestId("mock-decline").click();
    await expect(page.getByTestId("mock-declined")).toBeVisible();
    await expect(page.getByTestId("mock-pay")).toBeVisible(); // still open for another go

    await whenHydrated(page.getByTestId("mock-back"));
    await page.getByTestId("mock-back").click();
    await expect(page).toHaveURL(new RegExp(`/en/checkout/payment-return/${first.orderId}$`));
    await expect(page.getByTestId("payment-return")).toHaveAttribute("data-state", "waiting");
    await expect(page.getByTestId("payment-poller")).toBeVisible();
    await noViolations(page);

    // Pay now: a fresh attempt, a fresh gateway page.
    await page.getByTestId("pay-now-button").click();
    await expect(page).toHaveURL(/\/en\/checkout\/mock-gateway\/[0-9a-f-]{36}$/);
    const second = /mock-gateway\/([0-9a-f-]{36})$/.exec(page.url())![1]!;
    expect(second).not.toBe(first.paymentId);
    await whenHydrated(page.getByTestId("mock-pay"));
    await page.getByTestId("mock-pay").click();
    await expect(page).toHaveURL(new RegExp(`/en/checkout/confirmation/${first.orderId}$`));
    await expect(page.getByTestId("order-confirmation")).toContainText("Paid by card");
  });

  test("a waiting order: its own badge and panel, a return page that ignores its query, and a cancel that closes it", async ({
    page,
    baseURL,
  }) => {
    await reachCheckoutReady(page, baseURL!, uniqueEmail("waiting"));
    const placed = await placeCardOrderReady(page);

    // The browser's return address is never believed: a "success" parameter changes nothing.
    await page.goto(`/en/checkout/payment-return/${placed.orderId}?success=true&hmac=forged`);
    await expect(page.getByTestId("payment-return")).toHaveAttribute("data-state", "waiting");

    await page.goto(`/en/account/orders/${placed.orderId}`);
    await expect(page.getByTestId("order-status")).toHaveAttribute(
      "data-status",
      "AWAITING_PAYMENT",
    );
    await expect(page.getByTestId("order-status")).toHaveText("Waiting for payment");
    await expect(page.getByTestId("order-awaiting")).toBeVisible();
    await expect(page.getByTestId("order-timeline")).toHaveCount(0);
    await expect(page.getByTestId("pay-now")).toBeVisible();
    await noViolations(page);

    // Nothing was charged, so the shopper may cancel it, and the explanation says so.
    await page.getByTestId("order-cancel-open").click();
    await expect(page.getByTestId("order-cancel")).toContainText(/nothing has been charged/i);
    await page.getByTestId("order-cancel-confirm").click();
    await expect(page.getByTestId("order-status")).toHaveAttribute("data-status", "CANCELLED");
    await expect(page.getByTestId("pay-now")).toHaveCount(0);

    // The return page now says the order was not paid; the old gateway page offers no buttons.
    await page.goto(`/en/checkout/payment-return/${placed.orderId}`);
    await expect(page.getByTestId("payment-return")).toHaveAttribute("data-state", "closed");
    await page.goto(`/en/checkout/mock-gateway/${placed.paymentId}`);
    await expect(page.getByTestId("mock-closed")).toBeVisible();
    await expect(page.getByTestId("mock-pay")).toHaveCount(0);
  });

  test("another account (or a guest) cannot open the payment pages", async ({ page, baseURL }) => {
    await reachCheckoutReady(page, baseURL!, uniqueEmail("owner"));
    const placed = await placeCardOrderReady(page);
    await page.goto("/en/account"); // the sign-out button lives in the account area
    await signOut(page);

    // A guest is sent to sign in and brought back.
    await page.goto(`/en/checkout/payment-return/${placed.orderId}`);
    await expect(page).toHaveURL(/\/en\/login\?next=/);

    // Someone else sees a plain 404 for both pages.
    await registerAndVerify(page, uniqueEmail("stranger"));
    for (const path of [
      `/en/checkout/payment-return/${placed.orderId}`,
      `/en/checkout/mock-gateway/${placed.paymentId}`,
      `/en/checkout/confirmation/${placed.orderId}`,
    ]) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(404);
    }
  });

  test("in Arabic: right to left, every card page readable, no violations, paid by card", async ({
    page,
    baseURL,
  }) => {
    await reachCheckoutReady(page, baseURL!, uniqueEmail("arabic"), "ar");
    await expect(page.getByTestId("checkout-payment")).toContainText("الدفع بالبطاقة");
    const placed = await placeCardOrderReady(page, "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("صفحة دفع تجريبية");
    await noViolations(page);

    await whenHydrated(page.getByTestId("mock-back"));
    await page.getByTestId("mock-back").click();
    await expect(page.getByTestId("payment-return")).toHaveAttribute("data-state", "waiting");
    await noViolations(page);

    await page.goto(`/ar/account/orders/${placed.orderId}`);
    await expect(page.getByTestId("order-status")).toHaveText("بانتظار الدفع");
    await noViolations(page);

    await page.goto(`/ar/checkout/mock-gateway/${placed.paymentId}`);
    await whenHydrated(page.getByTestId("mock-pay"));
    await page.getByTestId("mock-pay").click();
    await expect(page).toHaveURL(new RegExp(`/ar/checkout/confirmation/${placed.orderId}$`));
    await expect(page.getByTestId("order-confirmation")).toContainText("تم الدفع بالبطاقة");
    await noViolations(page);
  });

  test("a payment that arrived after the order closed is described plainly, in both languages", async ({
    page,
    baseURL,
  }) => {
    await reachCheckoutReady(page, baseURL!, uniqueEmail("refund"));
    const placed = await placeCardOrderReady(page);
    await markRefundDueForE2E(placed.orderId);

    await page.goto(`/en/checkout/payment-return/${placed.orderId}`);
    await expect(page.getByTestId("payment-return")).toHaveAttribute("data-state", "refund_due");
    await expect(page.getByTestId("payment-return-body")).toContainText(/owed back to you/i);
    await expect(page.getByTestId("pay-now")).toHaveCount(0);
    await noViolations(page);

    await page.goto(`/en/account/orders/${placed.orderId}`);
    await expect(page.getByTestId("order-payment-state")).toContainText(/owed back to you/i);
    await expect(page.getByTestId("order-cancel-open")).toHaveCount(0);

    await page.goto(`/ar/checkout/payment-return/${placed.orderId}`);
    await expect(page.getByTestId("payment-return")).toHaveAttribute("data-state", "refund_due");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await noViolations(page);
  });
});
