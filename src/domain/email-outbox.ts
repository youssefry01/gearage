import { z } from "zod";
import { PROBLEM_REASONS } from "./gift-codes";
import { PAYMENT_METHODS } from "./payment-settings";

/** Email outbox rules (ADR 0022): templates, payload shapes, expiry and the retry schedule. Pure. */
export const EMAIL_TEMPLATES = [
  "verify-code",
  "reset-password",
  "account-exists",
  "password-changed",
  "email-change-code",
  "email-change-notice",
  "email-changed",
  "email-change-taken",
  "email-reverted",
  "email-revert-released",
  "order-placed",
  "order-cancelled",
  "order-shipped",
  "return-update",
  "refund-sent",
  "transfer-waiting",
  "codes-ready",
  "codes-checking",
  "code-problem",
  "code-problem-notify",
  "attack-notify",
  "question-notify",
  "question-answered",
  "back-in-stock",
  "contact-received",
  "contact-notify",
  "newsletter-confirm",
  "legal-notice",
  "low-stock",
  "account-deleted",
  "test",
] as const;
export type EmailTemplate = (typeof EMAIL_TEMPLATES)[number];

/**
 * Every template is TRANSACTIONAL: sent because of something the account holder did or that happened to the account.
 * No marketing email may be sent before marketing consent can be edited and withdrawn, and
 * every marketing email needs an unsubscribe link. A test fails if a template is declared "marketing" before then;
 * adding the first one means building consent editing, the unsubscribe link and that test's replacement together.
 */
export const EMAIL_CATEGORIES = {
  "verify-code": "transactional",
  "reset-password": "transactional",
  "account-exists": "transactional",
  "password-changed": "transactional",
  "email-change-code": "transactional",
  "email-change-notice": "transactional",
  "email-changed": "transactional",
  "email-change-taken": "transactional",
  "email-reverted": "transactional",
  "email-revert-released": "transactional",
  "order-placed": "transactional",
  "order-cancelled": "transactional",
  "order-shipped": "transactional",
  "return-update": "transactional",
  "refund-sent": "transactional",
  "transfer-waiting": "transactional",
  "codes-ready": "transactional",
  "codes-checking": "transactional",
  "code-problem": "transactional",
  "code-problem-notify": "transactional",
  "attack-notify": "transactional",
  // The answer to a question the person asked themselves, sent once (ADR 0061).
  "question-notify": "transactional",
  "question-answered": "transactional",
  // Asked for by the person, sent once, never marketing (ADR 0042).
  "back-in-stock": "transactional",
  "account-deleted": "transactional",
  "contact-received": "transactional",
  // To the store's own mailbox.
  "contact-notify": "transactional",
  "low-stock": "transactional",
  // The confirmation step of the sign-up the person just made; nothing else is sent until they press the link.
  "newsletter-confirm": "transactional",
  // Advance notice of a change to the terms: a legal notice, not marketing.
  "legal-notice": "transactional",
  test: "transactional",
} as const satisfies Record<EmailTemplate, "transactional" | "marketing">;

/** `https://shop.test/en/path#token=...` and the like: http(s) only, so a payload can never carry another scheme. */
const httpUrl = z.url({ protocol: /^https?$/ });
const deviceCode = z
  .string()
  .regex(/^[a-z0-9-]{1,24}\/[a-z0-9-]{1,24}$/)
  .nullable();
/** An address as shown to the OTHER mailbox: `j***@example.com` (see `maskEmail`). Never a full address. */
const maskedEmail = z
  .string()
  .min(4)
  .max(260)
  .regex(/^[^\s@*]\*\*\*@[^\s@]+$/u);

