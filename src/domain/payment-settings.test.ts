import { describe, expect, it } from "vitest";
import {
  defaultPaymentSettings,
  offeredMethods,
  paymentSettingsSchema,
  transferNote,
} from "./payment-settings";

const all = paymentSettingsSchema.parse({ transfer: true, transferNote: { en: "Send to 010" } });

describe("payment methods", () => {
  it("offers cash and card until the owner says otherwise", () => {
    expect(offeredMethods(defaultPaymentSettings, { cardReady: true, prepaidOnly: false })).toEqual(
      ["COD", "CARD"],
    );
  });
  it("offers a card only when a gateway is connected", () => {
    expect(offeredMethods(all, { cardReady: false, prepaidOnly: false })).toEqual([
      "COD",
      "TRANSFER",
    ]);
  });
  it("never sells gift cards for cash at the door", () => {
    expect(offeredMethods(all, { cardReady: true, prepaidOnly: true })).toEqual([
      "CARD",
      "TRANSFER",
    ]);
  });
  it("offers nothing that is paused", () => {
    const off = { ...all, cod: false, card: false, transfer: false };
    expect(offeredMethods(off, { cardReady: true, prepaidOnly: false })).toEqual([]);
  });
  it("needs instructions before transfers can be switched on", () => {
    expect(paymentSettingsSchema.safeParse({ transfer: true }).success).toBe(false);
    expect(paymentSettingsSchema.safeParse({ transferHours: 73 }).success).toBe(false);
    expect(transferNote(all, "ar")).toBe("Send to 010");
  });
});
