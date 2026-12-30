import { z } from "zod";

/** How the store sells gift cards (StoreSetting key "giftcards", ADR 0059). */
export const GIFT_SETTINGS_KEY = "giftcards";

export const giftSettingsSchema = z.strictObject({
  /** The most codes one person may order in 24 hours. Stolen cards are spent on gift cards first, so this stays low. */
  dailyLimit: z.coerce.number().int().min(1).max(200).default(10),
  /** Orders above this amount (piastres) wait until staff press "Deliver codes". Null: every paid order is delivered at once. */
  holdAbove: z.number().int().min(100).max(2_000_000_000).nullable().default(null),
  /** The owner's own terms for codes, per language. Empty: the built-in ones. */
  terms: z.record(z.string(), z.string().trim().max(2000)).default({}),
});
export type GiftSettings = z.infer<typeof giftSettingsSchema>;
export const defaultGiftSettings: GiftSettings = giftSettingsSchema.parse({});

/** The owner's words in this language, or null for the built-in text (which exists in every language). */
export const ownCodeTerms = (s: GiftSettings, locale: string): string | null =>
  s.terms[locale] || null;

export const needsReview = (s: GiftSettings, total: number): boolean =>
  s.holdAbove !== null && total > s.holdAbove;
