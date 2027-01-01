import AxeBuilder from "@axe-core/playwright";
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
    await expect(page.getByTestId(`pick-${role}`)).toBeFocused();
  }
  // Closing the list without a choice puts the keyboard back too.
  const storage = page.getByTestId("pick-storage");
  await storage.press("Enter");
  await expect(page.getByTestId("part-picker")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(storage).toBeFocused();
  // With the last drive that is allowed the button goes away, so the keyboard goes to that drive.
  const drives = page.getByTestId("role-storage").getByTestId("chosen-part");
  for (let n = 1; n <= 3; n++) {
    await storage.click();
    await page.getByTestId("part-option").first().getByRole("button").click();
    await expect(drives).toHaveCount(n);
  }
  await expect(storage).toHaveCount(0);
  await expect(drives.last().getByRole("link")).toBeFocused();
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
  await expect(page.getByTestId("chosen-part")).toHaveCount(6);
  const add = page.getByTestId("build-add");
  await whenHydrated(add);
  await add.click();
  await expect(page.getByText("All parts are in your cart.")).toBeVisible();
  await page.goto("/en/cart");
  await expect(page.getByTestId("cart-line")).toHaveCount(6);
});

test("a shared link that names a missing part says so and keeps the rest", async ({ page }) => {
  await page.goto("/en/pc-builder?gpu=asus-dual-geforce-rtx-4060-oc-edition-8gb&cpu=gone-for-good");
  await expect(page.getByTestId("chosen-part")).toHaveCount(1);
  await expect(page.getByText("1 part from this link is no longer available.")).toBeVisible();
});

test("extras stay folded away, go in the cart with the PC, and never count as a missing or wrong part", async ({
  page,
}) => {
  await page.goto("/en/pc-builder");
  const toggle = page.getByTestId("extras-toggle");
  await whenHydrated(toggle);
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByTestId("pick-monitor")).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  for (const role of ["monitor", "keyboard", "mouse", "headset"]) {
    await page.getByTestId(`pick-${role}`).click();
    await expect(page.getByLabel("Only parts that fit")).toHaveCount(0);
    await page.getByTestId("part-option").first().getByRole("button").click();
    await expect(page.getByTestId("part-picker")).toBeHidden();
  }
  await expect(page.getByTestId("chosen-part")).toHaveCount(4);
  // Four extras are no PC: nothing to check and nothing missing.
  await expect(page.getByTestId("build-status")).toHaveAttribute("data-status", "empty");
  await expect(page.getByText(/Still needed/)).toHaveCount(0);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);

  const total = await page.getByTestId("build-total").innerText();
  await toggle.click();
  await expect(toggle).toContainText(`4 extras, ${total}`);
  await expect(page.getByTestId("pick-monitor")).toBeHidden();

  // A shared link opens them, so nobody misses what is in the total.
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByTestId("chosen-part")).toHaveCount(4);
  await whenHydrated(page.getByTestId("build-add"));
  await page.getByTestId("build-add").click();
  await expect(page.getByText("All parts are in your cart.")).toBeVisible();
});
