import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixtures";
import { whenHydrated } from "./helpers";
import { registerAndVerify, uniqueEmail } from "./order-ui";

/** Adding from a card, the panel under the cart icon, and the buy bar on phones. */
const BADGE = "cart-badge";

test("a product card adds to the cart without leaving the list, and the panel leads on", async ({
  page,
}) => {
  await page.goto("/en/c/components/graphics-cards?in_stock=1");
  const add = page.getByTestId("quick-add");
  await whenHydrated(add.first());
  await add.nth(0).click();
  const panel = page.getByTestId("added-panel");
  await expect(panel).toBeVisible();
  await expect(page).toHaveURL(/graphics-cards/);
  await expect(add.nth(0)).toBeFocused(); // the panel never takes the focus
  await add.nth(1).click();
  await expect(page.getByTestId(BADGE)).toHaveText("2");
  await expect(panel).toHaveCount(1);
  const { violations } = await new AxeBuilder({ page })
    .include('[data-testid="added-panel"]')
    .analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await add.nth(2).click();
  await panel.getByRole("link", { name: "View cart (3)" }).click();
  await expect(page).toHaveURL(/\/en\/cart$/);
  await expect(page.getByTestId("cart-line")).toHaveCount(3);
  await expect(panel).toBeHidden();
});

test("a sold-out product offers no button on its card", async ({ page }) => {
  await page.goto("/en/search?q=rx+7600");
  const card = page.getByTestId("product-card").filter({ hasText: "Out of stock" }).first();
  await expect(card).toBeVisible();
  await expect(card.getByTestId("quick-add")).toHaveCount(0);
});

for (const locale of ["en", "ar"] as const)
  test(`${locale}: on a phone the buy bar follows the shopper and leaves at the footer`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(`/${locale}/p/redragon-k552-kumara-mechanical-gaming-keyboard-tkl`);
    await whenHydrated(page.getByTestId("add-to-cart"));
    const bar = page.getByTestId("buy-bar");
    await expect(bar).toBeVisible(); // the real button starts below the picture
    await page.getByTestId("add-to-cart").scrollIntoViewIfNeeded();
    await page.mouse.wheel(0, 200);
    await expect(bar).toBeHidden();
    await page.locator("#specs-heading").scrollIntoViewIfNeeded();
    await page.mouse.wheel(0, 500);
    await expect(bar).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(0);
    await page.getByTestId("buy-bar-add").click();
    await expect(page.getByTestId("added-panel")).toBeVisible();
    await expect(page.getByTestId(BADGE)).toHaveText("1");
    await page.locator("footer").scrollIntoViewIfNeeded();
    await expect(bar).toBeHidden();
  });

test("the top bar offers the other language only, and the choice of theme in one button", async ({
  page,
}) => {
  await page.goto("/en");
  const bar = page.locator("[data-topbar]");
  await expect(bar.getByRole("link", { name: "العربية" })).toBeVisible();
  await expect(bar.getByRole("link", { name: "English" })).toHaveCount(0);
  await expect(bar.getByRole("button", { name: "Theme" })).toHaveCount(1);
});

test("pointing at the cart shows what is in it; Escape and leaving close it", async ({ page }) => {
  await page.goto("/en/c/components/graphics-cards?in_stock=1");
  const add = page.getByTestId("quick-add");
  await whenHydrated(add.first());
  const cart = page.getByRole("banner").getByRole("link", { name: /^Cart/ });
  const preview = page.getByTestId("cart-preview");

  await cart.hover();
  await expect(preview).toContainText("Your cart is empty");
  await page.mouse.move(400, 500);
  await expect(preview).toBeHidden();

  await add.nth(0).click();
  await expect(page.getByTestId(BADGE)).toHaveText("1");
  await cart.hover();
  // The panel that confirmed the product makes room for it.
  await expect(page.getByTestId("added-panel")).toBeHidden();
  await expect(preview.getByRole("listitem")).toHaveCount(1);
  await expect(preview.getByText(/EGP/).first()).toBeVisible();
  const { violations } = await new AxeBuilder({ page })
    .include('[data-testid="cart-preview"]')
    .analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(preview).toBeHidden();

  await page.mouse.move(400, 500);
  await cart.hover();
  await preview.getByRole("link", { name: "View cart" }).click();
  await expect(page).toHaveURL(/\/en\/cart$/);
  await expect(preview).toBeHidden();
});

test("a card adds as many as its quantity says, then starts again at one", async ({ page }) => {
  await page.goto("/en/c/peripherals?in_stock=1");
  const card = page.getByTestId("product-card").first();
  const quantity = card.getByRole("spinbutton");
  await whenHydrated(card.getByTestId("quick-add"));
  await card.getByRole("button", { name: /^One more/ }).click();
  await card.getByRole("button", { name: /^One more/ }).click();
  await expect(quantity).toHaveValue("3");
  await card.getByRole("button", { name: /^One less/ }).click();
  await expect(quantity).toHaveValue("2");
  await card.getByTestId("quick-add").click();
  await expect(page.getByTestId(BADGE)).toHaveText("2");
  await expect(quantity).toHaveValue("1");
  // Typed and added at once, without pressing Enter.
  await quantity.fill("٣");
  await card.getByTestId("quick-add").click();
  await expect(page.getByTestId(BADGE)).toHaveText("5");
  await expect(page).toHaveURL(/peripherals/);
});

for (const who of ["guest", "customer"] as const)
  test(`${who}: the cart preview changes quantities and removes lines`, async ({ page }) => {
    if (who === "customer") await registerAndVerify(page, uniqueEmail("preview"));
    await page.goto("/en/c/peripherals?in_stock=1");
    const add = page.getByTestId("quick-add");
    await whenHydrated(add.first());
    await add.nth(0).click();
    await expect(page.getByTestId(BADGE)).toHaveText("1");
    await add.nth(1).click();
    await expect(page.getByTestId(BADGE)).toHaveText("2");
    const preview = page.getByTestId("cart-preview");
    await page.getByRole("banner").getByRole("link", { name: /^Cart/ }).hover();
    const lines = preview.getByRole("listitem");
    await expect(lines).toHaveCount(2);

    // Quick presses in a row all count, and the number never jumps back.
    const line = lines.nth(1);
    const more = line.getByRole("button", { name: /^One more/ });
    for (let i = 0; i < 3; i += 1) await more.click();
    await expect(line.getByRole("spinbutton")).toHaveValue("4");
    await expect(page.getByTestId(BADGE)).toHaveText("5");
    await expect(line.getByRole("spinbutton")).toHaveValue("4");

    // Someone typing keeps it open although the pointer leaves.
    await line.getByRole("spinbutton").click();
    await page.mouse.move(300, 600);
    await page.waitForTimeout(500);
    await expect(preview).toBeVisible();
    await page.keyboard.type("2");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId(BADGE)).toHaveText("3");

    await page.getByRole("banner").getByRole("link", { name: /^Cart/ }).hover();
    await preview.getByTestId("cart-preview-remove").first().click();
    await expect(lines).toHaveCount(1);
    await preview.getByTestId("cart-preview-remove").first().click();
    await expect(preview).toContainText("Your cart is empty");
    await expect(page.getByTestId(BADGE)).toHaveCount(0);
  });
