import AxeBuilder from "@axe-core/playwright";
import { waitForEmail } from "./emails";
import { expect, test } from "./fixtures";
import { openTab, whenHydrated } from "./helpers";
import { registerAndVerify, uniqueEmail } from "./order-ui";
import { signInAsStaff } from "./staff-ui";

const SLUG = "logitech-g640-large-cloth-gaming-mouse-pad";

test("a shopper asks, staff answer, and the answer stands on the page", async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(120_000);
  const email = uniqueEmail("asks");
  const question = `Can I wash it, model ${Date.now()}?`;
  await registerAndVerify(page, email);
  await page.goto(`/en/p/${SLUG}`);
  await openTab(page, /Questions/);
  await whenHydrated(page.getByTestId("ask-send"));
  await page.getByTestId("ask-text").fill("short");
  await page.getByTestId("ask-send").click();
  await expect(page.getByTestId("ask").getByRole("alert")).toHaveText(/at least 10/);
  await page.getByTestId("ask-text").fill(question);
  await page.getByTestId("ask-send").click();
  await expect(page.getByTestId("ask").getByRole("status")).toHaveText(/We answer by email/);
  await expect(page.getByTestId("questions")).not.toContainText(question);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);

  const office = await browser.newContext({ baseURL });
  const staff = await office.newPage();
  await signInAsStaff(staff, "staff");
  await staff.goto("/en/admin/questions?view=all");
  const row = staff.getByTestId("admin-question").filter({ hasText: question });
  await whenHydrated(row.getByRole("button", { name: "Publish the answer" }));
  await row.getByLabel("Your answer").fill("Yes, by hand.\nLet it dry flat.");
  await row.getByRole("button", { name: "Publish the answer" }).click();
  await expect(row.getByRole("button", { name: "Change the answer" })).toBeVisible();
  await office.close();

  const mail = await waitForEmail(email, 2);
  expect(mail.text).toContain("Yes, by hand.");
  // Only the part after # differs from the open page, which alone would not load it again.
  await page.goto(`/en/p/${SLUG}#questions`);
  await page.reload();
  await expect(page.getByTestId("question-list")).toContainText(question);
  await expect(page.getByTestId("question-list")).toContainText("Asked by Mona H.");
});

test("a guest is asked to sign in, and comes back to the questions", async ({ page }) => {
  await page.goto(`/ar/p/${SLUG}#questions`);
  await page.getByRole("link", { name: "سجّل الدخول لتسأل" }).click();
  await expect(page).toHaveURL(/\/ar\/login\?next=.*questions/);
});
