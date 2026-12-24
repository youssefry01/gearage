import { mkdir, writeFile } from "node:fs/promises";
import { chromium, expect, type FullConfig } from "@playwright/test";
import { codeFrom, waitForEmail } from "./emails";
import { AUTH_STATE_FILE, MATRIX_ORDER_FILE } from "./e2e-env";
import { seedMatrixReviews } from "./reviews-seed";
import { seedMatrixWishlist } from "./wishlist-seed";
import { fillAndSaveAddress } from "./address-ui";
import { guestCartJson, setStoredCart } from "./cart-fixtures";
import { signOut, whenHydrated } from "./helpers";
import { restockForE2E } from "./restock";

const KEYBOARD_SLUG = "redragon-k552-kumara-mechanical-gaming-keyboard-tkl";
const BUNDLE_SLUG = "budget-gaming-pc-ryzen-5-5600-rtx-4060";

/**
 * Runs once, after the web server is up and before any test.
 *
 *  1. WARM-UP. The first request to /login initializes Better Auth and the database connection pool; the first Server
 *     Action loads Argon2. On a cold production server that first request took about 3x longer than a warm one (HANDOFF
 *     section 11c) and made the first test that touched /login time out on its first attempt. A security test must not
 *     depend on retries, so the cold work is done here, and its duration is printed so a regression is visible.
 *     The warm-up also performs one real sign-out and sign-in (and one sign-in for an unknown address), so Better Auth's
 *     sign-in path, Argon2 verification and the session hooks are warm too.
 *  2. A SIGNED-IN SESSION for the specs that audit pages behind login (the accessibility and responsive matrices):
 *     one throw-away account is registered and verified through the real UI and its cookies are saved to disk.
 */
