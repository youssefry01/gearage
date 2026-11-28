import { getDb } from "@/server/db";

export type ZoneRow = {
  id: string;
  code: string;
  nameEn: string;
  nameAr: string;
  fee: number;
  etaMinDays: number;
  etaMaxDays: number;
  isActive: boolean;
  sortOrder: number;
  governorates: string[];
};

/** The ACTIVE zone covering a governorate code, or null. One indexed read (the code is the link table's primary key). */
export async function findActiveZoneForGovernorate(governorate: string): Promise<ZoneRow | null> {
  const link = await getDb().shippingZoneGovernorate.findUnique({
    where: { governorate },
    include: { zone: { include: { governorates: { select: { governorate: true } } } } },
  });
  if (!link || !link.zone.isActive) return null;
  return toRow(link.zone);
}

/** All zones (active or not) with their governorates, in display order. For coverage checks and later the admin. */
export async function listZones(): Promise<ZoneRow[]> {
  const zones = await getDb().shippingZone.findMany({
    orderBy: [{ sortOrder: "asc" }, { code: "asc" }],
    include: { governorates: { select: { governorate: true } } },
  });
  return zones.map(toRow);
}

function toRow(z: {
  id: string;
  code: string;
  nameEn: string;
  nameAr: string;
  fee: number;
  etaMinDays: number;
  etaMaxDays: number;
  isActive: boolean;
  sortOrder: number;
  governorates: { governorate: string }[];
}): ZoneRow {
  return {
    id: z.id,
    code: z.code,
    nameEn: z.nameEn,
    nameAr: z.nameAr,
    fee: z.fee,
    etaMinDays: z.etaMinDays,
    etaMaxDays: z.etaMaxDays,
    isActive: z.isActive,
    sortOrder: z.sortOrder,
    governorates: z.governorates.map((g) => g.governorate).sort(),
  };
}
