// @vitest-environment node
import { describe, expect, it } from "vitest";
import { storeName } from "@/config/brand";
import { emailPayloads, EMAIL_CATEGORIES, outboxExpiry } from "@/domain/email-outbox";
import { locales } from "@/i18n/locales";
import { renderEmail } from "./render";

const base = {
  productTitle: "Gigabyte Radeon RX 7600 Gaming OC 8GB",
  productUrl: "https://shop.example/en/p/gigabyte-radeon-rx-7600-gaming-oc-8gb",
  alertsUrl: "https://shop.example/en/account/notifications",
} as const;

describe("back-in-stock email", () => {
  it.each(locales)(
    "renders in %s with no placeholders left, the product and both links",
    async (locale) => {
      const r = await renderEmail("back-in-stock", locale, base);
      for (const part of [r.subject, r.html, r.text]) expect(part).not.toMatch(/\{\w+\}/);
      expect(r.subject).toContain(base.productTitle);
      expect(r.html).toContain(storeName(locale));
      expect(r.html).toContain(`href="${base.productUrl}"`);
      expect(r.text).toContain(base.productUrl);
      expect(r.text).toContain(base.alertsUrl);
    },
  );

  it("says it is the only email, promises nothing about how long stock lasts, and is not marketing", async () => {
    const r = await renderEmail("back-in-stock", "en", base);
    expect(r.text).toContain("only email we'll send about it");
    expect(r.text).toContain("can't promise how long");
    // No price, no discount, no urgency language, no unsubscribe machinery that only marketing mail needs.
    expect(r.text).not.toMatch(/hurry|limited time|sale|% off|unsubscribe/i);
    expect(EMAIL_CATEGORIES["back-in-stock"]).toBe("transactional");
  });

  it("escapes a title that carries markup", async () => {
    const r = await renderEmail("back-in-stock", "en", {
      ...base,
      productTitle: '<img src=x onerror="alert(1)"> RTX',
    });
    expect(r.html).not.toContain("<img src=x");
    expect(r.html).toContain("&lt;img");
  });

  it("is right to left in Arabic", async () => {
    expect((await renderEmail("back-in-stock", "ar", base)).html).toMatch(/dir="rtl"/);
  });

  it("lives 24 hours (a stale alert is not worth sending) and refuses a bad payload", () => {
    const now = new Date("2026-12-18T10:00:00Z");
    expect(outboxExpiry("back-in-stock", base, now).getTime() - now.getTime()).toBe(24 * 3_600_000);
    const schema = emailPayloads["back-in-stock"];
    expect(schema.safeParse({ ...base, productUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(schema.safeParse({ ...base, productTitle: "" }).success).toBe(false);
    expect(schema.safeParse({ ...base, productTitle: "x".repeat(301) }).success).toBe(false);
  });
});
