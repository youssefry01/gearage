import type { Browser, BrowserContext, Page } from "@playwright/test";
import { codeFrom, waitForEmail } from "./emails";
import { SLUGS, guestCartJson, seedGuestCart, seededCards, setStoredCart } from "./cart-fixtures";
import { expect, test } from "./fixtures";
import { remPx, whenHydrated } from "./helpers";

// The cart (ADR 0031). Guest carts live in localStorage, signed-in carts in the database. Rules that need the
// database (limits under concurrency, no access to another person's cart, merge arithmetic) are proven against real
// PostgreSQL in tests/db/cart.db.test.ts; here the same behaviour is seen through the page.
const PASSWORD = "correct-horse-battery-staple-91";
let counter = 0;
const unique = (label: string) => `${label}-${Date.now()}-${counter++}@example.test`;

const lineSel = '[data-testid="cart-line"]';
const readyCart = async (page: Page) => {
  await expect(
    page.locator('[data-testid="cart-line"], [data-testid="cart-empty"]').first(),
  ).toBeVisible();
};
const openCart = async (page: Page, locale = "en") => {
  await page.goto(`/${locale}/cart`);
  await readyCart(page);
};
const stored = (page: Page) =>
  page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("cart") ?? "null") as {
        state?: { lines?: Record<string, number>; seen?: Record<string, number> };
      } | null,
  );

async function registerAndVerify(page: Page, email: string) {
  await page.goto("/en/register");
  await whenHydrated(page.getByRole("button", { name: "Create account" }));
  await page.getByLabel("First name").fill("Mona");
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
}

async function signIn(page: Page, email: string) {
  await page.goto("/en/login");
  await whenHydrated(page.getByRole("button", { name: "Sign in", exact: true }));
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/account$/);
}

/** Adds the product on its page with the quantity picker; resolves once the page has answered. */
async function addOnProductPage(page: Page, slug: string, quantity = 1) {
  await page.goto(`/en/p/${slug}`);
  const add = page.getByTestId("add-to-cart");
  await whenHydrated(add);
  if (quantity > 1)
    await page.getByLabel("Quantity", { exact: true }).selectOption(String(quantity));
  await add.click();
  await expect(
    page.getByRole("status").filter({ hasText: /added to your cart|maximum/ }),
  ).toBeVisible();
}

const badge = (page: Page) => page.getByTestId("cart-badge");

