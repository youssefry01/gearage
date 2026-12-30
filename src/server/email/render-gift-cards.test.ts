import { describe, expect, it } from "vitest";
import { emailPayloads, outboxExpiry, type EmailPayload } from "@/domain/email-outbox";
import { renderEmail } from "./render";

const orderUrl = "https://shop.test/en/account/orders/1";
const problem: EmailPayload<"code-problem"> = {
  status: "waiting",
  problemNumber: 1001,
  orderNumber: 100001,
  orderUrl,
  product: "Steam <Gift> Card",
  mailbox: "help@shop.test",
};
const PAYLOADS = {
  "transfer-waiting": {
    number: 100001,
    orderUrl,
    total: 50000,
    note: "Send to 010\nThen write to us",
    payBefore: "31 Dec 2026, 10:00",
  },
  "codes-ready": {
    number: 100001,
    orderUrl,
    lines: [{ title: "Steam <Gift> Card", quantity: 2 }],
    total: 50000,
  },
  "codes-checking": { number: 100001, orderUrl },
  "code-problem": problem,
  "code-problem-notify": {
    problemNumber: 1001,
    orderNumber: 100001,
    name: "Mona",
    email: "mona@example.test",
    product: "Steam",
    reason: "INVALID",
    details: "<b>No</b>",
    videoUrl: null,
    adminUrl: "https://shop.test/en/admin/code-problems/1001",
  },
} as const;
type Name = keyof typeof PAYLOADS;

describe("gift card emails", () => {
  it.each(Object.keys(PAYLOADS) as Name[])("%s is complete in both languages", async (name) => {
    const payload = emailPayloads[name].parse(PAYLOADS[name]) as never;
    for (const locale of ["en", "ar"] as const) {
      const mail = await renderEmail(name, locale, payload);
      for (const part of [mail.subject, mail.text, mail.html]) {
        expect(part).toMatch(/\S/);
        expect(part).not.toMatch(/\{\w+\}|undefined/);
      }
      expect(mail.html).not.toMatch(/<Gift>|<b>No/);
    }
    expect(outboxExpiry(name, payload, new Date(0)).getTime()).toBe(48 * 3600_000);
  });

  it("asks for the recording only when it is missing", async () => {
    const text = async (status: typeof problem.status) =>
      (await renderEmail("code-problem", "en", { ...problem, status, amount: 25000 })).text;
    expect(await text("waiting")).toContain("help@shop.test");
    expect(await text("received_no_video")).toContain("Report 1001");
    expect(await text("replaced")).not.toContain("help@shop.test");
    expect(await text("refunded")).toMatch(/EGP\s?250/);
  });

  it("has no place for a code", () => {
    for (const name of Object.keys(PAYLOADS) as Name[])
      expect(emailPayloads[name].parse({ ...PAYLOADS[name], code: "AAAA" })).not.toHaveProperty(
        "code",
      );
  });
});
