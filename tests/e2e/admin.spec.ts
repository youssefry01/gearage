import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { whenHydrated } from "./helpers";
import { KEYBOARD, placeOrderAsNewAccount, registerAndVerify, uniqueEmail } from "./order-ui";
import { restockForE2E } from "./restock";
import { signInAsStaff } from "./staff-ui";

/** The back office (ADR 0046, 0047): who gets in, what each role sees, and the daily work on an order. */
const PAGES = [
  "",
  "/orders",
  "/returns",
  "/inventory",
  "/products",
  "/products/new",
  "/products/new?type=bundle",
  "/products/import",
  "/categories",
  "/brands",
  "/tags",
  "/customers",
  "/reviews",
  "/messages",
  "/newsletter",
  "/promo-codes",
  "/shipping",
  "/branches",
  "/faq",
  "/legal",
  "/legal/terms",
  "/settings",
  "/staff",
  "/audit",
];
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("a visitor is sent to sign in, and a customer finds no admin area at all", async ({
  page,
  request,
}) => {
  await page.goto("/en/admin");
  await expect(page).toHaveURL(/\/en\/login\?next=/);
  await registerAndVerify(page, uniqueEmail("shopper"));
  expect((await page.goto("/en/admin"))?.status()).toBe(404);
  expect((await page.goto("/en/admin/orders"))?.status()).toBe(404);
  expect((await request.get("/api/admin/products.csv")).ok()).toBe(false);
});

test("staff cannot open the screens kept for administrators", async ({ page }) => {
  test.slow();
  await signInAsStaff(page, "staff");
  await expect(page.getByRole("link", { name: "Orders" }).first()).toBeVisible();
  for (const path of ["/staff", "/audit", "/settings", "/legal", "/promo-codes", "/shipping"])
    expect((await page.goto(`/en/admin${path}`))?.status(), path).toBe(404);
  const csv = await page.request.get("/api/admin/newsletter.csv");
  expect(csv.ok()).toBe(false);
});

test("every screen opens, is accessible and fits a phone, in both languages", async ({ page }) => {
  test.setTimeout(240_000);
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(`${page.url()}: ${e.message}`));
  await signInAsStaff(page);
  for (const [locale, theme, width] of [
    ["en", "dark", 1280],
    ["ar", "light", 320],
  ] as const) {
    await page.setViewportSize({ width, height: 800 });
    await page.evaluate((t) => localStorage.setItem("theme", t), theme);
    for (const path of PAGES) {
      const name = `/${locale}/admin${path}`;
      expect((await page.goto(name))?.status(), name).toBe(200);
      await expect(page.getByRole("heading", { level: 1 }), name).toBeVisible();
      expect(await overflow(page), `${name} scrolls sideways`).toBeLessThanOrEqual(0);
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      for (const v of violations) problems.push(`${name} ${v.id}: ${v.nodes[0]?.target.join(" ")}`);
    }
  }
  expect(problems).toEqual([]);
});

test("an order goes from new to delivered, and the customer hears about it", async ({
  page,
  browser,
  baseURL,
}) => {
  test.slow();
  await restockForE2E(KEYBOARD);
  const shopper = await (await browser.newContext({ baseURL })).newPage();
  const { number, orderId } = await placeOrderAsNewAccount(shopper, baseURL!, uniqueEmail("buyer"));
  await signInAsStaff(page);
  await page.goto(`/en/admin/orders/${number}`);
  for (const step of ["Confirm order", "Mark as packed"]) {
    const button = page.getByRole("button", { name: step });
    await whenHydrated(button);
    await button.click();
    await expect(button).toBeHidden();
  }
  const serials = page.getByTestId("serials").first();
  await whenHydrated(page.getByTestId("order-advance"));
  await serials.locator("summary").click();
  await serials.getByLabel("Serial numbers").fill(`kb-${number}`);
  await serials.getByRole("button", { name: "Save serial numbers" }).click();
  await expect(serials.locator("summary")).toContainText("1 of 1");
  const tracking = page.getByLabel("Tracking number");
  await whenHydrated(tracking);
  await page.getByLabel("Courier").fill("Bosta");
  await tracking.fill("BOS12345");
  await page
    .getByRole("button", { name: /shipped/i })
    .first()
    .click();
  await expect(page.getByTestId("order-refused")).toBeVisible(); // the page of a shipped order
  await shopper.goto(`/en/account/orders/${orderId}`);
  await expect(shopper.getByText("BOS12345")).toBeVisible();
  await page.getByRole("button", { name: "Mark as delivered" }).click();
  await expect(
    page.getByText("Nothing left to do").or(page.getByText("Delivered").first()).first(),
  ).toBeVisible();
  await expect
    .poll(async () => {
      await shopper.reload();
      return shopper
        .getByTestId("warranty")
        .first()
        .innerText()
        .catch(() => "");
    })
    .toMatch(new RegExp(`Under warranty until .*KB-${number}`, "s"));
  await page.goto("/en/admin/audit");
  await expect(
    page
      .getByTestId("audit-row")
      .filter({ hasText: `${number}` })
      .first(),
  ).toBeVisible();
  await shopper.context().close();
});