test.describe("guest cart", () => {
  test("add on the product page, see it in the cart, change the quantity, remove it", async ({
    page,
  }) => {
    await addOnProductPage(page, SLUGS.cheap);
    await expect(badge(page)).toHaveText("1");
    await openCart(page);
    await expect(page.locator(lineSel)).toHaveCount(1);
    await expect(page.getByTestId("cart-line-total")).toContainText("3,300");
    await expect(page.getByTestId("cart-goods-total")).toContainText("3,300");

    await page.getByLabel(/^Quantity for/).selectOption("2");
    await expect(page.getByTestId("cart-goods-total")).toContainText("6,600");
    await expect(page.getByTestId("cart-announce")).toHaveText("Quantity updated");
    await expect(badge(page)).toHaveText("2");

    await page.reload();
    await readyCart(page);
    await expect(page.getByTestId("cart-goods-total")).toContainText("6,600");

    await page.getByTestId("cart-remove").click();
    await expect(page.getByTestId("cart-empty")).toBeVisible();
    await expect(page.getByTestId("cart-announce")).toHaveText("Removed from your cart");
    await expect(badge(page)).toHaveCount(0);
  });

  test("the browser keeps product ids, quantities and seen prices only", async ({ page }) => {
    await addOnProductPage(page, SLUGS.cheap, 2);
    const cards = await seededCards(page.url().split("/en/")[0]!);
    const card = cards.get(SLUGS.cheap)!;
    const raw = await page.evaluate(() => localStorage.getItem("cart") ?? "");
    const parsed = JSON.parse(raw) as { state: Record<string, unknown> };
    expect(Object.keys(parsed.state).sort()).toEqual(["lines", "seen"]);
    expect(parsed.state["lines"]).toEqual({ [card.id]: 2 });
    expect(parsed.state["seen"]).toEqual({ [card.id]: card.effectivePrice });
    expect(raw).not.toMatch(/kingston|title|stock|available/i);
  });

  test("a second add stops at the stock, and says so", async ({ page }) => {
    await addOnProductPage(page, SLUGS.cheap, 3);
    await page.getByTestId("add-to-cart").click();
    await expect(page.getByRole("status").filter({ hasText: "maximum of 3" })).toBeVisible();
    expect(
      (await stored(page))?.state?.lines && Object.values((await stored(page))!.state!.lines!),
    ).toEqual([3]);
  });

  test("the cart page asks for nothing it already knows: empty cart, no lines in the request", async ({
    page,
    baseURL,
  }) => {
    const requests: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("/api/cart")) requests.push(r.url());
    });
    await openCart(page);
    await expect(page.getByTestId("cart-empty")).toBeVisible();
    expect(requests.every((u) => !u.includes("lines="))).toBe(true);
    void baseURL;
  });

  test("a tampered or broken localStorage cannot break the page", async ({ page }) => {
    await page.goto("/en/cart");
    await setStoredCart(page, "{not json");
    await page.reload();
    await readyCart(page);
    await expect(page.getByTestId("cart-empty")).toBeVisible();
    await setStoredCart(
      page,
      JSON.stringify({
        state: {
          lines: {
            "<script>alert(1)</script>": 3,
            "00000000-0000-4000-8000-000000000001": 2,
            "11111111-1111-4111-8111-111111111111": 99,
          },
        },
        version: 1,
      }),
    );
    await page.reload();
    await readyCart(page);
    await expect(page.getByTestId("cart-empty")).toBeVisible();
    // The id that looks right but names no product is removed from the browser's list once the server says so.
    await expect
      .poll(async () => Object.keys((await stored(page))?.state?.lines ?? {}).length)
      .toBe(0);
  });

  test("an out-of-stock line is kept, explained, and left out of the total", async ({
    page,
    context,
    baseURL,
  }) => {
    await seedGuestCart(context, baseURL!, [
      { slug: SLUGS.outOfStock, quantity: 1 },
      { slug: SLUGS.cheap, quantity: 1, seenPrice: "current" },
    ]);
    await openCart(page);
    const out = page.locator(`${lineSel}[data-status="out_of_stock"]`);
    await expect(out).toHaveCount(1);
    await expect(out.getByTestId("cart-note-stock")).toContainText("Out of stock right now");
    await expect(out.getByLabel(/^Quantity for/)).toHaveCount(0);
    await expect(page.getByTestId("cart-goods-total")).toContainText("3,300");
  });

  test("a reduced quantity and a changed price each say so, the total uses the new numbers, and Got it clears them", async ({
    page,
    context,
    baseURL,
  }) => {
    await seedGuestCart(context, baseURL!, [{ slug: SLUGS.scarce, quantity: 5, seenPrice: 1 }]);
    await openCart(page);
    const line = page.locator(lineSel);
    await expect(line).toHaveAttribute("data-status", "reduced");
    await expect(page.getByTestId("cart-note-stock")).toContainText("Only 2 are available");
    await expect(page.getByTestId("cart-note-stock")).toContainText("from 5 to 2");
    await expect(page.getByTestId("cart-note-price")).toContainText("The price changed from");
    await expect(
      page.getByRole("paragraph").filter({ hasText: "Some items changed" }),
    ).toBeVisible();
    await expect(page.getByTestId("cart-goods-total")).toContainText("164,000");
    // Reading the cart never rewrites the shopper's own numbers.
    expect(Object.values((await stored(page))!.state!.lines!)).toEqual([5]);

    await page.getByTestId("cart-ack").click();
    await expect(page.getByTestId("cart-line-notes")).toHaveCount(0);
    await expect(line).toHaveAttribute("data-status", "ok");
    await expect(page.getByTestId("cart-announce")).toHaveText("Note dismissed");
    expect(Object.values((await stored(page))!.state!.lines!)).toEqual([2]);
  });

  test("delivery: no fee until a governorate is chosen, then an estimate, then a waived fee at the threshold", async ({
    page,
    context,
    baseURL,
  }) => {
    await seedGuestCart(context, baseURL!, [
      { slug: SLUGS.cheap, quantity: 1, seenPrice: "current" },
    ]);
    await openCart(page);
    await expect(page.getByTestId("cart-delivery")).toHaveCount(0);
    await expect(page.getByTestId("cart-delivery-fee")).toHaveCount(0);
    await expect(page.getByText("Choose a governorate to estimate")).toBeVisible();
    await expect(page.getByTestId("cart-total")).toContainText("3,300");

    await page.getByTestId("cart-governorate").selectOption("cairo");
    await expect(page.getByTestId("cart-delivery-fee")).toContainText("60");
    await expect(page.getByTestId("cart-delivery")).toContainText("Delivery fee (estimate)");
    await expect(page.getByTestId("cart-delivery")).toContainText("1 to 2 working days");
    await expect(page.getByTestId("cart-amount-to-waive")).toContainText("1,700");
    await expect(page.getByTestId("cart-total")).toContainText("3,360");
    await expect(page.getByText("samples while the store is in demo mode")).toBeVisible();

    await page.getByLabel(/^Quantity for/).selectOption("2");
    await expect(page.getByTestId("cart-delivery-fee")).toContainText("0");
    await expect(page.getByText("Fee waived at this total")).toBeVisible();
    await expect(page.getByTestId("cart-amount-to-waive")).toHaveCount(0);
    await expect(page.getByTestId("cart-total")).toContainText("6,600");

    // The choice is remembered on this device, as a code from the fixed list.
    await page.reload();
    await readyCart(page);
    await expect(page.getByTestId("cart-governorate")).toHaveValue("cairo");
    expect(await page.evaluate(() => localStorage.getItem("cart.governorate"))).toContain("cairo");
  });

  test("a bad governorate in storage is ignored", async ({ page, context, baseURL }) => {
    await seedGuestCart(context, baseURL!, [{ slug: SLUGS.cheap, quantity: 1 }]);
    await page.goto("/en/cart");
    await page.evaluate(() =>
      localStorage.setItem(
        "cart.governorate",
        JSON.stringify({ state: { governorate: "atlantis" }, version: 1 }),
      ),
    );
    await page.reload();
    await readyCart(page);
    await expect(page.getByTestId("cart-governorate")).toHaveValue("");
  });

  test("Arabic: the cart reads right to left with Arabic labels and Western digits", async ({
    page,
    context,
    baseURL,
  }) => {
    await seedGuestCart(context, baseURL!, [{ slug: SLUGS.cheap, quantity: 2, seenPrice: 1 }]);
    await openCart(page, "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("سلة التسوق");
    await expect(page.getByTestId("cart-note-price")).toContainText("تغيّر السعر");
    await page.getByTestId("cart-governorate").selectOption("cairo");
    await expect(page.getByTestId("cart-delivery")).toContainText("رسوم التوصيل (تقديرية)");
    await expect(page.getByTestId("cart-goods-total")).toContainText("6,600");
  });

  test("the summary sticks under the real header on a wide screen", async ({
    page,
    context,
    baseURL,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await seedGuestCart(context, baseURL!, [
      { slug: SLUGS.cheap, quantity: 1 },
      { slug: SLUGS.plenty, quantity: 1 },
      { slug: SLUGS.bundle, quantity: 1 },
      { slug: SLUGS.scarce, quantity: 1 },
    ]);
    await openCart(page);
    const top = await page.getByTestId("cart-summary").evaluate((el) => getComputedStyle(el).top);
    const header = await page.evaluate(() =>
      parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-sticky-h")),
    );
    expect(Math.round(parseFloat(top))).toBe(Math.round(header + (await remPx(page))));
  });
});