export const emailPayloads = {
  "verify-code": z.object({
    code: z.string().regex(/^\d{6}$/),
    expiresMinutes: z.number().int().min(1).max(60),
  }),
  "reset-password": z.object({
    url: z.url({ protocol: /^https?$/ }),
    expiresMinutes: z
      .number()
      .int()
      .min(1)
      .max(24 * 60),
  }),
  "account-exists": z.object({}),
  // The coarse device label ("chrome/windows") of the session that changed the password, and where to reset it if that
  // was not the owner. No address, no IP, no time (the email arrives within seconds of the change).
  "password-changed": z.object({
    device: deviceCode,
    resetUrl: httpUrl,
    /**
     * How it changed: "change" (signed in, other devices signed out) or "reset" (by the emailed link, every device signed
     * out). Absent means "change", so a row queued before this field existed still renders.
     */
    method: z.enum(["change", "reset"]).optional(),
  }),
  // To the NEW address: the 6-digit code that proves the person controls it (ADR 0026).
  "email-change-code": z.object({
    code: z.string().regex(/^\d{6}$/),
    expiresMinutes: z.number().int().min(1).max(60),
  }),
  // To the CURRENT address when a change is requested: where it is going, from which device, and the cancel link.
  "email-change-notice": z.object({
    newEmailMasked: maskedEmail,
    cancelUrl: httpUrl,
    device: deviceCode,
    expiresMinutes: z.number().int().min(1).max(120),
  }),
  // To the OLD address once the change took effect.
  // `revertUrl` and `revertDays` are optional so a row queued before the revert existed still renders (ADR 0027).
  "email-changed": z.object({
    newEmailMasked: maskedEmail,
    contactUrl: httpUrl,
    revertUrl: httpUrl.optional(),
    revertDays: z.number().int().min(1).max(30).optional(),
  }),
  // To the restored address after a revert: it is yours again, every device is signed out, the password must be reset.
  "email-reverted": z.object({}),
  // To the address the account held when the revert was pressed: it no longer belongs to that account.
  "email-revert-released": z.object({}),
  // To an address that already has an account, when someone asks to move another account to it. Reveals nothing but
  // that THIS inbox's own account exists, which the inbox owner is entitled to know (same rule as "account-exists").
  "email-change-taken": z.object({}),
  // The order confirmation (ADR 0034). Built INSIDE the order transaction from the order's own snapshot, so it
  // can never disagree with what was stored. Titles are already in the order's language; money is integer piastres.
  // No card data exists (the shopper pays on the gateway's page) and no phone number: the address is the delivery place
  // the shopper chose. A Cash on Delivery order is emailed when placed; a card order when the gateway confirms payment.
  "order-placed": z.object({
    number: z.number().int().min(1),
    orderUrl: httpUrl,
    lines: z
      .array(
        z.object({
          title: z.string().min(1).max(300),
          quantity: z.number().int().min(1).max(99),
          lineTotal: z.number().int().min(0),
        }),
      )
      .min(1)
      .max(100),
    subtotal: z.number().int().min(0),
    discount: z.number().int().min(0),
    shippingFee: z.number().int().min(0),
    shippingWaived: z.boolean(),
    total: z.number().int().min(0),
    paymentMethod: z.enum(PAYMENT_METHODS),
    recipient: z.string().min(1).max(200),
    address: z.object({
      governorate: z.string().min(1).max(40),
      city: z.string().min(1).max(200),
      area: z.string().min(1).max(200),
      street: z.string().min(1).max(300),
      building: z.string().min(1).max(100),
      floor: z.string().max(50).nullable(),
      apartment: z.string().max(50).nullable(),
      landmark: z.string().max(300).nullable(),
    }),
    etaMinDays: z.number().int().min(0).max(60),
    etaMaxDays: z.number().int().min(0).max(60),
  }),
  // An order was closed without being fulfilled (ADR 0041). `customer`: the shopper cancelled it. `unpaid`: a card
  // order whose payment window ran out. Built from the order's own snapshot inside the closing transaction; no money
  // figure, no address: nothing was taken, and the page behind the link says the rest.
  "order-cancelled": z.object({
    number: z.number().int().min(1),
    orderUrl: httpUrl,
    reason: z.enum(["customer", "unpaid", "unavailable", "late_payment", "store"]),
    paymentMethod: z.enum(PAYMENT_METHODS),
    // Money is held and will be sent back. No figure here: the refund email carries it.
    refundDue: z.boolean().optional(),
  }),
  "order-shipped": z.object({
    number: z.number().int().min(1),
    orderUrl: httpUrl,
    carrier: z.string().min(1).max(80).nullable(),
    trackingNumber: z.string().min(1).max(80).nullable(),
    etaMinDays: z.number().int().min(0).max(60),
    etaMaxDays: z.number().int().min(0).max(60),
  }),
  "return-update": z.object({
    status: z.enum(["requested", "approved", "rejected", "received"]),
    orderNumber: z.number().int().min(1),
    returnNumber: z.number().int().min(1),
    orderUrl: httpUrl,
    note: z.string().min(1).max(300).optional(),
  }),
  "refund-sent": z.object({
    orderNumber: z.number().int().min(1),
    orderUrl: httpUrl,
    amount: z.number().int().min(1),
    method: z.enum(["CARD_REVERSAL", "BANK_TRANSFER", "MOBILE_WALLET", "CASH"]),
    reference: z.string().min(1).max(100),
  }),
  // Gift cards (ADR 0059). A code is NEVER in an email: these say where it is, and the page asks for a sign-in.
  "transfer-waiting": z.object({
    number: z.number().int().min(1),
    orderUrl: httpUrl,
    total: z.number().int().min(0),
    /** The owner's instructions, as plain text. */
    note: z.string().min(1).max(800),
    payBefore: z.string().min(1).max(80),
  }),
  "codes-ready": z.object({
    number: z.number().int().min(1),
    orderUrl: httpUrl,
    lines: z
      .array(
        z.object({ title: z.string().min(1).max(300), quantity: z.number().int().min(1).max(99) }),
      )
      .min(1)
      .max(100),
    total: z.number().int().min(0),
  }),
  "codes-checking": z.object({ number: z.number().int().min(1), orderUrl: httpUrl }),
  "code-problem": z.object({
    status: z.enum([
      "received",
      "received_no_video",
      "waiting",
      "replaced",
      "refunded",
      "rejected",
    ]),
    problemNumber: z.number().int().min(1),
    orderNumber: z.number().int().min(1),
    orderUrl: httpUrl,
    product: z.string().min(1).max(300),
    note: z.string().min(1).max(1000).optional(),
    /** Where to send the recording. */
    mailbox: z.email().optional(),
    amount: z.number().int().min(1).optional(),
  }),
  "attack-notify": z.object({ kind: z.enum(["signups", "orders"]), adminUrl: httpUrl }),
  "code-problem-notify": z.object({
    problemNumber: z.number().int().min(1),
    orderNumber: z.number().int().min(1),
    name: z.string().min(1).max(200),
    email: z.email(),
    product: z.string().min(1).max(300),
    reason: z.enum(PROBLEM_REASONS),
    details: z.string().min(1).max(2000),
    videoUrl: httpUrl.nullable(),
    adminUrl: httpUrl,
  }),
  "question-notify": z.object({
    number: z.number().int().min(1),
    product: z.string().min(1).max(300),
    question: z.string().min(1).max(500),
    adminUrl: httpUrl,
  }),
  "question-answered": z.object({
    product: z.string().min(1).max(300),
    question: z.string().min(1).max(500),
    answer: z.string().min(1).max(2000),
    productUrl: httpUrl,
  }),
  // The product's name in the language the alert was asked in, a link to its page, and a link to where alerts are managed.
  "back-in-stock": z.object({
    productTitle: z.string().min(1).max(300),
    productUrl: httpUrl,
    alertsUrl: httpUrl,
  }),
  // Confirms that an account was deleted. Nothing personal in it: the address is the row's recipient.
  "account-deleted": z.object({}),
  "contact-received": z.object({
    number: z.number().int().min(1),
    name: z.string().min(1).max(120),
  }),
  "contact-notify": z.object({
    number: z.number().int().min(1),
    name: z.string().min(1).max(120),
    email: z.email(),
    topic: z.string().min(1).max(40),
    body: z.string().min(1).max(4000),
    adminUrl: httpUrl,
  }),
  "newsletter-confirm": z.object({ confirmUrl: httpUrl }),
  "legal-notice": z.object({
    document: z.enum(["TERMS", "PRIVACY", "COOKIES", "RETURNS", "SHIPPING", "WARRANTY"]),
    effectiveOn: z.string().min(1).max(60),
    summary: z.string().min(1).max(2000),
    url: httpUrl,
  }),
  "low-stock": z.object({
    items: z
      .array(z.object({ title: z.string().min(1).max(300), available: z.number().int().min(0) }))
      .min(1)
      .max(50),
    adminUrl: httpUrl,
  }),
  test: z.object({}),
} as const satisfies Record<EmailTemplate, z.ZodType>;

