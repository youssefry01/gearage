import {
  SELLER_SETTINGS_KEY,
  sellerSettingsSchema,
  type SellerSettings,
} from "@/domain/store-settings";
import { getDb } from "@/server/db";

/** Staff only (`npm run ops`), until the admin screens exist (M11). */
export async function readSeller(): Promise<SellerSettings | null> {
  const row = await getDb().storeSetting.findUnique({ where: { key: SELLER_SETTINGS_KEY } });
  return row ? sellerSettingsSchema.parse(row.value) : null;
}

export async function saveSeller(raw: unknown): Promise<void> {
  const value = sellerSettingsSchema.parse(raw);
  await getDb().storeSetting.upsert({
    where: { key: SELLER_SETTINGS_KEY },
    create: { key: SELLER_SETTINGS_KEY, value },
    update: { value },
  });
}