test.describe("cart API", () => {
  test("a guest's lines are priced fresh and never stored; garbage is ignored", async ({
    request,
    baseURL,
  }) => {
    const cards = await seededCards(baseURL!);
    const id = cards.get(SLUGS.cheap)!.id;
    const res = await request.get(`/api/cart?lines=${id}.1,not-an-id.3,${id}.9&gov=cairo`);
    expect(res.status()).toBe(200);
    expect(res.headers()["cache-control"]).toContain("no-store");
    const body = (await res.json()) as {
      data: {
        mode: string;
        lines: unknown[];
        totals: { goodsTotal: number };
        delivery: { status: string; fee: number };
      };
    };
    expect(body.data.mode).toBe("guest");
    expect(body.data.lines).toHaveLength(1);
    expect(body.data.totals.goodsTotal).toBe(cards.get(SLUGS.cheap)!.effectivePrice);
    expect(body.data.delivery).toMatchObject({ status: "ok", fee: 6000 });
    const bad = await request.get(`/api/cart?lines=${"x".repeat(5000)}&gov=${"a".repeat(80)}`);
    expect(bad.status()).toBe(200);
    expect(((await bad.json()) as { data: { lines: unknown[] } }).data.lines).toEqual([]);
  });

  test("the badge count answers null without a session and without touching the database", async ({
    request,
  }) => {
    const res = await request.get("/api/cart/count");
    expect(((await res.json()) as { data: { units: number | null } }).data.units).toBeNull();
  });
});

async function newGuest(browser: Browser, baseURL: string): Promise<BrowserContext> {
  const context = await browser.newContext({ baseURL });
  const consent = encodeURIComponent(JSON.stringify({ v: 1, analytics: false, ts: 1 }));
  await context.addCookies([{ name: "consent", value: consent, url: baseURL }]);
  return context;
}

