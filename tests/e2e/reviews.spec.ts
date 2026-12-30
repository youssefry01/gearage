import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import ar from "../../messages/ar.json";
import en from "../../messages/en.json";
import { AUTH_STATE_FILE } from "./e2e-env";
import { codeFrom, waitForEmail } from "./emails";
import { expect, test } from "./fixtures";
import { whenHydrated } from "./helpers";
import { deliverForE2E } from "./restock";

// Reviews and ratings (ADR 0039). Every test registers its own throw-away account (a review is per account and
// these tests write, edit and delete). Rules that need many accounts or odd data (sorting, paging, counters, verified
// purchase, the database refusing bad rows) are proven against real PostgreSQL in tests/db/review.db.test.ts; here the
// same rules are seen through the page. Reviews persist on a long-lived development database, so the tests look for
// THEIR reviewer by a name no one else has and never assert totals.
const PASSWORD = "correct-horse-battery-staple-91";
const PRODUCT = "asus-dual-geforce-rtx-4060-oc-edition-8gb";
const BODY = "Runs cool and quiet under load, and the install was painless.";
let counter = 0;

/** A first name of letters only (the sign-up form refuses digits) that is unique per call. */
function uniqueName(): string {
  const digits = String(Date.now() * 100 + counter++);
  return "Rv" + [...digits].map((d) => "abcdefghij"[Number(d)]).join("");
}

/** A new account; unless told otherwise, the product was already delivered to it. */
async function register(page: Page, first: string, received = true): Promise<void> {
  const email = `${first.toLowerCase()}@example.test`;
  await page.goto("/en/register");
  await whenHydrated(page.getByRole("button", { name: "Create account" }));
  await page.getByLabel("First name").fill(first);
  await page.getByLabel("Last name").fill("Hassan");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Mobile number").fill("010 1234 5678");
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("checkbox", { name: /accept/i }).check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/en\/verify-email$/);
  const code = codeFrom(await waitForEmail(email));
  await whenHydrated(page.getByRole("button", { name: "Verify email" }));
  await page.getByLabel("6-digit code").fill(code);
  await expect(page).toHaveURL(/\/en\/account$/);
  if (received) await deliverForE2E(email, PRODUCT);
}

const productUrl = (locale: "en" | "ar" = "en", query = "?rsort=newest") =>
  `/${locale}/p/${PRODUCT}${query}#reviews`;

async function postReview(page: Page, stars: number, body = BODY, title = "") {
  const form = page.getByTestId("review-form");
  await whenHydrated(form.getByTestId("review-submit"));
  await form
    .getByRole("radio", { name: `${stars} ${stars === 1 ? "star" : "stars"}` })
    .check({ force: true });
  if (title) await form.getByLabel("Headline (optional)").fill(title);
  await form.locator("textarea").fill(body);
  await form.getByTestId("review-submit").click();
}

test.describe("a signed-out visitor", () => {
  test("sees the reviews and a sign-in prompt instead of the form", async ({ page }) => {
    await page.goto(productUrl());
    const reviews = page.getByTestId("reviews");
    await expect(
      reviews.getByRole("heading", { name: "Customer reviews", level: 2 }),
    ).toBeVisible();
    await expect(page.getByTestId("review-form")).toHaveCount(0);
    const signIn = page.getByTestId("review-sign-in");
    await expect(signIn).toBeVisible();
    await expect(signIn).toHaveAttribute("href", /\/en\/login\?next=.*reviews/);
  });

  test("cannot vote: a sign-in link replaces the button", async ({ page }) => {
    await page.goto(`/en/p/nvidia-geforce-rtx-5080-founders-edition-16gb#reviews`);
    // Needs the matrix reviews (seeded on the local database); without them there is nothing to vote on.
    const items = page.getByTestId("review-item");
    test.skip((await items.count()) === 0, "no seeded reviews (no local database)");
    await expect(page.getByTestId("helpful-button")).toHaveCount(0);
    await expect(
      items.first().getByRole("link", { name: "Sign in to mark reviews as helpful" }),
    ).toBeVisible();
  });
});

