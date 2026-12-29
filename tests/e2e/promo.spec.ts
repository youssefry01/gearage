import type { Page } from "@playwright/test";
import { codeFrom, waitForEmail } from "./emails";
import { SLUGS, seedGuestCart, seededCards } from "./cart-fixtures";
import { expect, test } from "./fixtures";
import { setQuantity, whenHydrated } from "./helpers";

// Promo codes in the cart (ADR 0032). The rules (dates to the instant, limits under concurrency, redemption in
// the order transaction) are proven against real PostgreSQL in tests/db/promo.db.test.ts and in the pure unit tests;
// here the same behaviour is seen through the page. The sample codes come from the seed and are ILLUSTRATIVE:
// SAVE200 (200 EGP off 3,000+), WELCOME10 (10%, cap 500, min 2,000), PERIPHERALS15 (15% off peripherals, cap 800),
// SUMMER2026 (expired). They stop working at their `expiresAt` (end of 2027); update the seed and this spec then.
const PASSWORD = "correct-horse-battery-staple-91";
let counter = 0;
const unique = (label: string) => `${label}-${Date.now()}-${counter++}@example.test`;

const GENERIC_EN = "This code can't be used with your cart.";
const input = (page: Page) => page.getByTestId("cart-promo-input");
const message = (page: Page) => page.getByTestId("cart-promo-message");

const readyCart = async (page: Page) => {
  await expect(
    page.locator('[data-testid="cart-line"], [data-testid="cart-empty"]').first(),
  ).toBeVisible();
};
const openCart = async (page: Page, locale = "en") => {
  await page.goto(`/${locale}/cart`);
  await readyCart(page);
  await whenHydrated(
    page.getByTestId("cart-promo-apply").or(page.getByTestId("cart-promo-remove")),
  );
};
const storedCode = (page: Page) =>
  page.evaluate(() => {
    const raw = localStorage.getItem("cart.promo");
    return raw ? (JSON.parse(raw) as { state?: { code?: string | null } }).state?.code : undefined;
  });
const apply = async (page: Page, code: string) => {
  await input(page).fill(code);
  await page.getByTestId("cart-promo-apply").click();
};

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

