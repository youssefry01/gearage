import {
  defaultProtectionSettings,
  PROTECTION_SETTINGS_KEY,
  protectionSettingsSchema,
} from "@/domain/protection";
import type { z } from "zod";
import {
  SHIPPING_SETTINGS_KEY,
  shippingSettingsSchema,
  uncoveredGovernorates,
} from "@/domain/shipping";
import { defaultGiftSettings, GIFT_SETTINGS_KEY, giftSettingsSchema } from "@/domain/gift-settings";
import {
  defaultPaymentSettings,
  PAYMENT_SETTINGS_KEY,
  paymentSettingsSchema,
} from "@/domain/payment-settings";
import type { StaffActor } from "@/domain/staff";
import type { promoSchema, zoneSchema } from "@/domain/store-content";
import {
  CONTACT_SETTINGS_KEY,
  contactSettingsSchema,
  ORDERING_SETTINGS_KEY,
  SELLER_SETTINGS_KEY,
  SEARCH_SETTINGS_KEY,
  defaultOrderingSettings,
  defaultSearchSettings,
  orderingSettingsSchema,
  searchSettingsSchema,
  sellerSettingsSchema,
  TOP_BAR_SETTINGS_KEY,
  topBarSettingsSchema,
} from "@/domain/store-settings";
import { AppError } from "@/lib/errors";
import { getDb } from "@/server/db";
import type { Prisma } from "@/generated/prisma/client";
import { recordAudit } from "@/server/services/audit.service";

const taken = (field: string) =>
  new AppError("CONFLICT", "In use", { details: { field, issue: "taken" } });

// --- Promo codes ---------------------------------------------------------------------------------------------------

export async function listPromos() {
  const db = getDb();
  const [rows, used] = await Promise.all([
    db.promoCode.findMany({
      orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
      include: { categories: { select: { categoryId: true } } },
    }),
    db.promoRedemption.groupBy({
      by: ["promoCodeId"],
      where: { releasedAt: null },
      _count: { _all: true },
      _sum: { amount: true },
    }),
  ]);
  const by = new Map(used.map((u) => [u.promoCodeId, u]));
  return rows.map((r) => ({
    ...r,
    uses: by.get(r.id)?._count._all ?? 0,
    given: by.get(r.id)?._sum.amount ?? 0,
  }));
}

/** Saves a code. Once a code has been used its kind and value are fixed: past orders were promised exactly that. */
export async function savePromo(
  input: z.output<typeof promoSchema>,
  actor: StaffActor,
  now = new Date(),
) {
  const { id, percent, amount, categoryIds, ...rest } = input;
  const value = input.kind === "PERCENT" ? Math.round((percent ?? 0) * 100) : amount!;
  const data = { ...rest, value, maxDiscount: input.kind === "PERCENT" ? input.maxDiscount : null };
  await getDb().$transaction(async (tx) => {
    if (
      (await tx.promoCode.count({
        where: { code: data.code, ...(id ? { id: { not: id } } : {}) },
      })) > 0
    )
      throw taken("code");
    const current = id
      ? await tx.promoCode.findUnique({
          where: { id },
          include: { _count: { select: { redemptions: true } } },
        })
      : null;
    if (id && !current) throw new AppError("NOT_FOUND", "No such code");
    if (
      current &&
      current._count.redemptions > 0 &&
      (current.kind !== data.kind || current.value !== value || current.code !== data.code)
    )
      throw new AppError("CONFLICT", "Already used", {
        details: { field: "code", issue: "promo_used" },
      });
    const saved = id
      ? await tx.promoCode.update({ where: { id }, data: { ...data, updatedAt: now } })
      : await tx.promoCode.create({ data: { ...data, createdAt: now, updatedAt: now } });
    await tx.promoCodeCategory.deleteMany({ where: { promoCodeId: saved.id } });
    if (categoryIds.length > 0)
      await tx.promoCodeCategory.createMany({
        data: categoryIds.map((categoryId) => ({ promoCodeId: saved.id, categoryId })),
      });
    await recordAudit(
      tx,
      actor,
      {
        action: id ? "promo.updated" : "promo.created",
        entityType: "promo",
        entityId: saved.id,
        label: saved.code,
        details: { kind: saved.kind, value, active: saved.isActive },
      },
      now,
    );
  });
}

// --- Shipping --------------------------------------------------------------------------------------------------------

export async function getShippingAdmin() {
  const db = getDb();
  const [zones, setting] = await Promise.all([
    db.shippingZone.findMany({
      orderBy: [{ sortOrder: "asc" }, { code: "asc" }],
      include: { governorates: true },
    }),
    db.storeSetting.findUnique({ where: { key: SHIPPING_SETTINGS_KEY } }),
  ]);
  const rows = zones.map((z) => ({ ...z, governorates: z.governorates.map((g) => g.governorate) }));
  return {
    zones: rows,
    uncovered: uncoveredGovernorates(rows),
    threshold: shippingSettingsSchema
      .catch({ freeShippingThreshold: null })
      .parse(setting?.value ?? {}).freeShippingThreshold,
  };
}

