/**
 * Shipping zones and the delivery quote (M6a-1, ADR 0030). Pure: no I/O, no framework.
 *
 * A zone is a set of governorates with one flat fee and one delivery estimate in WORKING days. One store-wide
 * free-shipping threshold (a StoreSetting) waives the fee when the goods total reaches it. Money is integer piastres.
 * All fees, estimates and the threshold are ILLUSTRATIVE seed values until the owner confirms them with the delivery
 * partner (HANDOFF launch blocker 2): the UI must never state them as a promise before then.
 */
import { z } from "zod";
import { GOVERNORATE_CODES, isGovernorateCode } from "./egypt-governorates";
import { MAX_PIASTRES, type Piastres } from "./money";

export const SHIPPING_SETTINGS_KEY = "shipping";

/**
 * StoreSetting "shipping". `freeShippingThreshold` is in piastres; null (the default) means no free shipping, which is
 * the safe fallback when the row is missing or invalid (the customer is never promised a waiver the owner did not set).
 */
export const shippingSettingsSchema = z
  .object({
    freeShippingThreshold: z.number().int().min(1).max(MAX_PIASTRES).nullable().default(null),
  })
  .strict();
export type ShippingSettings = z.infer<typeof shippingSettingsSchema>;
export const defaultShippingSettings: ShippingSettings = shippingSettingsSchema.parse({});

/** The rates of one zone, as the quote needs them. */
export type ZoneRates = {
  code: string;
  fee: Piastres;
  etaMinDays: number;
  etaMaxDays: number;
};

export type ShippingQuote =
  | {
      status: "ok";
      zoneCode: string;
      /** What the customer pays for delivery (0 when waived). */
      fee: Piastres;
      /** The zone's fee before any waiver. */
      baseFee: Piastres;
      /** True when the threshold waived a non-zero fee. */
      waived: boolean;
      etaMinDays: number;
      etaMaxDays: number;
      /**
       * How much more goods the customer needs to reach the free-shipping threshold; null when there is no threshold,
       * the zone is already free, or the threshold is reached (then `waived` explains the 0 fee).
       */
      amountToFreeShipping: Piastres | null;
    }
  | { status: "unavailable"; reason: "unknown_governorate" | "no_zone" };

export type QuoteInput = {
  /** The governorate code the person chose (from an address, or the cart's estimate picker). */
  governorate: string;
  /** The zone covering it, or null when none is active. Looked up by the caller (the service). */
  zone: ZoneRates | null;
  /**
   * The goods total the threshold is compared with, in piastres: what the customer pays for the items AFTER any
   * item-level discount and BEFORE delivery (ADR 0030 item 4). Never includes the delivery fee itself.
   */
  goodsTotal: Piastres;
  freeShippingThreshold: Piastres | null;
};

export function quoteShipping(input: QuoteInput): ShippingQuote {
  if (!isGovernorateCode(input.governorate))
    return { status: "unavailable", reason: "unknown_governorate" };
  const zone = input.zone;
  if (!zone) return { status: "unavailable", reason: "no_zone" };
  const threshold = input.freeShippingThreshold;
  const reached = threshold !== null && input.goodsTotal >= threshold;
  const waived = reached && zone.fee > 0;
  const remaining =
    threshold !== null && !reached && zone.fee > 0 ? threshold - input.goodsTotal : null;
  return {
    status: "ok",
    zoneCode: zone.code,
    fee: waived ? 0 : zone.fee,
    baseFee: zone.fee,
    waived,
    etaMinDays: zone.etaMinDays,
    etaMaxDays: zone.etaMaxDays,
    amountToFreeShipping: remaining,
  };
}

/** Governorate codes (of the 27) that no ACTIVE zone covers. A non-empty result means customers there cannot check out. */
export function uncoveredGovernorates(
  zones: readonly { isActive: boolean; governorates: readonly string[] }[],
): string[] {
  const covered = new Set(zones.filter((z) => z.isActive).flatMap((z) => z.governorates));
  return GOVERNORATE_CODES.filter((code) => !covered.has(code));
}
