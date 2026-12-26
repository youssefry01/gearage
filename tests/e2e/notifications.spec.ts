import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import ar from "../../messages/ar.json";
import en from "../../messages/en.json";
import { expect, test } from "./fixtures";
import { whenHydrated } from "./helpers";
import { registerAndVerify, uniqueEmail } from "./order-ui";

// Notification choices (M8a-2a, ADR 0041). Every test registers its own throw-away account: consent is per account and
// these tests change it. The rules (history written by a trigger, idempotence, CHECKs) are proven against real
// PostgreSQL in tests/db/notifications.db.test.ts; here the same rules are seen through the page, in both languages.
const axe = async (page: Page) =>
  (
    await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()
  ).violations.map((v) => v.id);

const NAV = { en: en.Account.nav.notifications, ar: ar.Account.nav.notifications };
const TEXT = {
  en: { ...en.Account.notifications, nav: NAV.en },
  ar: { ...ar.Account.notifications, nav: NAV.ar },
} as const;

test.describe("notifications", () => {
  test("a guest is sent to sign in", async ({ page }) => {
    await page.goto("/en/account/notifications");
    await expect(page).toHaveURL(/\/en\/login/);
  });

  for (const locale of ["en", "ar"] as const) {
    test(`${locale}: the choice starts off, saves, persists, shows its history and can be withdrawn`, async ({
      page,
    }) => {
      const t = TEXT[locale];
      await registerAndVerify(page, uniqueEmail(`notify-${locale}`));
      await page.goto(`/${locale}/account/notifications`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.title);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
      await expect(page.getByTestId("account-nav-notifications")).toHaveAttribute(
        "aria-current",
        "page",
      );
      if (locale === "ar") await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

      // What cannot be switched off is said in words and has no control.
      await expect(page.getByText(t.alwaysOrders)).toBeVisible();
      await expect(page.getByText(t.alwaysSecurity)).toBeVisible();

      const box = page.getByRole("checkbox", { name: t.marketingLabel });
      const save = page.getByTestId("notifications-save");
      await whenHydrated(save);
      await expect(box).not.toBeChecked();
      await expect(save).toBeDisabled(); // nothing to save yet
      const history = page.getByTestId("consent-history").locator("li");
      await expect(history).toHaveCount(1);
      await expect(history.first()).toContainText(t.historyWithdrawn);
      await expect(history.first()).toContainText(t.sourceRegister);
      expect(await axe(page)).toEqual([]);

      await box.check();
      await expect(save).toBeEnabled();
      await save.click();
      await expect(page.getByTestId("notifications-saved")).toHaveText(t.savedOn);
      await expect(history).toHaveCount(2);
      await expect(history.first()).toContainText(t.historyGranted);
      await expect(history.first()).toContainText(t.sourceAccount);
      await expect(save).toBeDisabled();
      expect(await axe(page)).toEqual([]);

      // Persisted, not just client state.
      await page.reload();
      await expect(page.getByRole("checkbox", { name: t.marketingLabel })).toBeChecked();

      await whenHydrated(page.getByTestId("notifications-save"));
      await page.getByRole("checkbox", { name: t.marketingLabel }).uncheck();
      await page.getByTestId("notifications-save").click();
      await expect(page.getByTestId("notifications-saved")).toHaveText(t.savedOff);
      await expect(history).toHaveCount(3);
      await expect(history.first()).toContainText(t.historyWithdrawn);
    });
  }

  test("the registration choice is the first history row, and Notifications is in both account menus", async ({
    page,
  }) => {
    const email = uniqueEmail("notify-reg");
    await page.goto("/en/register");
    await whenHydrated(page.getByRole("button", { name: "Create account" }));
    await page.getByLabel("First name").fill("Mona");
    await page.getByLabel("Last name").fill("Hassan");
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel("Mobile number").fill("010 1234 5678");
    await page.getByLabel("Password", { exact: true }).fill("correct-horse-battery-staple-91");
    await page.getByRole("checkbox", { name: /accept/i }).check();
    await page.getByRole("checkbox", { name: /news and offers/i }).check();
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/en\/verify-email$/);
    const { codeFrom, waitForEmail } = await import("./emails");
    await whenHydrated(page.getByRole("button", { name: "Verify email" }));
    await page.getByLabel("6-digit code").fill(codeFrom(await waitForEmail(email)));
    await expect(page).toHaveURL(/\/en\/account$/);
    await page.getByTestId("account-nav-notifications").click();
    await expect(page).toHaveURL(/\/en\/account\/notifications$/);
    await expect(page.getByRole("checkbox", { name: TEXT.en.marketingLabel })).toBeChecked();
    await expect(page.getByTestId("consent-history").locator("li")).toHaveCount(1);
    await expect(page.getByTestId("consent-history")).toContainText(TEXT.en.historyGranted);
    await expect(page.getByTestId("consent-history")).toContainText(TEXT.en.sourceRegister);
    // The header menu lists it too.
    // Wait for the signed-in header (see addresses.spec.ts).
    await expect(page.getByTestId("account-menu-trigger")).toContainText("Hello,");
    await page.getByTestId("account-menu-trigger").click();
    await expect(
      page.getByTestId("account-menu-panel").getByRole("link", { name: TEXT.en.nav }),
    ).toBeVisible();
  });
});
