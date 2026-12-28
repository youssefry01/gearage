import { expect, test } from "./fixtures";
import { whenHydrated } from "./helpers";

test("PC Builder: offers parts that fit, warns when one is forced, and fills the cart", async ({
  page,
}) => {
  await page.goto("/en/pc-builder");
  await whenHydrated(page.getByTestId("pick-cpu"));
  for (const role of ["cpu", "motherboard", "ram"]) {
    await page.getByTestId(`pick-${role}`).click();
    await page.getByTestId("part-option").first().getByRole("button").click();
    await expect(page.getByTestId("part-picker")).toBeHidden();
  }
  const status = page.getByTestId("build-status");
  await expect(status).toHaveAttribute("data-status", /ok|notes/);
  await expect(page).toHaveURL(/cpu=[a-z0-9-]+&motherboard=[a-z0-9-]+&ram=[a-z0-9-]+/);

  await page.getByTestId("pick-motherboard").click();
  await expect(page.locator('[data-testid="part-option"][data-fits="false"]')).toHaveCount(0);
  await page.getByLabel("Only parts that fit").uncheck();
  await page
    .locator('[data-testid="part-option"][data-fits="false"]')
    .first()
    .getByRole("button")
    .click();
  await expect(status).toHaveAttribute("data-status", "problem");
  await expect(status.getByRole("listitem").first()).toBeVisible();

  await page.reload(); // the address holds the build
  await expect(page.getByTestId("chosen-part")).toHaveCount(3);
  const add = page.getByTestId("build-add");
  await whenHydrated(add);
  await add.click();
  await expect(page.getByText("All parts are in your cart.")).toBeVisible();
  await page.goto("/en/cart");
  await expect(page.getByTestId("cart-line")).toHaveCount(3);
});

test("a shared link that names a missing part says so and keeps the rest", async ({ page }) => {
  await page.goto("/en/pc-builder?gpu=asus-dual-geforce-rtx-4060-oc-edition-8gb&cpu=gone-for-good");
  await expect(page.getByTestId("chosen-part")).toHaveCount(1);
  await expect(page.getByText("1 part from this link is no longer available.")).toBeVisible();
});
