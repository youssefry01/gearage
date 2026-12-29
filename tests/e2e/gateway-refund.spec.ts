import AxeBuilder from "@axe-core/playwright";
import type { APIRequestContext, Page } from "@playwright/test";
import { signMockBody } from "../../src/server/payments/mock";
import { E2E_AUTH_SECRET } from "./e2e-env";
import { waitForEmail } from "./emails";
import { expect, test } from "./fixtures";
import { whenHydrated } from "./helpers";
import { KEYBOARD, placeCardOrderReady, reachCheckoutReady, uniqueEmail } from "./order-ui";
import { restockForE2E } from "./restock";
import { signInAsStaff } from "./staff-ui";

// Refunds the card gateway reports (ADR 0051), through the real signed route. The amounts are the order's own.
test.beforeAll(() => restockForE2E(KEYBOARD));

const PRICE = 1_210_00;

async function payByCard(page: Page, baseURL: string, email: string) {
  await reachCheckoutReady(page, baseURL, email);
  const placed = await placeCardOrderReady(page);
  await whenHydrated(page.getByTestId("mock-pay"));
  await page.getByTestId("mock-pay").click();
  await expect(page).toHaveURL(new RegExp(`/confirmation/${placed.orderId}$`));
  await expect(page.getByTestId("order-total")).toContainText("1,210");
  return placed;
}

async function reportRefund(request: APIRequestContext, paymentId: string, total = PRICE) {
  const data = JSON.stringify({
    kind: "REFUNDED",
    providerRef: `mock_${paymentId}`,
    merchantReference: paymentId,
    transactionId: `refund-${paymentId}`,
    amount: PRICE,
    currency: "EGP",
    refundedTotal: total,
  });
  const headers = { "x-mock-signature": signMockBody(data, E2E_AUTH_SECRET) };
  const answer = await request.post("/api/webhooks/payments/mock", { data, headers });
  expect(answer.status()).toBe(200);
}

test("a cancelled order is refunded by the gateway's message alone", async ({
  page,
  baseURL,
  request,
}) => {
  test.slow();
  const email = uniqueEmail("autorefund");
  const { orderId, paymentId, number } = await payByCard(page, baseURL!, email);
  await page.goto(`/en/account/orders/${orderId}`);
  await whenHydrated(page.getByTestId("order-cancel-open"));
  await page.getByTestId("order-cancel-open").click();
  await page.getByTestId("order-cancel-confirm").click();
  await expect(page.getByTestId("order-refund-owed")).toBeVisible();

  await reportRefund(request, paymentId);
  await reportRefund(request, paymentId); // a repeated message changes nothing
  await page.reload();
  await expect(page.getByTestId("order-refund-owed")).toHaveCount(0);
  await expect(page.getByTestId("order-payment-state")).toContainText(/refunded|sent back/i);
  // Verification code, confirmation, cancellation, refund: one of each.
  const mail = await waitForEmail(email, 4);
  expect(mail.subject + mail.text).toContain(String(number));
  expect(mail.text).toMatch(/Mock /);
});

test("staff see a refund made before the order was cancelled, and record it in two clicks", async ({
  page,
  baseURL,
  browser,
  request,
}) => {
  test.slow();
  const { paymentId, number } = await payByCard(page, baseURL!, uniqueEmail("earlyrefund"));
  await reportRefund(request, paymentId);

  const context = await browser.newContext({ baseURL });
  const staff = await context.newPage();
  await signInAsStaff(staff);
  const notice = staff.getByTestId("gateway-refund");
  for (const [locale, width] of [
    ["ar", 320],
    ["en", 1280],
  ] as const) {
    await staff.setViewportSize({ width, height: 900 });
    await staff.goto(`/${locale}/admin/orders/${number}`);
    await expect(notice).toContainText(/1,210/);
    const over = await staff.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(over).toBeLessThanOrEqual(0);
    const { violations } = await new AxeBuilder({ page: staff }).analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
  }
  await expect(notice).toContainText("Nothing is owed on this order yet");
  await expect(staff.getByTestId("refund-form")).toHaveCount(0);

  const cancel = staff.getByRole("button", { name: "Cancel order" });
  await whenHydrated(cancel);
  await cancel.click();
  await staff.getByLabel("Reason, for your records").fill("Refunded in the gateway first");
  await staff.getByTestId("admin-cancel-confirm").click();

  const form = staff.getByTestId("refund-form");
  await expect(form.getByLabel("Amount in EGP")).toHaveValue(/^1210(\.00)?$/);
  await expect(form.getByLabel("Transfer reference")).toHaveValue(/^Mock /);
  await form.getByRole("button", { name: "Record refund" }).click();
  await expect(staff.getByTestId("refund-form")).toHaveCount(0);
  await expect(notice).toHaveCount(0);
  await expect(staff.getByRole("main")).toContainText("Refunded");
  await context.close();
});