test.describe("a signed-in shopper", () => {
  test("who never received the product is told who writes reviews, and gets no form", async ({
    page,
  }) => {
    await register(page, uniqueName(), false);
    for (const [locale, words] of [
      ["en", en],
      ["ar", ar],
    ] as const) {
      await page.goto(productUrl(locale));
      await expect(page.getByTestId("review-visitor")).toHaveText(words.Reviews.buyersOnly);
      await expect(page.getByTestId("review-form")).toHaveCount(0);
      const { violations } = await new AxeBuilder({ page })
        .include('[data-testid="reviews"]')
        .analyze();
      expect(violations.map((v) => v.id)).toEqual([]);
    }
  });

  test("is told what is missing, then posts, edits and deletes a review", async ({ page }) => {
    const first = uniqueName();
    await register(page, first);
    await page.goto(productUrl());
    const form = page.getByTestId("review-form");
    await whenHydrated(form.getByTestId("review-submit"));

    // Nothing filled in: both fields explain themselves, and nothing is sent.
    await form.getByTestId("review-submit").click();
    await expect(form.getByText("Choose a star rating.")).toBeVisible();
    await expect(form.getByText("Write your review.")).toBeVisible();
    await form.locator("textarea").fill("too short");
    await form.getByRole("radio", { name: "3 stars" }).check({ force: true });
    await form.getByTestId("review-submit").click();
    await expect(form.getByText("Write at least 10 characters.")).toBeVisible();

    // A good review goes live: a thank-you, the reviewer's own panel, the rating line and the list.
    await postReview(page, 5, BODY, "Quiet and fast");
    await expect(page.getByTestId("review-status")).toHaveText("Thank you. Your review is live.");
    const own = page.getByTestId("own-review");
    await expect(own).toContainText(BODY);
    await expect(page.getByTestId("rating-line")).toBeVisible();
    const mine = page.getByTestId("review-item").filter({ hasText: `${first} H.` });
    await expect(mine).toHaveCount(1);
    await expect(mine).toContainText("Quiet and fast");
    await expect(mine.getByTestId("verified-badge")).toBeVisible();
    // Your own review has no helpful button, only the count.
    await expect(mine.getByTestId("helpful-button")).toHaveCount(0);
    await expect(mine.getByTestId("helpful-count")).toContainText(
      "No one has found this helpful yet",
    );

    // Structured data carries the rating (the counters feed it).
    await page.reload();
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(ld.join(" ")).toContain('"AggregateRating"');

    // It is in "My reviews" too.
    await page.goto("/en/account/reviews");
    await expect(page.getByTestId("my-review").filter({ hasText: BODY })).toHaveCount(1);

    // Edit: the same review changes and says "Edited".
    await page.goto(productUrl());
    const edit = page.getByTestId("review-edit");
    await whenHydrated(edit);
    await edit.click();
    const editForm = page.getByTestId("review-form");
    await editForm.getByRole("radio", { name: "4 stars" }).check({ force: true });
    await editForm.locator("textarea").fill("Changed my mind a little: still very good.");
    await editForm.getByTestId("review-submit").click();
    await expect(page.getByTestId("review-status")).toHaveText("Your changes are saved.");
    await expect(page.getByTestId("review-item").filter({ hasText: `${first} H.` })).toContainText(
      "Edited",
    );

    // Delete asks first; "keep it" changes nothing; delete removes it for good.
    await page.getByTestId("review-delete").click();
    await page.getByRole("button", { name: "Keep it" }).click();
    await expect(page.getByTestId("review-item").filter({ hasText: `${first} H.` })).toHaveCount(1);
    await page.getByTestId("review-delete").click();
    await page.getByTestId("review-confirm-delete").click();
    await expect(page.getByTestId("review-status")).toHaveText("Your review was deleted.");
    await expect(page.getByTestId("review-item").filter({ hasText: `${first} H.` })).toHaveCount(0);
    await expect(page.getByTestId("review-form")).toBeVisible();
  });

  test("writes in Arabic on the Arabic page, and the text is marked Arabic", async ({ page }) => {
    const first = uniqueName();
    await register(page, first);
    await page.goto(productUrl("ar"));
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    const form = page.getByTestId("review-form");
    await whenHydrated(form.getByTestId("review-submit"));
    await form.getByRole("radio", { name: "4 نجوم" }).check({ force: true });
    await form.locator("textarea").fill("كارت ممتاز وهادي جدا والأداء قوي في الألعاب");
    await form.getByTestId("review-submit").click();
    await expect(page.getByTestId("review-status")).toHaveText("شكرًا لك. تقييمك منشور الآن.");
    const item = page.getByTestId("review-item").filter({ hasText: `${first} H.` });
    await expect(item.locator('p [lang="ar"]')).toContainText("كارت ممتاز");
    // Clean up so the product's rating is not skewed run after run.
    await page.getByTestId("review-delete").click();
    await page.getByTestId("review-confirm-delete").click();
    await expect(page.getByTestId("review-status")).toHaveText("تم حذف تقييمك.");
  });

  test("another account marks a review helpful, takes it back, and the count survives a reload", async ({
    page,
    browser,
    baseURL,
  }) => {
    const first = uniqueName();
    await register(page, first);
    await page.goto(productUrl());
    await postReview(page, 5);
    await expect(page.getByTestId("review-status")).toBeVisible();

    // The matrix account (global setup signed it in) is the second person.
    const other = await browser.newContext({ baseURL: baseURL!, storageState: AUTH_STATE_FILE });
    const consent = encodeURIComponent(JSON.stringify({ v: 1, analytics: false, ts: 1 }));
    await other.addCookies([{ name: "consent", value: consent, url: baseURL! }]);
    const second = await other.newPage();
    try {
      await second.goto(productUrl());
      const item = () => second.getByTestId("review-item").filter({ hasText: `${first} H.` });
      const button = item().getByTestId("helpful-button");
      await whenHydrated(button);
      await expect(button).toHaveAttribute("aria-pressed", "false");
      // The button changes at once; a reload before the vote is saved would cancel it.
      const saved = second.waitForResponse((r) => "next-action" in r.request().headers());
      await button.click();
      await (await saved).finished();
      await expect(button).toHaveAttribute("aria-pressed", "true");
      await expect(item().getByTestId("helpful-count")).toContainText(
        "1 person found this helpful",
      );
      await second.reload();
      await expect(item().getByTestId("helpful-button")).toHaveAttribute("aria-pressed", "true");
      await item().getByTestId("helpful-button").click();
      await expect(item().getByTestId("helpful-count")).toContainText(
        "No one has found this helpful yet",
      );
    } finally {
      await other.close();
    }
    // Clean up.
    await page.reload();
    await page.getByTestId("review-delete").click();
    await page.getByTestId("review-confirm-delete").click();
    await expect(page.getByTestId("review-status")).toBeVisible();
  });

  test("sort links change the order and mark the current one", async ({ page }) => {
    await page.goto(`/en/p/nvidia-geforce-rtx-5080-founders-edition-16gb#reviews`);
    const items = page.getByTestId("review-item");
    test.skip((await items.count()) < 2, "needs the seeded matrix reviews (local database)");
    await expect(page.getByTestId("review-sort-helpful")).toHaveAttribute("aria-current", "true");
    await page.getByTestId("review-sort-lowest").click();
    await expect(page).toHaveURL(/rsort=lowest/);
    await expect(page.getByTestId("review-sort-lowest")).toHaveAttribute("aria-current", "true");
    await expect(items.first()).toContainText("Coil whine");
    await page.getByTestId("review-sort-highest").click();
    await expect(items.first()).toContainText("Quiet and fast");
  });
});

test("the reviews block has no accessibility violations (signed out and signed in)", async ({
  page,
}) => {
  await page.goto(productUrl());
  let results = await new AxeBuilder({ page }).include('[data-testid="reviews"]').analyze();
  expect(results.violations).toEqual([]);
  await register(page, uniqueName());
  await page.goto(productUrl());
  await whenHydrated(page.getByTestId("review-submit"));
  results = await new AxeBuilder({ page }).include('[data-testid="reviews"]').analyze();
  expect(results.violations).toEqual([]);
});
