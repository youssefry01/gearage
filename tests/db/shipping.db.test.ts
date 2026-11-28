import { beforeEach, describe, expect, it } from "vitest";
import { GOVERNORATE_CODES } from "@/domain/egypt-governorates";
import { fromPounds } from "@/domain/money";
import { SHIPPING_SETTINGS_KEY } from "@/domain/shipping";
import {
  findUncoveredGovernorates,
  getShippingSettings,
  quoteShippingFor,
} from "@/server/services/shipping.service";
import { db, resetData } from "./helpers";

const now = new Date("2026-11-26T10:00:00Z");
const zoneData = (code: string, over: Record<string, unknown> = {}) => ({
  code,
  nameEn: code,
  nameAr: `${code}-ar`,
  fee: 6000,
  etaMinDays: 1,
  etaMaxDays: 2,
  createdAt: now,
  updatedAt: now,
  ...over,
});

beforeEach(resetData);

async function refuses(promise: Promise<unknown>, constraint: RegExp) {
  await expect(promise).rejects.toThrow(constraint);
}

describe("shipping zone constraints", () => {
  it("a governorate belongs to at most one zone (primary key)", async () => {
    const a = await db().shippingZone.create({ data: zoneData("zone-a") });
    const b = await db().shippingZone.create({ data: zoneData("zone-b") });
    await db().shippingZoneGovernorate.create({ data: { governorate: "cairo", zoneId: a.id } });
    await refuses(
      db().shippingZoneGovernorate.create({ data: { governorate: "cairo", zoneId: b.id } }),
      /Unique constraint|shipping_zone_governorate_pkey/i,
    );
  });

  it("zone codes are unique and shaped like machine keys", async () => {
    await db().shippingZone.create({ data: zoneData("zone-a") });
    await refuses(db().shippingZone.create({ data: zoneData("zone-a") }), /Unique constraint/i);
    for (const code of ["Zone A", "zone_a", "-zone", "zone-", "1zone", "x".repeat(41)]) {
      await refuses(db().shippingZone.create({ data: zoneData(code) }), /shipping_zone_code_check/);
    }
  });

  it("refuses a negative fee but allows a free zone", async () => {
    await refuses(
      db().shippingZone.create({ data: zoneData("neg", { fee: -1 }) }),
      /shipping_zone_fee_check/,
    );
    await expect(
      db().shippingZone.create({ data: zoneData("free", { fee: 0 }) }),
    ).resolves.toBeTruthy();
  });

  it("refuses impossible delivery estimates", async () => {
    for (const [min, max] of [
      [0, 1],
      [3, 2],
      [1, 61],
    ] as const) {
      await refuses(
        db().shippingZone.create({
          data: zoneData(`eta-${min}-${max}`, { etaMinDays: min, etaMaxDays: max }),
        }),
        /shipping_zone_eta_check/,
      );
    }
    await expect(
      db().shippingZone.create({ data: zoneData("ok", { etaMinDays: 5, etaMaxDays: 5 }) }),
    ).resolves.toBeTruthy();
  });

  it("refuses blank names and malformed governorate codes", async () => {
    await refuses(
      db().shippingZone.create({ data: zoneData("blank", { nameEn: "   " }) }),
      /shipping_zone_name_check/,
    );
    const z = await db().shippingZone.create({ data: zoneData("zone-a") });
    for (const governorate of ["Cairo", "cairo_1", "", "a".repeat(25)]) {
      await refuses(
        db().shippingZoneGovernorate.create({ data: { governorate, zoneId: z.id } }),
        /shipping_zone_governorate_check/,
      );
    }
  });

  it("deleting a zone releases its governorates", async () => {
    const z = await db().shippingZone.create({ data: zoneData("zone-a") });
    await db().shippingZoneGovernorate.create({ data: { governorate: "giza", zoneId: z.id } });
    await db().shippingZone.delete({ where: { id: z.id } });
    expect(await db().shippingZoneGovernorate.count()).toBe(0);
  });
});

describe("quoteShippingFor", () => {
  async function setUp(threshold: number | null = fromPounds(5000)) {
    const z = await db().shippingZone.create({
      data: zoneData("greater-cairo", { fee: fromPounds(60) }),
    });
    for (const g of ["cairo", "giza"])
      await db().shippingZoneGovernorate.create({ data: { governorate: g, zoneId: z.id } });
    if (threshold !== null)
      await db().storeSetting.create({
        data: {
          key: SHIPPING_SETTINGS_KEY,
          value: { freeShippingThreshold: threshold },
          updatedAt: now,
        },
      });
    return z;
  }

  it("quotes a covered governorate from the database", async () => {
    await setUp();
    expect(await quoteShippingFor("giza", fromPounds(1000))).toMatchObject({
      status: "ok",
      zoneCode: "greater-cairo",
      fee: fromPounds(60),
      amountToFreeShipping: fromPounds(4000),
    });
    expect(await quoteShippingFor("cairo", fromPounds(5000))).toMatchObject({
      fee: 0,
      waived: true,
    });
  });

  it("is unavailable for a governorate with no zone, an inactive zone, or a made-up code", async () => {
    const z = await setUp();
    expect(await quoteShippingFor("aswan", 1000)).toEqual({
      status: "unavailable",
      reason: "no_zone",
    });
    await db().shippingZone.update({ where: { id: z.id }, data: { isActive: false } });
    expect(await quoteShippingFor("cairo", 1000)).toEqual({
      status: "unavailable",
      reason: "no_zone",
    });
    expect(await quoteShippingFor("atlantis", 1000)).toEqual({
      status: "unavailable",
      reason: "unknown_governorate",
    });
  });

  it("offers no free shipping when the setting is missing or invalid", async () => {
    await setUp(null);
    expect(await getShippingSettings()).toEqual({ freeShippingThreshold: null });
    expect(await quoteShippingFor("cairo", fromPounds(999_999))).toMatchObject({
      fee: fromPounds(60),
      waived: false,
    });
    await db().storeSetting.create({
      data: {
        key: SHIPPING_SETTINGS_KEY,
        value: { freeShippingThreshold: "5000" },
        updatedAt: now,
      },
    });
    expect(await quoteShippingFor("cairo", fromPounds(999_999))).toMatchObject({ waived: false });
  });

  it("reports the governorates no active zone covers", async () => {
    await setUp();
    const missing = await findUncoveredGovernorates();
    expect(missing).toHaveLength(GOVERNORATE_CODES.length - 2);
    expect(missing).not.toContain("cairo");
  });
});