export type EmailPayload<T extends EmailTemplate> = z.infer<(typeof emailPayloads)[T]>;

/** A code or link is useless after it expires, so the outbox never sends it late. */
export function outboxExpiry(template: EmailTemplate, payload: unknown, now: Date): Date {
  // A security notice stays useful for a day (a delayed "your password was changed" is still worth reading); a code or
  // link is useless after it expires.
  const minutes =
    template === "password-changed" ||
    template === "account-deleted" ||
    template === "email-changed" ||
    template === "email-reverted" ||
    template === "email-revert-released"
      ? 24 * 60
      : template === "order-placed" ||
          template === "order-cancelled" ||
          template === "order-shipped" ||
          template === "return-update" ||
          template === "refund-sent" ||
          template === "transfer-waiting" ||
          template === "codes-ready" ||
          template === "codes-checking" ||
          template === "code-problem" ||
          template === "code-problem-notify" ||
          template === "attack-notify" ||
          template === "question-notify" ||
          template === "question-answered" ||
          template === "contact-received" ||
          template === "contact-notify"
        ? 48 * 60
        : template === "back-in-stock" ||
            template === "newsletter-confirm" ||
            template === "low-stock"
          ? 24 * 60
          : template === "legal-notice"
            ? 7 * 24 * 60
            : template === "test" ||
                template === "account-exists" ||
                template === "email-change-taken"
              ? 60
              : ((payload as { expiresMinutes?: number }).expiresMinutes ?? 15);
  return new Date(now.getTime() + minutes * 60_000);
}

export const OUTBOX_MAX_ATTEMPTS = 5;
/** Delay before attempt N+1 after N failures: 1 min, 5 min, 30 min, 2 h. */
const BACKOFF_MS = [60_000, 5 * 60_000, 30 * 60_000, 2 * 60 * 60_000] as const;

export function nextAttemptAt(failedAttempts: number, now: Date): Date {
  const delay = BACKOFF_MS[Math.min(failedAttempts, BACKOFF_MS.length) - 1] ?? BACKOFF_MS[0];
  return new Date(now.getTime() + delay);
}

export function isExpired(expiresAt: Date, now: Date): boolean {
  return expiresAt.getTime() <= now.getTime();
}

/** Sent, failed and expired rows are deleted after this long. */
export const OUTBOX_RETENTION_DAYS = 7;
