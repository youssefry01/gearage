import { expect, test } from "./fixtures";
import { SLUGS } from "./cart-fixtures";
import { whenHydrated } from "./helpers";
import { withLocalDb } from "./restock";
import { placeOrderAsNewAccount, uniqueEmail } from "./order-ui";
import { signInAsStaff } from "./staff-ui";

// The limits themselves are in tests/db/bot-attack.db.test.ts (ADR 0063); here is what staff do with the result.
test("staff cancel a fake order from the list, stop the account and let it order again", async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(120_000);
  const email = uniqueEmail("fake");
  const { number } = await placeOrderAsNewAccount(page, baseURL!, email);

  const office = await browser.newContext({ baseURL });
  const staff = await office.newPage();
  await signInAsStaff(staff, "staff");
  await staff.goto(`/en/admin/orders?status=PENDING&q=${number}`);
  const row = staff.getByTestId("admin-order-row");
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("New customer");
  const run = staff.getByTestId("bulk-cancel-run");
  await whenHydrated(staff.getByLabel(`Select order ${number}`));
  await expect(run).toBeDisabled();
  await staff.getByLabel(`Select order ${number}`).check();
  await staff.getByLabel("Also stop these customers from ordering").check();
  await expect(staff.getByTestId("bulk-cancel")).toContainText("1 order selected");
  await run.click();
  await staff.getByTestId("bulk-cancel-run-confirm").click();
  await expect(row).toHaveCount(0);

  await staff.goto(`/en/admin/orders/${number}`);
  await expect(staff.getByRole("main")).toContainText("Cancelled");
  await staff.goto(`/en/admin/customers?q=${encodeURIComponent(email)}`);
  await staff.getByRole("table").getByRole("link").first().click();
  const ordering = staff.getByTestId("customer-ordering");
  await expect(ordering).toContainText("Stopped from ordering");
  // The checkout says so before the button, not after it.
  await page.goto(`/en/p/${SLUGS.keyboard}`);
  await whenHydrated(page.getByRole("button", { name: "Add to cart" }).first());
  await page.getByRole("button", { name: "Add to cart" }).first().click();
  await expect(page.getByRole("status").filter({ hasText: /added/i }).first()).toBeAttached();
  await page.goto("/en/checkout");
  await expect(page.getByTestId("checkout-method-cod")).toBeDisabled();
  await expect(page.getByTestId("checkout-payment")).toContainText("can’t place orders");
  await whenHydrated(ordering.getByRole("button"));
  await ordering.getByRole("button", { name: "Allow to order again" }).click();
  await expect(ordering).toContainText("This customer can place orders.");
  await office.close();
});

test("a robot that fills in the hidden field gets no account and is told so", async ({ page }) => {
  const email = uniqueEmail("robot");
  await page.goto("/en/register");
  await whenHydrated(page.getByRole("button", { name: "Create account" }));
  await page.getByLabel("First name").fill("Robot");
  await page.getByLabel("Last name").fill("Robot");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Mobile number").fill("010 1234 5678");
  await page.getByLabel("Password", { exact: true }).fill("a long robot passphrase 2026");
  await page.getByRole("checkbox", { name: /accept/i }).check();
  await page.locator('input[name="hp-7"]').evaluate((el: HTMLInputElement) => {
    el.value = "https://spam.example";
  });
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("confirm that you’re a person")).toBeVisible();
  await withLocalDb(async (db) => {
    const found = await db.query(`SELECT 1 FROM "user" WHERE "email" = $1`, [email]);
    expect(found.rowCount).toBe(0);
  });
});
