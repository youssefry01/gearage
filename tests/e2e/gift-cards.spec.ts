import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { waitForEmail } from "./emails";
import { whenHydrated } from "./helpers";
import { registerAndVerify, uniqueEmail } from "./order-ui";
import { signInAsStaff } from "./staff-ui";

/**
 * Gift cards from the back office to the buyer and back (ADR 0059): staff add a card and its codes, a buyer pays and opens one
 * after the notice about the recording, it "does not work", and staff send another. Payment settings are left alone here,
 * because every other spec shares them; transfers are covered by tests/db/gift-card.db.test.ts.
 */
const accessible = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations.map((v) => `${page.url()} ${v.id}: ${v.nodes[0]?.target.join(" ")}`)).toEqual(
    [],
  );
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
};

test("a gift card is added, sold, opened, reported and replaced", async ({ page, browser }) => {
  test.setTimeout(240_000);
  const run = Date.now().toString(36).toUpperCase();
  const codes = [`${run}-AAAA-1111`, `${run}-BBBB-2222`, `${run}-CCCC-3333`];
  const title = `Test Wallet ${run}`;

  // Staff: a new card, then its codes on the same page.
  await signInAsStaff(page);
  await page.goto("/en/admin/products/new?type=gift");
  const editor = page.getByTestId("product-editor");
  await whenHydrated(editor.getByRole("button", { name: "Save" }).first());
  await editor.getByLabel("Name in English").fill(title);
  await editor.getByLabel("Name in Arabic").fill(`محفظة تجربة ${run}`);
  await editor.getByLabel("Category").selectOption({ label: "\u2003Steam" });
  await editor.getByLabel("SKU", { exact: true }).fill(`GC-TEST-${run}`);
  await editor.getByLabel("Region *").selectOption({ label: "United States" });
  await editor.getByLabel("Amount").fill("15");
  await editor.getByLabel("Currency of the card").selectOption("USD");
  await editor
    .getByLabel(/^Price/)
    .first()
    .fill("800");
  await editor.getByLabel("Status").selectOption({ label: "On sale" });
  await editor.getByRole("button", { name: "Save" }).first().click();
  await expect(page).toHaveURL(/\/admin\/products\/[0-9a-f-]{36}$/);
  const productUrl = page.url();
  const upload = page.getByTestId("codes-upload");
  await whenHydrated(page.getByTestId("codes-save"));
  await upload
    .getByLabel("Codes, one per line")
    .fill(`${codes[0]}, INV-1\n${codes[1]}\n${codes[0]}`);
  await page.getByTestId("codes-save").click();
  await expect(upload.getByRole("alert")).toContainText("Line 3");
  await upload
    .getByLabel("Codes, one per line")
    .fill(`${codes[0]}, INV-1\n${codes[1]}\n${codes[2]}`);
  await page.getByTestId("codes-save").click();
  await expect(page.getByTestId("codes-free")).toHaveText("3");
  await expect(page.getByTestId("code-row")).toHaveCount(3);
  expect(await page.content()).not.toContain(codes[1]);
  await accessible(page);

  // A buyer: no address, two agreements, pays, and finds the code in the order.
  const shop = await browser.newContext({ baseURL: new URL(page.url()).origin });
  const buyer = await shop.newPage();
  const email = uniqueEmail("giftbuyer");
  await registerAndVerify(buyer, email);
  await buyer.goto(`/en/p/test-wallet-${run.toLowerCase()}`);
  await expect(buyer.getByTestId("code-terms")).toBeVisible();
  await accessible(buyer);
  await whenHydrated(buyer.getByTestId("add-to-cart"));
  await buyer.getByTestId("add-to-cart").click();
  await expect(buyer.getByTestId("added-panel")).toBeVisible();
  await buyer.goto("/en/cart");
  await expect(buyer.getByTestId("cart-line")).toHaveCount(1);
  await buyer.getByTestId("cart-checkout").click();
  await expect(buyer.getByTestId("checkout-codes")).toBeVisible();
  await expect(buyer.getByTestId("checkout-address")).toHaveCount(0);
  await expect(buyer.getByTestId("checkout-method-cod")).toHaveCount(0);
  await expect(buyer.getByTestId("checkout-method-card")).toBeChecked();
  await buyer.getByTestId("checkout-terms").check();
  await expect(buyer.getByTestId("checkout-place-order")).toBeDisabled();
  await buyer.getByTestId("checkout-code-terms").check();
  await accessible(buyer);
  await buyer.getByTestId("checkout-place-order").click();
  await expect(buyer).toHaveURL(/\/en\/checkout\/mock-gateway\//);
  await whenHydrated(buyer.getByTestId("mock-pay"));
  await buyer.getByTestId("mock-pay").click();
  await expect(buyer).toHaveURL(/\/en\/account\/orders\/[0-9a-f-]{36}$/, { timeout: 20_000 });
  // The first email was the sign-up code.
  const mail = await waitForEmail(email, 2);
  expect(mail.subject).toMatch(/codes/i);
  expect(JSON.stringify(mail)).not.toContain(codes[0]);

  const code = buyer.getByTestId("gift-code");
  await expect(code).toHaveCount(1);
  await whenHydrated(buyer.getByTestId("gift-code-show"));
  // Closing the window without opening the code puts the keyboard back on the button.
  await buyer.getByTestId("gift-code-show").press("Enter");
  await expect(buyer.getByTestId("gift-code-dialog")).toBeVisible();
  await buyer.keyboard.press("Escape");
  await expect(buyer.getByTestId("gift-code-show")).toBeFocused();
  await buyer.getByTestId("gift-code-show").click();
  await expect(buyer.getByTestId("gift-code-dialog")).toBeVisible();
  await expect(buyer.getByTestId("gift-code-open")).toBeDisabled();
  await accessible(buyer);
  await buyer.getByTestId("gift-code-recording").check();
  await buyer.getByTestId("gift-code-open").click();
  await expect(buyer.getByTestId("gift-code-value")).toHaveText(codes[0]!);
  await expect(buyer.getByTestId("gift-code-value")).toBeFocused();
  await accessible(buyer);

  // It does not work.
  await buyer.getByTestId("gift-code-report").click();
  await buyer.getByTestId("problem-send").click();
  await expect(buyer.getByTestId("problem-form").getByRole("alert")).toBeVisible();
  await buyer.getByLabel(/What happened/).fill("It says this code was already used.");
  await buyer.getByLabel(/Link to your recording/).fill("https://video.example/watch");
  await buyer.getByTestId("problem-send").click();
  const state = buyer.getByTestId("gift-code-problem");
  await expect(state).toHaveAttribute("data-status", "OPEN");
  const report = /Report (\d+)/.exec(await state.innerText())![1]!;

  // Staff send another one, and the buyer has it at once.
  await page.goto(`/en/admin/code-problems/${report}`);
  await expect(page.getByRole("link", { name: "Watch the recording" })).toHaveAttribute(
    "href",
    "https://video.example/watch",
  );
  await accessible(page);
  await whenHydrated(page.getByTestId("problem-replace"));
  await page.getByTestId("problem-replace").click();
  await page.getByTestId("problem-replace-confirm").click();
  await expect(page.getByTestId("problem-actions")).toHaveCount(0);
  await page.goto(productUrl);
  await expect(page.getByTestId("codes-free")).toHaveText("1");
  await buyer.reload();
  await expect(code).toHaveCount(2);
  await expect(code.nth(1)).toContainText(`replacement for report ${report}`);
  await whenHydrated(buyer.getByTestId("gift-code-show").nth(1));
  await buyer.getByTestId("gift-code-show").nth(1).click();
  await buyer.getByTestId("gift-code-recording").check();
  await buyer.getByTestId("gift-code-open").click();
  await expect(buyer.getByTestId("gift-code-value")).toHaveText(codes[1]!);
  await buyer.setViewportSize({ width: 320, height: 700 });
  await accessible(buyer);
  await buyer.getByRole("button", { name: "Hide" }).press("Enter");
  await expect(buyer.getByTestId("gift-code-show").nth(1)).toBeFocused();
  await shop.close();
});

test("region and amount lead to the other cards of a brand, in both languages", async ({
  page,
}) => {
  for (const [locale, region, other] of [
    ["en", "Europe", "United States"],
    ["ar", "أوروبا", "الولايات المتحدة"],
  ] as const) {
    await page.goto(`/${locale}/p/valorant-gift-card-eur-20-europe`);
    const regions = page.getByTestId("gift-regions");
    await expect(regions.locator('[aria-current="true"]')).toHaveText(region);
    await expect(page.getByTestId("gift-amounts").getByRole("link")).toHaveText([
      "€10 1,000 VP",
      "€20 2,050 VP",
      "€50 5,350 VP",
    ]);
    await accessible(page);
    await regions.getByRole("link", { name: other }).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/p/valorant-gift-card-usd-25-us$`));
    await expect(regions.locator('[aria-current="true"]')).toHaveText(other);
  }
});

test("a card says what it gives in the game, and a global one by the region of the account", async ({
  page,
}) => {
  const gives = page.getByTestId("gift-gives");
  await page.goto("/en/p/riot-games-gift-card-eur-10-europe");
  await expect(page.getByTestId("product-title")).toContainText("1,000 VP or 1,240 RP");
  await expect(gives).toHaveText("You get 1,000 VP or 1,240 RP, in the game you choose.");

  for (const locale of ["en", "ar"] as const) {
    await page.goto(`/${locale}/p/roblox-gift-card-usd-10-global`);
    await expect(gives.getByRole("row")).toHaveCount(3);
    await expect(gives.getByRole("row").first()).toContainText("≈ 1,000 Robux");
    await accessible(page);
  }
  // The long redeem address in the description must not widen a phone's page.
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/en/p/steam-gift-card-usd-20-global");
  const wider = () => document.documentElement.scrollWidth - window.innerWidth;
  expect(await page.evaluate(wider)).toBeLessThanOrEqual(0);
  await page.goto("/en/p/roblox-gift-card-usd-10-global");

  // A card in Robux adds its own number everywhere, so there is nothing to explain.
  await page.getByTestId("gift-amounts").getByRole("link", { name: "800 Robux" }).click();
  await expect(page).toHaveURL(/roblox-gift-card-robux-800-global$/);
  await expect(gives).toHaveCount(0);
});
