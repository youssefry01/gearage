// @vitest-environment node
import { describe, expect, it } from "vitest";
import { storeName } from "@/config/brand";
import { emailPayloads, EMAIL_CATEGORIES, outboxExpiry } from "@/domain/email-outbox";
import { locales } from "@/i18n/locales";
import { renderEmail } from "./render";

const base = {
  number: 100077,
  orderUrl: "https://shop.example/en/account/orders/6f1c1c0e-7a52-4a3e-9d0f-3b1c2d4e5f60",
  reason: "customer",
  paymentMethod: "COD",
} as const;

describe("order-cancelled email", () => {
  it.each(locales)("renders every reason in %s with no placeholders left", async (locale) => {
    for (const payload of [
      base,
      { ...base, paymentMethod: "CARD" },
      { ...base, reason: "unpaid", paymentMethod: "CARD" },
    ] as const) {
      const r = await renderEmail("order-cancelled", locale, payload);
      for (const part of [r.subject, r.html, r.text]) expect(part).not.toMatch(/\{\w+\}/);
      expect(r.subject).toContain("100077");
      expect(r.html).toContain(storeName(locale));
      expect(r.html).toContain(`href="${payload.orderUrl}"`);
      expect(r.text).toContain(payload.orderUrl);
    }
  });

  it("says who cancelled, and never claims money was refunded or taken", async () => {
    const mine = (await renderEmail("order-cancelled", "en", base)).text;
    const theirs = (await renderEmail("order-cancelled", "en", { ...base, reason: "unpaid" })).text;
    expect(mine).toContain("As you asked");
    expect(theirs).toContain("payment was not completed");
    for (const text of [mine, theirs]) expect(text).not.toMatch(/refund/i);
    // A card order that was never paid must not say "nothing was charged": a payment may still be in flight.
    const card = (await renderEmail("order-cancelled", "en", { ...base, paymentMethod: "CARD" }))
      .text;
    expect(card).not.toMatch(/nothing was charged/i);
    expect(card).toContain("contact us");
  });

  it("is right to left in Arabic", async () => {
    expect((await renderEmail("order-cancelled", "ar", base)).html).toMatch(/dir="rtl"/);
  });

  it("is transactional, lives 48 hours, and refuses a payload with extra or wrong fields", () => {
    expect(EMAIL_CATEGORIES["order-cancelled"]).toBe("transactional");
    const now = new Date("2026-12-16T10:00:00Z");
    expect(outboxExpiry("order-cancelled", base, now).getTime() - now.getTime()).toBe(
      48 * 3_600_000,
    );
    expect(emailPayloads["order-cancelled"].safeParse({ ...base, reason: "staff" }).success).toBe(
      false,
    );
    expect(
      emailPayloads["order-cancelled"].safeParse({ ...base, orderUrl: "javascript:alert(1)" })
        .success,
    ).toBe(false);
    expect(emailPayloads["order-cancelled"].safeParse({ ...base, number: 0 }).success).toBe(false);
  });
});
