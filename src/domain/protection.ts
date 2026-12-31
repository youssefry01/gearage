import { z } from "zod";

/**
 * Protection against bots that sign up and order in large numbers (ADR 0063). Limits per connection stop one attacker; these
 * count for the whole store, so they also hold against a group. Pure.
 */
export const PROTECTION_SETTINGS_KEY = "protection";

export const protectionSettingsSchema = z.strictObject({
  /** On during an attack: only people who have received an order may pay later, and sign-ups are slowed down further. */
  underAttack: z.boolean().default(false),
  /** Unpaid orders one new customer, or one delivery phone, may have open at a time. */
  openOrders: z.coerce.number().int().min(1).max(100_000).default(3),
  /** The largest pay-later order of a new customer, in piastres. Null: no limit. */
  newCustomerMax: z.number().int().min(1).max(2_000_000_000).nullable().default(50_000_00),
  /** Pay-later orders of new customers in one hour, for the whole store. */
  newPerHour: z.coerce.number().int().min(1).max(100_000).default(15),
});
export type ProtectionSettings = z.infer<typeof protectionSettingsSchema>;
export const defaultProtectionSettings: ProtectionSettings = protectionSettingsSchema.parse({});

/** Someone who has paid or received an order before may have more open at once. */
const KNOWN_FACTOR = 3;
/** Card orders hold their items for half an hour only, so more of them may wait at the same time. */
const CARD_FACTOR = 4;

export type OrderFacts = {
  method: "COD" | "CARD" | "TRANSFER";
  total: number;
  blocked: boolean;
  /** Has paid for or received an order. */
  known: boolean;
  /** Card payment is offered, so nobody is left without a way to order. */
  cardOffered: boolean;
  openOfCustomer: number;
  /** Card orders of this customer that wait for their payment now. */
  waitingOfCustomer: number;
  openOfPhone: number;
  /** Pay-later orders of new customers in the last hour. */
  newLastHour: number;
  /** Card orders of new customers waiting for their payment now. */
  newWaitingForCard: number;
};
export type OrderRefusal =
  "orders_blocked" | "open_orders" | "prepaid_only" | "first_order_max" | "pay_later_busy";

/** Why this order is refused, or null. What the person can change comes before what the store limits. */
export function refuseOrder(f: OrderFacts, s: ProtectionSettings): OrderRefusal | null {
  if (f.blocked) return "orders_blocked";
  const open = s.openOrders * (f.known ? KNOWN_FACTOR : 1);
  // Someone who pays now is welcome, whatever is still on its way to them.
  if (f.method === "CARD") {
    if (f.waitingOfCustomer >= open) return "open_orders";
    return !f.known && f.newWaitingForCard >= s.newPerHour * CARD_FACTOR ? "pay_later_busy" : null;
  }
  if (f.openOfCustomer >= open || f.openOfPhone >= open) return "open_orders";
  if (f.known) return null;
  if (s.underAttack) return "prepaid_only";
  if (f.cardOffered && s.newCustomerMax !== null && f.total > s.newCustomerMax)
    return "first_order_max";
  return f.newLastHour >= s.newPerHour ? "pay_later_busy" : null;
}

/** What the checkout tells someone before they press the button: why they cannot pay later, and up to which amount they can. */
export type PayLater = { issue: OrderRefusal | null; max: number | null };
export function payLaterFor(
  f: Omit<OrderFacts, "method" | "total">,
  s: ProtectionSettings,
): PayLater {
  return {
    issue: refuseOrder({ ...f, method: "COD", total: 0 }, s),
    max: f.known || !f.cardOffered ? null : s.newCustomerMax,
  };
}

/**
 * The mailbox behind an address: what stands after a plus belongs to the same person, and Gmail ignores dots. Only for counting;
 * the account keeps the address as typed.
 */
export function mailboxOf(email: string): string {
  const at = email.lastIndexOf("@");
  const domain = domainOf(email);
  const name = email.slice(0, at).trim().toLowerCase().split("+")[0]!;
  return domain === "gmail.com" ? `${name.replaceAll(".", "")}@gmail.com` : `${name}@${domain}`;
}

export function domainOf(email: string): string {
  const domain = email
    .slice(email.lastIndexOf("@") + 1)
    .trim()
    .toLowerCase();
  return domain === "googlemail.com" ? "gmail.com" : domain;
}

/** Where everybody has a mailbox. Any other domain can belong to one attacker, who then owns every address on it. */
const SHARED_DOMAINS = new Set(
  (
    "gmail.com outlook.com hotmail.com live.com msn.com yahoo.com yahoo.co.uk ymail.com icloud.com me.com mac.com " +
    "proton.me protonmail.com aol.com gmx.com gmx.net mail.com zoho.com yandex.com yandex.ru mail.ru"
  ).split(" "),
);
export const isSharedDomain = (domain: string): boolean => SHARED_DOMAINS.has(domain);

/**
 * How many emails people without a proved address may cause: codes, "you have an account", newsletter, contact. Half of what the
 * email plan sends in a day, so that orders and password emails of customers always get through.
 */
export function strangerMail(
  dailyPlan: number,
  underAttack: boolean,
): { hour: number; day: number } {
  const day = Math.max(10, Math.floor(dailyPlan / 2));
  const hour = Math.max(5, Math.floor(day / 5));
  return { day, hour: underAttack ? Math.max(5, Math.floor(hour / 3)) : hour };
}
