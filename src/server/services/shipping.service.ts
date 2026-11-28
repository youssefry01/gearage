import { isGovernorateCode } from "@/domain/egypt-governorates";
import type { Piastres } from "@/domain/money";
import {
  SHIPPING_SETTINGS_KEY,
  defaultShippingSettings,
  quoteShipping,
  shippingSettingsSchema,
  uncoveredGovernorates,
  type ShippingQuote,
  type ShippingSettings,
} from "@/domain/shipping";
import { readValidatedSetting } from "@/server/services/store-settings.service";
import { findActiveZoneForGovernorate, listZones } from "@/server/repositories/shipping.repository";

/** Free-shipping threshold. Falls back to "no free shipping" when the row is missing or invalid (never promises a waiver). */
export const getShippingSettings = (): Promise<ShippingSettings> =>
  readValidatedSetting(SHIPPING_SETTINGS_KEY, shippingSettingsSchema, defaultShippingSettings);

/**
 * The delivery quote for a governorate and a goods total (piastres, after item discounts, before delivery).
 * A code that is not one of the 27 is refused without a database read. A database failure THROWS: unlike a display
 * setting, a fee must never silently default, so the caller (cart, checkout) shows "could not calculate delivery".
 */
export async function quoteShippingFor(
  governorate: string,
  goodsTotal: Piastres,
): Promise<ShippingQuote> {
  if (!isGovernorateCode(governorate))
    return quoteShipping({ governorate, zone: null, goodsTotal, freeShippingThreshold: null });
  const [zone, settings] = await Promise.all([
    findActiveZoneForGovernorate(governorate),
    getShippingSettings(),
  ]);
  return quoteShipping({
    governorate,
    zone: zone && {
      code: zone.code,
      fee: zone.fee,
      etaMinDays: zone.etaMinDays,
      etaMaxDays: zone.etaMaxDays,
    },
    goodsTotal,
    freeShippingThreshold: settings.freeShippingThreshold,
  });
}

/** Governorates customers cannot ship to right now (no active zone). Empty is the healthy state. */
export async function findUncoveredGovernorates(): Promise<string[]> {
  return uncoveredGovernorates(await listZones());
}
