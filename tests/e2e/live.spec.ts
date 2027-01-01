import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixtures";
import { whenHydrated } from "./helpers";
import { placeOrderAsNewAccount, uniqueEmail } from "./order-ui";
import { advanceOrderForE2E } from "./restock";
import { signInAsStaff } from "./staff-ui";

// When a page asks and when it waits is in src/domain/live.test.ts (ADR 0067).
test("an open order shows its new status by itself, not while paused, and only to its owner", async ({
  page,
  browser,
  baseURL,
  request,
}) => {
  test.setTimeout(120_000);
  const { orderId, number } = await placeOrderAsNewAccount(page, baseURL!, uniqueEmail("live"));
  await page.clock.install();
  await page.goto(`/en/account/orders/${orderId}`);
  const live = page.getByTestId("live");
  const badge = page.getByTestId("order-summary");
  await whenHydrated(live);
  await expect(live).toContainText("Live");
  const { violations } = await new AxeBuilder({ page }).include("main").analyze();
  expect(violations.map((v) => v.id)).toEqual([]);

  // Nothing changed: it asks, and leaves the page alone.
  const url = `/api/account/orders/${orderId}/changes`;
  const asked = page.waitForResponse((r) => r.url().endsWith(url));
  await page.clock.runFor(31_000);
  expect((await asked).ok()).toBe(true);

  await advanceOrderForE2E(orderId, "CONFIRMED");
  await expect(async () => {
    await page.clock.runFor(31_000);
    await expect(badge).toContainText("Confirmed", { timeout: 1_000 });
  }).toPass();
  await expect(page.getByRole("status").filter({ hasText: "Order status: Confirmed" })).toHaveCount(
    1,
  );

  await live.click();
  await expect(live).toContainText("Paused");
  await advanceOrderForE2E(orderId, "PACKED");
  await page.clock.runFor(120_000);
  await expect(badge).toContainText("Confirmed");
  await live.click();
  await expect(async () => {
    await page.clock.runFor(5_000);
    await expect(badge).toContainText("Packed", { timeout: 1_000 });
  }).toPass();

  // Nobody else learns anything.
  expect((await request.get(url)).status()).toBe(401);
  expect((await page.request.get("/api/admin/changes")).status()).toBeGreaterThanOrEqual(400);

  // Staff see the order arrive at its next step without touching the page.
  const office = await browser.newContext({ baseURL: baseURL! });
  const staff = await office.newPage();
  await signInAsStaff(staff, "staff");
  await staff.clock.install();
  await staff.goto(`/en/admin/orders?q=${number}`);
  const row = staff.getByTestId("admin-order-row").filter({ hasText: String(number) });
  await expect(row).toContainText("Packed");
  await whenHydrated(staff.getByTestId("live"));
  await advanceOrderForE2E(orderId, "SHIPPED");
  await expect(async () => {
    await staff.clock.runFor(31_000);
    await expect(row).toContainText("Shipped", { timeout: 1_000 });
  }).toPass();
  await office.close();
});
