import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixtures";
import { openTab, whenHydrated } from "./helpers";
import { signInAsStaff } from "./staff-ui";

const PART = "logitech-g640-large-cloth-gaming-mouse-pad";
const CARD = "valorant-gift-card-eur-20-europe";

// Fixed questions, written by the store (ADR 0065).
for (const [locale, tab, delivery, region] of [
  ["en", /^Questions$/, "How much is delivery?", "Will the code work on my account?"],
  ["ar", /^الأسئلة$/, "كم تكلفة التوصيل؟", "هل سيعمل الكود على حسابي؟"],
] as const)
  test(`${locale}: a product and a gift card show their own questions, and nobody can post`, async ({
    page,
  }) => {
    for (const [slug, shown, missing] of [
      [PART, delivery, region],
      [CARD, region, delivery],
    ] as const) {
      await page.goto(`/${locale}/p/${slug}`);
      await openTab(page, tab);
      const section = page.getByTestId("questions");
      await expect(section.locator("details")).not.toHaveCount(0);
      await expect(section).not.toContainText(missing);
      const entry = section.locator("details").filter({ hasText: shown });
      await entry.locator("summary").click();
      await expect(entry).toHaveAttribute("open", "");
      await expect(section.getByRole("textbox")).toHaveCount(0);
      await expect(section.locator('a[href$="/contact"]')).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => v.id)).toEqual([]);
    }
  });

test("staff write a question and tick it for product pages", async ({ page }) => {
  test.setTimeout(120_000);
  const question = `Is this a test ${Date.now()}?`;
  await signInAsStaff(page, "staff");
  await page.goto("/en/admin/faq");
  const adopt = page.getByTestId("faq-adopt");
  const add = page.getByRole("button", { name: "New question" });
  await expect(adopt.or(add)).toBeVisible();
  if (await adopt.isVisible()) {
    await whenHydrated(adopt);
    await adopt.click();
  }
  await whenHydrated(add);
  await add.click();
  await page.getByLabel("Question in English").fill(question);
  await page.getByLabel("Question in Arabic").fill(question);
  await page.getByLabel("Answer in English").fill("Yes, it is.");
  await page.getByLabel("Answer in Arabic").fill("نعم.");
  await expect(page.getByLabel("Show on product pages")).not.toBeChecked();
  await page.getByLabel("Topic").selectOption("PRODUCTS");
  await page.getByLabel("Show on product pages").check();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText(question)).toBeVisible();

  await page.goto("/en/faq");
  await expect(page.getByText(question)).toBeVisible();
  await page.goto(`/en/p/${PART}`);
  await openTab(page, /^Questions$/);
  await page.getByTestId("questions").getByText(question).click();
  await expect(page.getByTestId("questions")).toContainText("Yes, it is.");
  await page.goto(`/en/p/${CARD}`);
  await openTab(page, /^Questions$/);
  await expect(page.getByTestId("questions")).not.toContainText(question);
});
