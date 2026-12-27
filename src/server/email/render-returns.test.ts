// @vitest-environment node
import { describe, expect, it } from "vitest";
import { renderEmail } from "./render";

const url = "https://shop.test/en/account/orders/x";

describe.each(["en", "ar"] as const)("return and refund emails (%s)", (locale) => {
  it.each(["requested", "approved", "rejected", "received"] as const)("renders %s", async (s) => {
    const mail = await renderEmail("return-update", locale, {
      status: s,
      orderNumber: 100001,
      returnNumber: 7,
      orderUrl: url,
      note: "<b>seal</b>",
    });
    expect(mail.subject).toContain("7");
    expect(mail.text).toContain(url);
    expect(mail.html).not.toContain("<b>seal");
    expect(mail.text).not.toMatch(/\{\w+\}/);
  });

  it("states the refunded amount and reference", async () => {
    const mail = await renderEmail("refund-sent", locale, {
      orderNumber: 100001,
      orderUrl: url,
      amount: 123450,
      method: "BANK_TRANSFER",
      reference: "TRX-9",
    });
    expect(mail.text).toContain("TRX-9");
    expect(mail.text).toContain("1,234.50");
    expect(mail.text).not.toMatch(/\{\w+\}/);
  });

  it("promises the money back on a paid cancellation", async () => {
    const mail = await renderEmail("order-cancelled", locale, {
      number: 100001,
      orderUrl: url,
      reason: "unavailable",
      paymentMethod: "CARD",
      refundDue: true,
    });
    expect(mail.text).toContain("7");
    expect(mail.text).not.toMatch(/\{\w+\}/);
  });
});
