// @vitest-environment node
import { describe, expect, it } from "vitest";
import { storeName } from "@/config/brand";
import { emailPayloads } from "@/domain/email-outbox";
import { locales } from "@/i18n/locales";
import { renderEmail } from "./render";

const payload = {
  number: 100042,
  orderUrl: "https://shop.example/en/checkout/confirmation/6f1c1c0e-7a52-4a3e-9d0f-3b1c2d4e5f60",
  lines: [
    { title: "RTX 4060 8GB", quantity: 2, lineTotal: 40_000_00 },
    { title: "Keyboard <b>TKL</b>", quantity: 1, lineTotal: 1_150_00 },
  ],
  subtotal: 41_150_00,
  discount: 200_00,
  shippingFee: 60_00,
  shippingWaived: false,
  total: 41_010_00,
  paymentMethod: "COD",
  recipient: "Mona Hassan",
  address: {
    governorate: "cairo",
    city: "Nasr City",
    area: "District 7",
    street: "Abbas El Akkad",
    building: "12",
    floor: "3",
    apartment: "8",
    landmark: null,
  },
  etaMinDays: 1,
  etaMaxDays: 3,
};

describe("order-placed email", () => {
  it.each(locales)(
    "renders in %s with the number, totals, brand and no placeholders",
    async (locale) => {
      const r = await renderEmail("order-placed", locale, payload);
      for (const part of [r.subject, r.html, r.text]) expect(part).not.toMatch(/\{\w+\}/);
      expect(r.subject).toContain("100042");
      expect(r.text).toContain("100042");
      expect(r.text).toMatch(/41[,.]?010/);
      expect(r.html).toContain(storeName(locale));
      expect(r.html).toContain(`href="${payload.orderUrl}"`);
      expect(r.text).toContain(payload.orderUrl);
    },
  );
  it("is right-to-left in Arabic and keeps the amounts left-to-right", async () => {
    const r = await renderEmail("order-placed", "ar", payload);
    expect(r.html).toContain('dir="rtl"');
    expect(r.html).toMatch(/<td dir="ltr"[^>]*>[^<]*41/);
  });
  it("escapes product titles", async () => {
    const r = await renderEmail("order-placed", "en", payload);
    expect(r.html).not.toContain("<b>TKL</b>");
    expect(r.html).toContain("&lt;b&gt;TKL&lt;/b&gt;");
  });
  it("shows the promo row only when there is a discount, and 'Free' when delivery is waived", async () => {
    const plain = await renderEmail("order-placed", "en", {
      ...payload,
      discount: 0,
      shippingWaived: true,
      shippingFee: 0,
    });
    expect(plain.text).not.toContain("Promo discount");
    expect(plain.text).toContain("Delivery: Free");
    expect((await renderEmail("order-placed", "en", payload)).text).toContain("Promo discount");
  });
  it("writes the address with floor and apartment words in the order's language", async () => {
    expect((await renderEmail("order-placed", "en", payload)).text).toContain("Floor 3");
    expect((await renderEmail("order-placed", "ar", payload)).text).toContain("الدور 3");
  });
});

describe("order-placed for a card order", () => {
  it("says the order was paid by card, in both languages, and never the cash sentence", async () => {
    const card = { ...payload, paymentMethod: "CARD" as const };
    expect(emailPayloads["order-placed"].safeParse(card).success).toBe(true);
    const en = await renderEmail("order-placed", "en", card);
    const ar = await renderEmail("order-placed", "ar", card);
    expect(en.text).toContain("Paid by card");
    expect(en.text).not.toContain("Pay in cash");
    expect(ar.text).toContain("تم الدفع بالبطاقة");
    expect(ar.text).not.toContain("الدفع نقدًا");
  });
});

describe("order-placed payload", () => {
  it("refuses fractional money, an unknown payment method, an empty order and a non-http link", () => {
    const p = emailPayloads["order-placed"];
    expect(p.safeParse(payload).success).toBe(true);
    for (const bad of [
      { ...payload, total: 10.5 },
      { ...payload, paymentMethod: "CHEQUE" },
      { ...payload, lines: [] },
      { ...payload, orderUrl: "javascript:alert(1)" },
    ])
      expect(p.safeParse(bad).success).toBe(false);
  });
});