test.describe("promo code: apply, show, remove", () => {
  test("a fixed code takes its amount off the total, shows the discount row, and Remove undoes it", async ({
    page,
    context,
    baseURL,
  }) => {
    await seedGuestCart(context, baseURL!, [{ slug: SLUGS.cheap, quantity: 1 }]); // 3,300 EGP
    await openCart(page);
    await expect(page.getByTestId("cart-promo-discount")).toHaveCount(0);

    await apply(page, "save200");
    await expect(page.getByTestId("cart-promo-applied")).toContainText("SAVE200 applied");
    await expect(page.getByTestId("cart-promo-discount")).toContainText("200");
    await expect(page.getByTestId("cart-promo-discount")).toContainText("\u2212");
    await expect(page.getByTestId("cart-goods-total")).toContainText("3,300");
    await expect(page.getByTestId("cart-total")).toContainText("3,100");
    await expect(message(page)).toContainText("Promo code applied");

    // The browser keeps the code only, in its stored (upper-case) form, and it survives a reload.
    expect(await storedCode(page)).toBe("SAVE200");
    await page.reload();
    await readyCart(page);
    await expect(page.getByTestId("cart-promo-applied")).toBeVisible();
    await expect(page.getByTestId("cart-total")).toContainText("3,100");

    await page.getByTestId("cart-promo-remove").click();
    await expect(page.getByTestId("cart-promo-discount")).toHaveCount(0);
    await expect(page.getByTestId("cart-total")).toContainText("3,300");
    await expect(page.getByTestId("cart-announce")).toHaveText("Promo code removed");
    expect(await storedCode(page)).toBeNull();
  });

  test("a percentage code is capped: 10% of 6,600 is 660, the cap makes it 500", async ({
    page,
    context,
    baseURL,
  }) => {
    await seedGuestCart(context, baseURL!, [{ slug: SLUGS.cheap, quantity: 2 }]);
    await openCart(page);
    await apply(page, "WELCOME10");
    await expect(page.getByTestId("cart-promo-discount")).toContainText("500");
    await expect(page.getByTestId("cart-total")).toContainText("6,100");
  });

  test("Enter in the box applies the code (keyboard)", async ({ page, context, baseURL }) => {
    await seedGuestCart(context, baseURL!, [{ slug: SLUGS.cheap, quantity: 1 }]);
    await openCart(page);
    await input(page).fill("SAVE200");
    await input(page).press("Enter");
    await expect(page.getByTestId("cart-promo-applied")).toBeVisible();
  });

  test("a percent code leaves a bundle alone: 10% of the 3,300 EGP part only, not of the bundle", async ({
    page,
    context,
    baseURL,
  }) => {
    await seedGuestCart(context, baseURL!, [
      { slug: SLUGS.bundle, quantity: 1 },
      { slug: SLUGS.cheap, quantity: 1 },
    ]);
    await openCart(page);
    await apply(page, "WELCOME10");
    // 10% of the part is 330; 10% of everything would hit the 500 cap.
    await expect(page.getByTestId("cart-promo-discount")).toContainText("330");
  });

  test("a cart of only a bundle gets the one generic message from a percent code", async ({
    page,
    context,
    baseURL,
  }) => {
    await seedGuestCart(context, baseURL!, [{ slug: SLUGS.bundle, quantity: 1 }]);
    await openCart(page);
    await apply(page, "WELCOME10");
    await expect(message(page)).toContainText(GENERIC_EN);
    await expect(page.getByTestId("cart-promo-discount")).toHaveCount(0);
  });

  test("a category code discounts only its category (15% of the 1,150 EGP keyboard)", async ({
    page,
    context,
    baseURL,
  }) => {
    await seedGuestCart(context, baseURL!, [
      { slug: SLUGS.keyboard, quantity: 1 },
      { slug: SLUGS.cheap, quantity: 1 },
    ]);
    await openCart(page);
    await apply(page, "PERIPHERALS15");
    await expect(page.getByTestId("cart-promo-discount")).toContainText("172.50");
  });

  test("a category-restricted code does nothing for a cart outside its category", async ({
    page,
    context,
    baseURL,
  }) => {
    await seedGuestCart(context, baseURL!, [{ slug: SLUGS.plenty, quantity: 1 }]); // a graphics card
    await openCart(page);
    await apply(page, "PERIPHERALS15");
    await expect(message(page)).toContainText(GENERIC_EN);
    await expect(page.getByTestId("cart-promo-discount")).toHaveCount(0);
  });
});

test.describe("promo code: one generic failure, nothing to probe", () => {
  test("unknown, expired and malformed codes get the same sentence, are dropped from the browser, and keep the typed text", async ({
    page,
    context,
    baseURL,
  }) => {
    await seedGuestCart(context, baseURL!, [{ slug: SLUGS.cheap, quantity: 1 }]);
    await openCart(page);
    const seen = new Set<string>();
    for (const code of ["NOPE404", "SUMMER2026", "!!", "x".repeat(60)]) {
      await apply(page, code);
      await expect(message(page)).toContainText(GENERIC_EN);
      seen.add((await message(page).innerText()).trim());
      await expect(page.getByTestId("cart-promo-discount")).toHaveCount(0);
      await expect.poll(() => storedCode(page)).toBeNull();
      await expect(input(page)).toHaveValue(code);
      await expect(input(page)).toHaveAttribute("aria-invalid", "true");
    }
    expect(seen.size).toBe(1);
    // Editing the text clears the message.
    await input(page).fill("S");
    await expect(page.getByText(GENERIC_EN)).toHaveCount(0);
  });

  test("the API answers every refused code with exactly the same body", async ({
    request,
    baseURL,
  }) => {
    const cards = await seededCards(baseURL!);
    const id = cards.get(SLUGS.cheap)!.id;
    const codes = ["NOPE404", "SUMMER2026", "bad code!", "A", "WELCOME10X", "x".repeat(65)];
    const bodies = new Set<string>();
    for (const code of codes) {
      const res = await request.get(`/api/cart?lines=${id}.1&promo=${encodeURIComponent(code)}`);
      expect(res.status()).toBe(200);
      const body = (await res.json()) as { data: { promo: unknown } };
      bodies.add(JSON.stringify(body.data.promo));
    }
    expect([...bodies]).toEqual([JSON.stringify({ status: "rejected" })]);
  });

  test("a code that works for a bigger cart is refused below its minimum, without saying why", async ({
    request,
    baseURL,
  }) => {
    const cards = await seededCards(baseURL!);
    const keyboard = cards.get(SLUGS.keyboard)!.id; // 1,150 EGP: below the 2,000 minimum of WELCOME10
    const small = (await (
      await request.get(`/api/cart?lines=${keyboard}.1&promo=WELCOME10`)
    ).json()) as {
      data: { promo: unknown; totals: { promoDiscount: number } };
    };
    expect(small.data.promo).toEqual({ status: "rejected" });
    expect(small.data.totals.promoDiscount).toBe(0);
    const big = (await (
      await request.get(`/api/cart?lines=${keyboard}.2&promo=WELCOME10`)
    ).json()) as {
      data: { promo: { status: string; discount: number } };
    };
    expect(big.data.promo).toMatchObject({ status: "applied", discount: 230_00 });
  });

  test("the API never stores anything: the same request twice gives the same discount", async ({
    request,
    baseURL,
  }) => {
    const cards = await seededCards(baseURL!);
    const id = cards.get(SLUGS.cheap)!.id;
    const url = `/api/cart?lines=${id}.1&promo=SAVE200`;
    const a = (await (await request.get(url)).json()) as { data: { promo: unknown } };
    const b = (await (await request.get(url)).json()) as { data: { promo: unknown } };
    expect(a.data.promo).toEqual(b.data.promo);
    expect(a.data.promo).toMatchObject({ status: "applied", discount: 200_00 });
  });
});

