import { AUTH_STATE_FILE } from "./e2e-env";
import { expect, test } from "./fixtures";

/** ADR 0049. The policy is only worth having if the pages still work under it, so violations are collected too. */
const PUBLIC = [
  "/en",
  "/ar/c/components",
  "/en/p/nvidia-geforce-rtx-5080-founders-edition-16gb",
  "/en/cart",
  "/en/login",
  "/en/branches",
];

test("every page carries the security headers and breaks none of its own rules", async ({
  page,
}) => {
  const violations: string[] = [];
  page.on("console", (m) => {
    if (/Content Security Policy/i.test(m.text())) violations.push(`${page.url()}: ${m.text()}`);
  });
  for (const path of PUBLIC) {
    const h = (await page.goto(path, { waitUntil: "networkidle" }))!.headers();
    expect(h["x-content-type-options"], path).toBe("nosniff");
    expect(h["x-frame-options"], path).toBe("DENY");
    expect(h["strict-transport-security"], path).toContain("max-age=");
    expect(h["content-security-policy"], path).toContain("frame-ancestors 'none'");
    expect(h["x-powered-by"], path).toBeUndefined();
  }
  expect(violations).toEqual([]);
});

test.describe("personal pages", () => {
  test.use({ storageState: AUTH_STATE_FILE });
  test("trust only scripts with this answer's nonce, and still run", async ({ page }) => {
    const violations: string[] = [];
    page.on("console", (m) => {
      if (/Content Security Policy/i.test(m.text())) violations.push(m.text());
    });
    const nonces = new Set<string>();
    for (const path of ["/en/account", "/en/account/profile", "/en/checkout"]) {
      const policy = (await page.goto(path, { waitUntil: "networkidle" }))!.headers()[
        "content-security-policy"
      ]!;
      const scripts = /script-src ([^;]+)/.exec(policy)![1]!;
      expect(scripts, path).not.toContain("unsafe-inline");
      nonces.add(/'nonce-([^']+)'/.exec(scripts)![1]!);
      await expect(page.locator("html")).toHaveAttribute("data-theme", /dark|light|system/);
      expect(
        await page
          .locator("main")
          .evaluate((el) => Object.keys(el).some((k) => k.startsWith("__react"))),
      ).toBe(true);
    }
    expect(nonces.size).toBe(3);
    expect(violations).toEqual([]);
  });
});

test("uploads and API answers can never act as a page", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.headers()["content-security-policy"]).toContain("sandbox");
});
