import { expect, test } from "./fixtures";
import { explainStatus } from "./status-diagnostics";

type States = Record<"website" | "api" | "database" | "email" | "payments", string>;
const UP: States = {
  website: "operational",
  api: "operational",
  database: "operational",
  email: "operational",
  payments: "operational",
};
const body = (overall: string, components: States = UP) => ({
  ok: true,
  data: { overall, components, checkedAt: "2026-12-12T10:30:00.000Z" },
});

const TEXT = {
  en: {
    title: "System status",
    overall: {
      operational: "All systems operational",
      degraded: "Some systems are degraded",
      down: "Service disruption",
    },
    rows: { operational: "Operational", degraded: "Degraded", down: "Down" },
    checked: "Last checked at 12:30 PM (Cairo time)",
  },
  ar: {
    title: "حالة النظام",
    overall: {
      operational: "جميع الأنظمة تعمل",
      degraded: "بعض الأنظمة تعمل بأداء منخفض",
      down: "انقطاع في الخدمة",
    },
    rows: { operational: "تعمل", degraded: "أداء متراجع", down: "متوقفة" },
    checked: "",
  },
} as const;

for (const locale of ["en", "ar"] as const) {
  test.describe(`status page (${locale})`, () => {
    test("shows the five services and the overall state from the real endpoint", async ({
      page,
    }) => {
      await page.goto(`/${locale}/status`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(TEXT[locale].title);
      await expect(page.getByTestId("status-board")).toHaveAttribute("data-view", "ready");
      const rows = page.getByTestId("status-row");
      await expect(rows).toHaveCount(5);
      expect(
        await rows.evaluateAll((els) => els.map((e) => e.getAttribute("data-component"))),
      ).toEqual(["website", "api", "database", "email", "payments"]);
      // A fresh seeded database has no failures, so every service is operational and every row says so in words.
      // The assertion itself is unchanged. When it fails, the message names every row and the data behind email and
      // payments, so a "down" says which service and why (docs/HISTORY.md issue 216).
      const overall = await page.getByTestId("status-overall").getAttribute("data-state");
      expect(overall, await explainStatus(page)).toBe("operational");
      await expect(page.getByTestId("status-row-label")).toHaveText(
        Array<string>(5).fill(TEXT[locale].rows.operational),
      );
      await expect(page.getByTestId("status-checked")).toBeVisible();
    });

    for (const [overall, components] of [
      ["operational", UP],
      ["degraded", { ...UP, email: "degraded" }],
      ["down", { ...UP, database: "down", payments: "down" }],
    ] as const) {
      test(`says "${overall}" in words, not colour alone`, async ({ page }) => {
        await page.route("**/api/status", (route) =>
          route.fulfill({ json: body(overall, components) }),
        );
        await page.goto(`/${locale}/status`);
        await expect(page.getByTestId("status-overall")).toHaveAttribute("data-state", overall);
        await expect(page.getByTestId("status-overall")).toContainText(
          TEXT[locale].overall[overall],
        );
        for (const key of ["website", "api", "database", "email", "payments"] as const) {
          const row = page.locator(`[data-testid="status-row"][data-component="${key}"]`);
          await expect(row).toHaveAttribute("data-state", components[key]);
          await expect(row.getByTestId("status-row-label")).toHaveText(
            TEXT[locale].rows[components[key] as "operational" | "degraded" | "down"],
          );
        }
      });
    }

    test("says unavailable (not broken) when the request fails, and Try again recovers", async ({
      page,
    }) => {
      await page.route("**/api/status", (route) => route.abort());
      await page.goto(`/${locale}/status`);
      await expect(page.getByTestId("status-board")).toHaveAttribute("data-view", "unavailable");
      await expect(page.getByTestId("status-row")).toHaveCount(0);
      await page.unroute("**/api/status");
      await page.getByTestId("status-unavailable").getByRole("button").click();
      await expect(page.getByTestId("status-board")).toHaveAttribute("data-view", "ready");
      await expect(page.getByTestId("status-row")).toHaveCount(5);
    });
  });
}

test.describe("status page behaviour", () => {
  test("is not indexed and keeps its canonical and language links", async ({ page }) => {
    await page.goto("/en/status");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/en\/status$/);
    await expect(page.locator('link[rel="alternate"][hreflang="ar"]')).toHaveAttribute(
      "href",
      /\/ar\/status$/,
    );
  });

  test("the footer dot leads to the page", async ({ page }) => {
    await page.goto("/en");
    await page.locator("footer [data-status]").click();
    await expect(page).toHaveURL(/\/en\/status$/);
    await expect(page.getByTestId("status-board")).toHaveAttribute("data-view", "ready");
  });

  test("the endpoint exposes only coarse fields: five states, a time, nothing else", async ({
    request,
  }) => {
    const res = await request.get("/api/status");
    expect(res.status()).toBe(200);
    expect(res.headers()["cache-control"]).toContain("s-maxage=60");
    const json = (await res.json()) as { data: Record<string, unknown> };
    expect(Object.keys(json.data).sort()).toEqual(["checkedAt", "components", "overall"]);
    const components = json.data["components"] as Record<string, string>;
    expect(Object.keys(components).sort()).toEqual([
      "api",
      "database",
      "email",
      "payments",
      "website",
    ]);
    for (const state of Object.values(components))
      expect(["operational", "degraded", "down"]).toContain(state);
    expect(JSON.stringify(json)).not.toMatch(/postgres|localhost|brevo|paymob|upstash|@/i);
  });

  test("polls gently: nothing before a minute, one request after it", async ({ page }) => {
    let requests = 0;
    await page.route("**/api/status", (route) => {
      requests += 1;
      return route.fulfill({ json: body("operational") });
    });
    await page.clock.install();
    await page.goto("/en/status");
    await expect(page.getByTestId("status-board")).toHaveAttribute("data-view", "ready");
    // Two readers share the endpoint on this page: the footer dot (every five minutes) and the board (every minute).
    await expect.poll(() => requests).toBe(2);
    await page.clock.fastForward(30_000);
    expect(requests).toBe(2);
    await page.clock.fastForward(31_000);
    await expect.poll(() => requests).toBe(3);
  });
});