/** Saves a zone. A governorate belongs to one zone, so choosing it here takes it out of the zone it was in. */
export async function saveZone(
  input: z.output<typeof zoneSchema>,
  actor: StaffActor,
  now = new Date(),
) {
  const { id, governorates, ...data } = input;
  await getDb().$transaction(async (tx) => {
    let zoneId = id;
    if (id) await tx.shippingZone.update({ where: { id }, data: { ...data, updatedAt: now } });
    else {
      const last = await tx.shippingZone.aggregate({ _max: { sortOrder: true } });
      const base =
        data.nameEn
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || "zone";
      let code = base;
      for (let n = 2; (await tx.shippingZone.count({ where: { code } })) > 0; n++)
        code = `${base}-${n}`;
      zoneId = (
        await tx.shippingZone.create({
          data: {
            ...data,
            code,
            sortOrder: (last._max.sortOrder ?? 0) + 1,
            createdAt: now,
            updatedAt: now,
          },
        })
      ).id;
    }
    await tx.shippingZoneGovernorate.deleteMany({
      where: { OR: [{ zoneId: zoneId! }, { governorate: { in: governorates } }] },
    });
    if (governorates.length > 0)
      await tx.shippingZoneGovernorate.createMany({
        data: governorates.map((governorate) => ({ governorate, zoneId: zoneId! })),
      });
    await recordAudit(
      tx,
      actor,
      {
        action: id ? "shipping.zone_updated" : "shipping.zone_created",
        entityType: "shipping",
        entityId: zoneId!,
        label: data.nameEn,
        details: {
          fee: data.fee,
          days: `${data.etaMinDays}-${data.etaMaxDays}`,
          active: data.isActive,
        },
      },
      now,
    );
  });
}

// --- Settings --------------------------------------------------------------------------------------------------------

const SCHEMAS = {
  contact: [CONTACT_SETTINGS_KEY, contactSettingsSchema],
  topbar: [TOP_BAR_SETTINGS_KEY, topBarSettingsSchema],
  seller: [SELLER_SETTINGS_KEY, sellerSettingsSchema],
  ordering: [ORDERING_SETTINGS_KEY, orderingSettingsSchema],
  search: [SEARCH_SETTINGS_KEY, searchSettingsSchema],
  shipping: [SHIPPING_SETTINGS_KEY, shippingSettingsSchema],
  payments: [PAYMENT_SETTINGS_KEY, paymentSettingsSchema],
  giftcards: [GIFT_SETTINGS_KEY, giftSettingsSchema],
  protection: [PROTECTION_SETTINGS_KEY, protectionSettingsSchema],
} as const;
export type SettingName = keyof typeof SCHEMAS;

export async function getSettingsAdmin() {
  const rows = await getDb().storeSetting.findMany();
  const read = (key: string) => rows.find((r) => r.key === key)?.value;
  return {
    contact: contactSettingsSchema
      .catch(contactSettingsSchema.parse({}))
      .parse(read(CONTACT_SETTINGS_KEY) ?? {}),
    search: searchSettingsSchema
      .catch(defaultSearchSettings)
      .parse(read(SEARCH_SETTINGS_KEY) ?? {}),
    ordering: orderingSettingsSchema
      .catch(defaultOrderingSettings)
      .parse(read(ORDERING_SETTINGS_KEY) ?? {}),
    payments: paymentSettingsSchema
      .catch(defaultPaymentSettings)
      .parse(read(PAYMENT_SETTINGS_KEY) ?? {}),
    giftcards: giftSettingsSchema.catch(defaultGiftSettings).parse(read(GIFT_SETTINGS_KEY) ?? {}),
    protection: protectionSettingsSchema
      .catch(defaultProtectionSettings)
      .parse(read(PROTECTION_SETTINGS_KEY) ?? {}),
    topbar: topBarSettingsSchema.catch({ lines: [] }).parse(read(TOP_BAR_SETTINGS_KEY) ?? {}),
    seller: sellerSettingsSchema
      .nullable()
      .catch(null)
      .parse(read(SELLER_SETTINGS_KEY) ?? null),
  };
}

export async function saveSetting(
  name: SettingName,
  raw: unknown,
  actor: StaffActor,
  now = new Date(),
) {
  const [key, schema] = SCHEMAS[name];
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0]!;
    throw new AppError("VALIDATION_FAILED", "Invalid setting", {
      details: { field: issue.path.join("."), issue: "invalid" },
    });
  }
  const value = parsed.data as Prisma.InputJsonValue;
  await getDb().$transaction(async (tx) => {
    await tx.storeSetting.upsert({ where: { key }, create: { key, value }, update: { value } });
    await recordAudit(
      tx,
      actor,
      { action: "settings.changed", entityType: "settings", entityId: key, label: name },
      now,
    );
  });
}
