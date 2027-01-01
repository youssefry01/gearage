import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import sharp from "sharp";
import { expect, test } from "./fixtures";
import { whenHydrated } from "./helpers";
import { KEYBOARD, placeOrderAsNewAccount, registerAndVerify, uniqueEmail } from "./order-ui";
import { restockForE2E } from "./restock";
import { signInAsStaff } from "./staff-ui";

/** The back office (ADR 0046, 0047): who gets in, what each role sees, and the daily work on an order. */
const PAGES = [
  "",
  "/visitors",
  "/orders",
  "/returns",
  "/inventory",
  "/products",
  "/products/new",
  "/products/new?type=bundle",
  "/products/new?type=gift",
  "/codes",
  "/code-problems",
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
  "/sign-in",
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
  // The way in from the store is shown to administrators.
  await page.goto("/en");
  const user = page.getByTestId("account-menu-trigger");
  await expect(user).toContainText("Hello,");
  await user.click();
  await expect(page.getByTestId("account-menu-panel").getByRole("link")).toHaveCount(2);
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

test("the pictures of a product: added, made the main one, shown edge to edge, and seen in the store", async ({
  page,
}) => {
  test.slow();
  await signInAsStaff(page);
  // From the store, an administrator reaches the back office through the menu under their name.
  await page.goto("/en");
  const user = page.getByTestId("account-menu-trigger");
  await expect(user).toContainText("Hello,");
  await user.click();
  await page.getByTestId("account-menu-panel").getByRole("link", { name: "Back office" }).click();
  await expect(page).toHaveURL(/\/en\/admin$/);
  // A product of its own: the seeded ones are measured by other specs.
  await page.goto("/en/admin/products/new");
  const name = `Picture test ${Date.now()}`;
  await whenHydrated(page.getByRole("button", { name: "Save" }).first());
  await page.getByLabel("Name in English").fill(name);
  await page.getByLabel("Name in Arabic").fill("اختبار الصور");
  await page.getByLabel("SKU", { exact: true }).fill(`PIC-${Date.now()}`);
  await page.getByLabel("Category").selectOption({ index: 1 });
  await page.getByLabel("Full text in English").fill("Quiet.\n\n# In the box\n- Cable\n- Stand");
  // The preview shows a list as a list.
  await page.getByText("Preview in English").click();
  await expect(page.getByRole("listitem").filter({ hasText: "Stand" })).toBeVisible();
  const save = page.getByRole("button", { name: "Save" }).first();
  await save.click();
  const price = page.getByLabel("Price in EGP");
  await expect(price).toHaveAttribute("aria-invalid", "true"); // also a draft needs one
  await price.fill("100");
  await page.getByLabel("Pause orders").check();
  await save.click();
  await expect(page).toHaveURL(/\/admin\/products\/[0-9a-f-]{36}/);

  const picture = async (background: string) => ({
    name: `${background}.png`,
    mimeType: "image/png",
    buffer: await sharp({ create: { width: 300, height: 300, channels: 3, background } })
      .png()
      .toBuffer(),
  });
  const rows = page.getByTestId("product-image");
  const add = page.getByTestId("upload-input").first();
  await whenHydrated(page.getByRole("button", { name: "Add a block" }));
  await add.setInputFiles([await picture("white")]);
  await expect(rows).toHaveCount(1);
  // What is typed stays when another picture arrives.
  await rows.first().getByLabel("Description of the image in English").fill("Front");
  await add.setInputFiles([await picture("navy")]);
  await expect(rows).toHaveCount(2);
  const words = rows.getByLabel("Description of the image in English");
  await expect(words.first()).toHaveValue("Front");
  // A studio picture keeps space around it, a scene is found by itself.
  const edge = rows.getByLabel("Show it from edge to edge");
  await expect(edge.first()).not.toBeChecked();
  await expect(edge.nth(1)).toBeChecked();

  await page.getByRole("button", { name: "Make main: image 2" }).click();
  await expect(words.nth(1)).toHaveValue("Front");
  await edge.nth(1).check();
  const { violations } = await new AxeBuilder({ page }).include("main").analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await page.getByRole("button", { name: "Save images" }).click();
  await expect(page.getByText("Saved.").last()).toBeVisible();
  await page.reload();
  await expect(words.nth(1)).toHaveValue("Front");
  await expect(edge.nth(1)).toBeChecked();
  await expect(page.getByLabel("Pause orders")).toBeChecked();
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
