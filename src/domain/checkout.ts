import { locales } from "@/i18n/locales";
import { z } from "zod";
import { PAYMENT_METHODS } from "./payment-settings";

/**
 * Checkout rules that need no I/O (ADR 0034). Two things live here:
 *  - the shape of what the browser may send when placing an order (everything else is read on the server), and
 *  - what the shopper is told and where they go for each way `placeCodOrder` can refuse.
 */

export const IDEMPOTENCY_KEY_LENGTH = { min: 8, max: 80 } as const;

export const placeOrderSchema = z
  .object({
    /** What is ordered from the cart: goods, or gift cards (ADR 0059). */
    kind: z.enum(["goods", "codes"]).default("goods"),
    /** Null for gift cards, which go nowhere. */
    addressId: z.uuid().nullable(),
    /** The code as stored on the device (upper case) or null. The server re-checks it from scratch. */
    promoCode: z.string().max(40).nullable(),
    /** The total (piastres) shown on the review. If the server computes another one, the order is refused. */
    expectedTotal: z.number().int().min(0).max(2_147_483_647),
    idempotencyKey: z
      .string()
      .min(IDEMPOTENCY_KEY_LENGTH.min)
      .max(IDEMPOTENCY_KEY_LENGTH.max)
      .regex(/^[A-Za-z0-9_-]+$/),
    acceptedTerms: z.literal(true),
    /** The terms for codes; required by the server for gift cards. */
    acceptedCodeTerms: z.boolean().default(false),
    locale: z.enum(locales),
    /** How the shopper pays. The server refuses what is switched off or not possible for this order. */
    paymentMethod: z.enum(PAYMENT_METHODS).default("COD"),
  })
  .strict();
export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;
export type PlaceOrderFormInput = z.input<typeof placeOrderSchema>;

/** Message keys under `Checkout.errors`. */
export type CheckoutMessageKey =
  | "termsNotAccepted"
  | "emailUnverified"
  | "addressUnavailable"
  | "cartEmpty"
  | "cartChanged"
  | "unsupportedProduct"
  | "cardUnavailable"
  | "methodUnavailable"
  | "codeTermsNotAccepted"
  | "codeLimit"
  | "ordersPaused"
  | "ordersBlocked"
  | "openOrders"
  | "prepaidOnly"
  | "firstOrderMax"
  | "payLaterBusy"
  | "promoUnavailable"
  | "deliveryUnavailable"
  | "totalChanged"
  | "outOfStock"
  | "rateLimited"
  | "unavailable"
  | "signedOut"
  | "generic";

export type CheckoutOutcome = {
  messageKey: CheckoutMessageKey;
  /**
   * The cart changed under the shopper (a price, stock, a code): nothing was ordered, so they go back to the cart to
   * see the new figures. Never a silent new price (decision 31f).
   */
  toCart: boolean;
  /** The applied code did not hold: it is removed from the device so it is not re-checked on every view. */
  clearPromo: boolean;
};

const stay = (messageKey: CheckoutMessageKey): CheckoutOutcome => ({
  messageKey,
  toCart: false,
  clearPromo: false,
});
const cart = (messageKey: CheckoutMessageKey, clearPromo = false): CheckoutOutcome => ({
  messageKey,
  toCart: true,
  clearPromo,
});

/** What a refused order means for the screen. `issue` is `details.issue` of the AppError, `code` its code. */
export function checkoutOutcome(
  error: { code?: string; issue?: string } | undefined,
): CheckoutOutcome {
  switch (error?.issue) {
    case "terms_not_accepted":
      return stay("termsNotAccepted");
    case "email_unverified":
      return stay("emailUnverified");
    case "address_unavailable":
      return stay("addressUnavailable");
    case "delivery_unavailable":
      return stay("deliveryUnavailable");
    case "card_unavailable":
      return stay("cardUnavailable");
    case "method_unavailable":
      return stay("methodUnavailable");
    case "code_terms_not_accepted":
      return stay("codeTermsNotAccepted");
    case "code_limit":
      return stay("codeLimit");
    case "orders_blocked":
      return stay("ordersBlocked");
    case "open_orders":
      return stay("openOrders");
    case "prepaid_only":
      return stay("prepaidOnly");
    case "first_order_max":
      return stay("firstOrderMax");
    case "pay_later_busy":
      return stay("payLaterBusy");
    case "orders_paused":
      return stay("ordersPaused");
    case "cart_empty":
      return cart("cartEmpty");
    case "cart_changed":
      return cart("cartChanged");
    case "unsupported_product":
      return cart("unsupportedProduct");
    case "promo_unavailable":
      return cart("promoUnavailable", true);
    case "total_changed":
      return cart("totalChanged");
    case "insufficient_stock":
      return cart("outOfStock");
    default:
      break;
  }
  if (error?.code === "UNAUTHENTICATED") return stay("signedOut");
  if (error?.code === "RATE_LIMITED") return stay("rateLimited");
  if (error?.code === "UNAVAILABLE") return stay("unavailable");
  return stay("generic");
}