test.describe("promo code: delivery", () => {
  test("the free-shipping threshold uses the total after the code", async ({
    page,
    context,
    baseURL,
  }) => {
    await seedGuestCart(context, baseURL!, [{ slug: SLUGS.cheap, quantity: 1 }]); // 3,300 EGP
    await openCart(page);
    await page.getByTestId("cart-governorate").selectOption("cairo");
    await expect(page.getByTestId("cart-amount-to-waive")).toContainText("1,700");
    await apply(page, "SAVE200");
    await expect(page.getByTestId("cart-amount-to-waive")).toContainText("1,900");
    await expect(page.getByTestId("cart-total")).toContainText("3,160");
  });
});

test.describe("promo code: Arabic", () => {
  test("labels, the generic message and the discount row read right to left with Western digits", async ({
    page,
    context,
    baseURL,
  }) => {
    await seedGuestCart(context, baseURL!, [{ slug: SLUGS.cheap, quantity: 1 }]);
    await page.goto("/ar/cart");
    await readyCart(page);
    await whenHydrated(page.getByTestId("cart-promo-apply"));
    await expect(page.getByLabel("رمز الخصم")).toBeVisible();
    await expect(input(page)).toHaveAttribute("dir", "ltr");
    await apply(page, "SAVE200");
    await expect(page.getByTestId("cart-promo-applied")).toContainText("تم تطبيق");
    await expect(page.getByTestId("cart-promo-applied")).toContainText("SAVE200");
    await expect(page.getByTestId("cart-promo-discount")).toContainText("200");
    await page.getByTestId("cart-promo-remove").click();
    await apply(page, "NOPE404");
    await expect(message(page)).toContainText("لا يمكن استخدام هذا الرمز مع سلتك");
  });
});

test.describe("promo code: signed in", () => {
  test("applies to the account's cart (the guest list in the request is ignored)", async ({
    page,
    request,
    baseURL,
  }) => {
    await registerAndVerify(page, unique("promo-user"));
    const cards = await seededCards(baseURL!);
    await page.goto(`/en/p/${SLUGS.cheap}`);
    const add = page.getByTestId("add-to-cart");
    await whenHydrated(add);
    await setQuantity(page.getByLabel("Quantity", { exact: true }), 2);
    await add.click();
    await expect(page.getByRole("status").filter({ hasText: /added to your cart/ })).toBeVisible();
    await openCart(page);
    await apply(page, "WELCOME10");
    await expect(page.getByTestId("cart-promo-discount")).toContainText("500");
    await expect(page.getByTestId("cart-total")).toContainText("6,100");

    const header = (await page.context().cookies()).map((c) => `${c.name}=${c.value}`).join("; ");
    const other = cards.get(SLUGS.plenty)!.id;
    const res = await request.get(`/api/cart?lines=${other}.5&promo=WELCOME10`, {
      headers: { cookie: header },
    });
    const body = (await res.json()) as {
      data: { mode: string; promo: { status: string; discount: number } };
    };
    expect(body.data.mode).toBe("user");
    expect(body.data.promo).toMatchObject({ status: "applied", discount: 500_00 });
  });
});