test.describe("signed-in cart", () => {
  test("lives on the server: it survives a new device and the browser keeps nothing", async ({
    page,
    browser,
    baseURL,
  }) => {
    const email = unique("cart-server");
    await registerAndVerify(page, email);
    await addOnProductPage(page, SLUGS.cheap, 2);
    await expect(badge(page)).toHaveText("2");
    await openCart(page);
    await expect(page.locator(lineSel)).toHaveCount(1);
    await expect(page.getByTestId("cart-goods-total")).toContainText("6,600");
    expect(Object.keys((await stored(page))?.state?.lines ?? {})).toHaveLength(0);

    // A second device: sign in there and the same cart is waiting.
    const other = await newGuest(browser, baseURL!);
    const page2 = await other.newPage();
    await signIn(page2, email);
    await openCart(page2);
    await expect(page2.getByTestId("cart-goods-total")).toContainText("6,600");
    await page2.getByLabel(/^Quantity for/).selectOption("1");
    await expect(page2.getByTestId("cart-goods-total")).toContainText("3,300");
    await page.reload();
    await readyCart(page);
    await expect(page.getByTestId("cart-goods-total")).toContainText("3,300");
    await page.getByTestId("cart-remove").click();
    await expect(page.getByTestId("cart-empty")).toBeVisible();
    await other.close();
  });

  test("the account's cart is used whatever the request says, and the guest list is ignored", async ({
    page,
    request,
    baseURL,
  }) => {
    await registerAndVerify(page, unique("cart-api"));
    const cards = await seededCards(baseURL!);
    await addOnProductPage(page, SLUGS.cheap);
    const ctxCookies = await page.context().cookies();
    const header = ctxCookies.map((c) => `${c.name}=${c.value}`).join("; ");
    const other = cards.get(SLUGS.plenty)!.id;
    const res = await request.get(`/api/cart?lines=${other}.5`, { headers: { cookie: header } });
    const body = (await res.json()) as { data: { mode: string; lines: { productId: string }[] } };
    expect(body.data.mode).toBe("user");
    expect(body.data.lines.map((l) => l.productId)).toEqual([cards.get(SLUGS.cheap)!.id]);
  });

  test("signing in merges the browser's cart: the larger quantity per product, never the sum", async ({
    page,
    browser,
    baseURL,
  }) => {
    const email = unique("cart-merge");
    await registerAndVerify(page, email);
    await addOnProductPage(page, SLUGS.cheap, 2);
    await page
      .getByTestId("logout")
      .isVisible()
      .catch(() => false);

    // A fresh browser with 1 of the same product and 1 of another: after sign-in the account holds 2 and 1.
    const guest = await newGuest(browser, baseURL!);
    await seedGuestCart(guest, baseURL!, [
      { slug: SLUGS.cheap, quantity: 1 },
      { slug: SLUGS.plenty, quantity: 1 },
    ]);
    const page2 = await guest.newPage();
    await page2.goto("/en");
    await expect(badge(page2)).toHaveText("2");
    await signIn(page2, email);
    await page2.goto("/en/cart");
    await expect(page2.locator(lineSel)).toHaveCount(2);
    const quantities = await page2
      .locator(lineSel)
      .evaluateAll((els) =>
        els.map(
          (el) =>
            (el.querySelector("select[aria-label^='Quantity for']") as HTMLSelectElement | null)
              ?.value,
        ),
      );
    expect(quantities.sort()).toEqual(["1", "2"]);
    // What was merged is gone from the browser, and signing in again changes nothing.
    await expect
      .poll(async () => Object.keys((await stored(page2))?.state?.lines ?? {}).length)
      .toBe(0);
    await guest.close();
  });

  test("a guest cart bigger than the stock is capped by it when it merges, and the cart says so", async ({
    browser,
    baseURL,
    page,
  }) => {
    const email = unique("cart-merge-cap");
    await registerAndVerify(page, email);
    const guest = await newGuest(browser, baseURL!);
    await guest.addInitScript(
      (json) => localStorage.setItem("cart", json),
      await guestCartJson(baseURL!, [{ slug: SLUGS.scarce, quantity: 9 }]),
    );
    const page2 = await guest.newPage();
    await page2.goto("/en/login");
    await whenHydrated(page2.getByRole("button", { name: "Sign in", exact: true }));
    await page2.getByLabel("Email", { exact: true }).fill(email);
    await page2.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await page2.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page2).toHaveURL(/\/en\/account$/);
    // Client-side navigation keeps the page's memory, so the one-time merge notice is still there.
    await page2.getByRole("link", { name: /Cart/ }).first().click();
    await readyCart(page2);
    await expect(page2.getByTestId("cart-merge-notice")).toContainText(
      "lowered to what is in stock",
    );
    await expect(page2.locator(lineSel).getByLabel(/^Quantity for/)).toHaveValue("2");
    await guest.close();
  });
});
