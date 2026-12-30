import { z } from "zod";

/**
 * Which ways to pay the store offers (StoreSetting key "payments", ADR 0059). Staff switch each one on or off; the checkout shows
 * only what is on, and the server refuses the rest. Orders already placed go on, whatever is switched later.
 *
 * TRANSFER is money sent outside the site (InstaPay, a wallet, a bank): the order waits, its items stay reserved, and staff
 * mark it paid when the money has arrived.
 */
export const PAYMENT_METHODS = ["COD", "CARD", "TRANSFER"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_SETTINGS_KEY = "payments";
export const TRANSFER_HOURS = { min: 1, max: 72 } as const;

export const paymentSettingsSchema = z
  .strictObject({
    cod: z.boolean().default(true),
    card: z.boolean().default(true),
    transfer: z.boolean().default(false),
    /** Where to send the money and what to do after, per language. */
    transferNote: z.record(z.string(), z.string().trim().max(800)).default({}),
    /** How long such an order waits before it closes by itself. */
    transferHours: z.coerce
      .number()
      .int()
      .min(TRANSFER_HOURS.min)
      .max(TRANSFER_HOURS.max)
      .default(24),
  })
  .refine((s) => !s.transfer || Object.values(s.transferNote).some(Boolean), {
    path: ["transferNote"],
    message: "required",
  });
export type PaymentSettings = z.infer<typeof paymentSettingsSchema>;
export const defaultPaymentSettings: PaymentSettings = paymentSettingsSchema.parse({});

/** Gift cards are delivered at once, so they are always paid first. */
export const PREPAID: readonly PaymentMethod[] = ["CARD", "TRANSFER"];

/** The methods a shopper may choose, in the order they are listed. `cardReady`: a gateway is connected. */
export function offeredMethods(
  s: PaymentSettings,
  { cardReady, prepaidOnly }: { cardReady: boolean; prepaidOnly: boolean },
): PaymentMethod[] {
  const on = { CARD: s.card && cardReady, TRANSFER: s.transfer, COD: s.cod };
  return PAYMENT_METHODS.filter((m) => on[m] && (!prepaidOnly || PREPAID.includes(m)));
}

/** The owner's words in this language, else in another one. */
export const transferNote = (s: PaymentSettings, locale: string): string =>
  s.transferNote[locale] || Object.values(s.transferNote).find(Boolean) || "";
