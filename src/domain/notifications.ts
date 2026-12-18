import { z } from "zod";

/**
 * Notification choices (M8a-2a, ADR 0041). Pure.
 *
 * Two kinds of email exist. TRANSACTIONAL email (order confirmations and updates, sign-in codes, security notices) is
 * sent because of something the person did or that happened to the account; it cannot be switched off, and the page
 * says so. MARKETING email (news and offers) needs a consent the person can give and withdraw at any time; it is off
 * until they say yes. No marketing email exists yet (the first one arrives with M11, together with its unsubscribe link).
 */
export const marketingChoiceSchema = z.object({ marketing: z.boolean() });
export type MarketingChoice = z.infer<typeof marketingChoiceSchema>;

/** How many consent changes the page lists (newest first). */
export const CONSENT_HISTORY_LIMIT = 10;

export type ConsentHistoryEntry = {
  granted: boolean;
  /** Where the choice was made: when the account was created, or on the notifications page. */
  source: "register" | "account";
  at: Date;
};

export type NotificationSettings = {
  marketing: boolean;
  /** Newest first, at most CONSENT_HISTORY_LIMIT rows. */
  history: ConsentHistoryEntry[];
};