export default async function globalSetup(config: FullConfig): Promise<void> {
  const project = config.projects[0]!;
  const baseURL = project.use.baseURL!;
  const browser = await chromium.launch(project.use.launchOptions ?? {});
  const context = await browser.newContext({ baseURL });
  const consent = encodeURIComponent(JSON.stringify({ v: 1, analytics: false, ts: 1 }));
  await context.addCookies([{ name: "consent", value: consent, url: baseURL }]);
  const page = await context.newPage();
  page.setDefaultTimeout(120_000);
  const hydrated = (name: string) =>
    expect
      .poll(
        () =>
          page
            .getByRole("button", { name, exact: true })
            .evaluate((el) => Object.keys(el).some((k) => k.startsWith("__reactProps"))),
        { timeout: 120_000 },
      )
      .toBe(true);

  const t0 = performance.now();
  await page.goto("/en/login");
  const first = performance.now() - t0;
  const t1 = performance.now();
  await page.goto("/en/login");
  const second = performance.now() - t1;
  console.log(
    `e2e warm-up: first GET /en/login ${Math.round(first)} ms (cold), second ${Math.round(second)} ms (warm)`,
  );

  // Register and verify one account through the UI: exercises Better Auth, the database, Argon2, the outbox, cookies.
  const email = `matrix-${Date.now()}@example.test`;
  await page.goto("/en/register");
  await hydrated("Create account");
  await page.getByLabel("First name").fill("Matrix");
  await page.getByLabel("Last name").fill("Tester");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Mobile number").fill("01012345678");
  await page.getByLabel("Password", { exact: true }).fill("correct-horse-battery-staple-91");
  await page.getByRole("checkbox", { name: /accept/i }).check();
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL(/\/en\/verify-email$/);
  await page.getByLabel("6-digit code").fill(codeFrom(await waitForEmail(email)));
  await page.waitForURL(/\/en\/account$/);

  // Sign out and sign in again for real. Registration warmed Argon2 HASHING; a sign-in is a different path (Better Auth's
  // sign-in, Argon2 VERIFY, the session create hooks with the device label, the lockout bookkeeping). The first test that
  // touched it after a cold start failed once on the first repeat (HANDOFF issue 108), so it is exercised here, twice:
  // an address with no account (the dummy-hash path) and the real credentials.
  const loginPassword = "correct-horse-battery-staple-91";
  const signIn = async (address: string, password: string) => {
    await page.goto("/en/login");
    await hydrated("Sign in");
    await page.getByLabel("Email", { exact: true }).fill(address);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
  };
  await signOut(page);
  const warmT = performance.now();
  await signIn(`ghost-${Date.now()}@example.test`, "not-the-password-0000");
  await page.locator("form [role=alert]").first().waitFor();
  await signIn(email, loginPassword);
  await page.waitForURL(/\/en\/account$/);
  const signInMs = performance.now() - warmT;
  // The signed-in pages the specs hit first, so their first render is not the cold one.
  for (const path of ["/en/account/profile", "/en/account/security"]) await page.goto(path);
  console.log(
    `e2e warm-up: wrong-address sign-in plus real sign-in took ${Math.round(signInMs)} ms`,
  );

  // One saved address, so the signed-in checkout page in the matrices has something to show (M6b-2).
  await page.goto("/en/account/addresses");
  const add = page.getByTestId("address-add");
  await whenHydrated(add);
  await add.click();
  await fillAndSaveAddress(page);
  await expect(page.getByTestId("address-card")).toHaveCount(1);

  // One placed order (a bundle and a part), so the order list and the order page have something real to show in the
  // matrices (M6b-2b). Stock first: a long-lived development database runs out of keyboards after enough runs.
  await restockForE2E(KEYBOARD_SLUG);
  // The bundle itself: tops up EVERY part (board, CPU, case, PSU, RAM, SSD, GPU). Each run buys one bundle and the seed
  // keeps only a handful of some parts, so restocking just the GPU left the bundle unavailable after a few runs and
  // the checkout button disabled (found in M8a-1b).
  await restockForE2E(BUNDLE_SLUG);
  await page.goto("/en/cart");
  await setStoredCart(
    page,
    await guestCartJson(baseURL, [
      { slug: KEYBOARD_SLUG, quantity: 1 },
      { slug: BUNDLE_SLUG, quantity: 1 },
    ]),
  );
  await page.goto("/en/checkout");
  await expect(page.getByTestId("checkout-items").locator("li")).toHaveCount(2);
  await expect(page.getByTestId("checkout-address-option")).toBeChecked();
  await page.getByTestId("checkout-terms").check();
  await page.getByTestId("checkout-place-order").click();
  await page.waitForURL(/\/en\/checkout\/confirmation\/[0-9a-f-]{36}$/);
  const orderId = /confirmation\/([0-9a-f-]{36})$/.exec(page.url())![1]!;
  const orderNumber = Number((await page.getByTestId("order-number").innerText()).trim());

  // A second order, paid by card and left WAITING on the stand-in gateway page (M7a-2), so the payment pages and the
  // order page of an unpaid card order have something real to show in the matrices.
  await restockForE2E(KEYBOARD_SLUG);
  await page.goto("/en/cart");
  await setStoredCart(page, await guestCartJson(baseURL, [{ slug: KEYBOARD_SLUG, quantity: 1 }]));
  await page.goto("/en/checkout");
  await expect(page.getByTestId("checkout-items").locator("li")).toHaveCount(1);
  await expect(page.getByTestId("checkout-address-option")).toBeChecked();
  await page.getByTestId("checkout-method-card").check();
  await page.getByTestId("checkout-terms").check();
  await page.getByTestId("checkout-place-order").click();
  await page.waitForURL(/\/en\/checkout\/mock-gateway\/[0-9a-f-]{36}$/);
  const cardPaymentId = /mock-gateway\/([0-9a-f-]{36})$/.exec(page.url())![1]!;
  const cardBack = await page.getByTestId("mock-back").getAttribute("href");
  const cardOrderId = /payment-return\/([0-9a-f-]{36})$/.exec(cardBack ?? "")![1]!;

  // Sample reviews for the product pages and "My reviews" in the matrices (M8a-1). Plain SQL, local database only.
  await seedMatrixReviews(email);
  // A saved part and bundle and one waiting stock alert for the wishlist and notifications pages (M8a-2b).
  await seedMatrixWishlist(email);

  await mkdir("tests/.auth", { recursive: true });
  await writeFile(
    MATRIX_ORDER_FILE,
    JSON.stringify({ orderId, number: orderNumber, cardOrderId, cardPaymentId }),
  );
  await context.storageState({ path: AUTH_STATE_FILE });
  await writeFile(
    "tests/.auth/warmup.json",
    JSON.stringify({
      firstLoginMs: Math.round(first),
      secondLoginMs: Math.round(second),
      signInMs: Math.round(signInMs),
    }),
  );
  await browser.close();
}
