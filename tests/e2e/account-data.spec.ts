import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import ar from "../../messages/ar.json";
import en from "../../messages/en.json";
import { expect, test } from "./fixtures";
import { whenHydrated } from "./helpers";
import { PASSWORD, registerAndVerify, uniqueEmail } from "./order-ui";

// Export and deletion (M8b-1, ADR 0043). Every test registers its own throw-away account. The blocking rules and what
// is kept are proven against real PostgreSQL in tests/db/account-data.db.test.ts.
const axe = async (page: Page) => {
  // From the top, like the page matrix: further down, the side menu slides under the sticky header as any content does.
  await page.evaluate(() => window.scrollTo(0, 0));
  return (
    await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()
  ).violations.map((v) => v.id);
};

const MESSAGES = { en, ar } as const;

test.describe("your data", () => {
  test("a guest is sent to sign in", async ({ page }) => {
    await page.goto("/en/account/data");
    await expect(page).toHaveURL(/\/en\/login/);
  });

  for (const locale of ["en", "ar"] as const) {
    test(`${locale}: download the data, then delete the account and lose the sign-in`, async ({
      page,
    }) => {
      const t = MESSAGES[locale].Account.data;
      const errors = MESSAGES[locale].Auth.errors;
      const email = uniqueEmail(`data-${locale}`);
      await registerAndVerify(page, email);
      await page.goto(`/${locale}/account/data`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.title);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
      expect(await axe(page)).toEqual([]);

      const exportForm = page.getByTestId("export-form");
      const exportButton = exportForm.getByRole("button", { name: t.exportSubmit });
      await whenHydrated(exportForm.locator('input[name="password"]'));
      await exportForm.locator('input[name="password"]').fill("not the right password");
      await exportButton.click();
      await expect(exportForm.getByRole("alert")).toHaveText(errors.wrong_current_password);

      await exportForm.locator('input[name="password"]').fill(PASSWORD);
      const downloading = page.waitForEvent("download");
      await exportButton.click();
      const download = await downloading;
      expect(download.suggestedFilename()).toMatch(/^account-data-\d{4}-\d{2}-\d{2}\.json$/);
      const file = JSON.parse(await readFile((await download.path())!, "utf8")) as {
        profile: { email: string };
      };
      expect(file.profile.email).toBe(email);

      const deleteForm = page.getByTestId("delete-form");
      const deleteButton = deleteForm.getByRole("button", { name: t.deleteSubmit });
      await deleteForm.locator('input[name="password"]').fill(PASSWORD);
      await deleteButton.click(); // the box is not ticked
      await expect(deleteForm.getByRole("alert")).toHaveText(t.confirmRequired);
      expect(await axe(page)).toEqual([]);

      await deleteForm.getByRole("checkbox", { name: t.confirm }).check();
      await deleteButton.click();
      await expect(page).toHaveURL(new RegExp(`/${locale}/login\\?deleted=1`));
      await expect(page.getByTestId("account-deleted")).toHaveText(
        MESSAGES[locale].Auth.login.accountDeleted,
      );

      // Signed out for real, and the old details no longer work.
      await page.goto(`/${locale}/account/data`);
      await expect(page).toHaveURL(new RegExp(`/${locale}/login`));
      const submit = page
        .getByRole("button", { name: MESSAGES[locale].Auth.login.submit, exact: true })
        .last();
      await whenHydrated(submit);
      await page.getByLabel(MESSAGES[locale].Auth.fields.email, { exact: true }).fill(email);
      await page.locator('input[name="password"]').fill(PASSWORD);
      await submit.click();
      await expect(
        page.getByRole("alert").filter({ hasText: errors.invalid_credentials }),
      ).toBeVisible();
    });
  }
});
