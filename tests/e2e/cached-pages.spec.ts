import { expect, test } from "@playwright/test";

/** Reading a cookie or the query in one of these pages would silently take it out of the cache (ADR 0058). */
const CACHED = [
  "/en/c/monitors",
  "/ar/c/components",
  "/en/p/logitech-g640-large-cloth-gaming-mouse-pad",
];

test.describe("cached pages", () => {
  test.skip(!process.env.E2E_PROD && !process.env.CI, "only a production build caches pages");

  for (const path of CACHED)
    test(`${path} may be shared by everyone`, async ({ request }) => {
      const res = await request.get(path);
      expect(res.status()).toBe(200);
      expect(res.headers()["cache-control"]).toContain("s-maxage=300");
      // An ad's mark changes nothing, so it must not cost the cache either.
      const ad = await request.get(`${path}?utm_source=mail`);
      expect(ad.headers()["cache-control"]).toContain("s-maxage=300");
    });

  test("filters are live, under the address everyone knows", async ({ page }) => {
    const res = await page.goto("/en/c/monitors?sort=price-asc");
    expect(res?.headers()["cache-control"]).toContain("no-store");
    await expect(page).toHaveURL(/\/en\/c\/monitors\?sort=price-asc$/);
    expect(await page.content()).not.toContain("/live/c/");
    await page.goto("/en/live/c/monitors?sort=price-asc");
    await expect(page).toHaveURL(/\/en\/c\/monitors\?sort=price-asc$/);
  });

  test("what belongs to the reader never comes from the cache", async ({ request }) => {
    const res = await request.get(
      "/api/reviews/viewer?product=00000000-0000-4000-8000-000000000000",
    );
    expect(res.headers()["cache-control"]).toContain("no-store");
    expect((await res.json()).data).toEqual({ kind: "guest", own: null, helpful: [] });
  });
});
