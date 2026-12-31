import { z } from "zod";
import { refundBalance, type RefundFacts } from "./refund";

/**
 * The person's data rights (ADR 0043): export and account deletion. Pure: no I/O, no framework.
 */
export const EXPORT_FORMAT_VERSION = 1;

export const exportDataSchema = z.object({ password: z.string().min(1).max(200) });
export const deleteAccountSchema = exportDataSchema.extend({ confirm: z.literal(true) });
export type ExportDataInput = z.infer<typeof exportDataSchema>;
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;

export const DELETION_BLOCKERS = [
  "open_order",
  "open_return",
  "open_report",
  "refund_owed",
  "recent_email_change",
  "owner",
] as const;
export type DeletionBlocker = (typeof DELETION_BLOCKERS)[number];

export type DeletionFacts = {
  orders: readonly (RefundFacts & { openReturns: number; openReports?: number })[];
  /** An email change can still be undone from the old mailbox. */
  liveEmailRevert: boolean;
  /** The store must not be left without its owner (ADR 0064). */
  isOwner?: boolean;
};

const OPEN = new Set(["PENDING", "CONFIRMED", "PACKED", "SHIPPED"]);

/**
 * Why an account cannot be deleted yet (empty = it can): the store must still be able to reach the person about an open
 * order, an open return or money it owes them, and a hijacker must not be able to destroy the real owner's undo link
 * (ADR 0027). What is owed is decided by `refundBalance`, so a recorded refund clears its blocker (ADR 0044).
 */
export function deletionBlockers(facts: DeletionFacts): DeletionBlocker[] {
  const found = new Set<DeletionBlocker>();
  for (const o of facts.orders) {
    if (OPEN.has(o.status)) found.add("open_order");
    if (o.openReturns > 0) found.add("open_return");
    if ((o.openReports ?? 0) > 0) found.add("open_report");
    if (refundBalance(o).owed > 0) found.add("refund_owed");
  }
  if (facts.liveEmailRevert) found.add("recent_email_change");
  if (facts.isOwner) found.add("owner");
  return DELETION_BLOCKERS.filter((b) => found.has(b));
}

/**
 * Every table that points at an account, and what deletion does to its rows. `export` is the key in the export file.
 * A database test compares this with the real foreign keys and columns: a new user-linked table fails the build until
 * it is listed here (and therefore decided about).
 */
export const USER_LINKED_TABLES = {
  session: { onDelete: "delete", export: "sessions" },
  account: { onDelete: "delete", export: "signInMethods" },
  security_event: { onDelete: "delete", export: "securityActivity" },
  consent_event: { onDelete: "delete", export: "consentHistory" },
  email_change_request: { onDelete: "delete", export: "pendingEmailChange" },
  email_change_revert: { onDelete: "delete", export: "emailChanges" },
  address: { onDelete: "delete", export: "addresses" },
  cart: { onDelete: "delete", export: "cart" },
  review: { onDelete: "delete", export: "reviews" },
  review_vote: { onDelete: "delete", export: "helpfulVotes" },
  product_question: { onDelete: "delete", export: "questions" },
  wishlist_item: { onDelete: "delete", export: "wishlist" },
  stock_alert: { onDelete: "delete", export: "stockAlerts" },
  legal_acceptance: { onDelete: "delete", export: "acceptedTerms" },
  staff_totp: { onDelete: "delete", export: "staffSignIn" },
  staff_recovery_code: { onDelete: "delete", export: "staffSignIn" },
  customer_order: { onDelete: "detach", export: "orders" },
  return_request: { onDelete: "detach", export: "returns" },
  code_problem: { onDelete: "detach", export: "codeProblems" },
  promo_redemption: { onDelete: "detach", export: "promoCodesUsed" },
} as const satisfies Record<string, { onDelete: "delete" | "detach"; export: string }>;
