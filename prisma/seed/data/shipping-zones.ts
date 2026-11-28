/**
 * Shipping zones by governorate (inserted by the seed since M6a-1, ADR 0030). Fees, delivery times and the
 * free-shipping threshold are ILLUSTRATIVE and must be confirmed with the delivery partner before launch (HANDOFF
 * known issue 20 and launch blocker 2: no delivery claim is shown to shoppers until the owner confirms them). The
 * governorate codes are the address book's (`src/domain/egypt-governorates.ts`); a test proves every one is covered.
 */
import { GOVERNORATES } from "@/domain/egypt-governorates";
import type { Localized } from "../types";
import { t } from "./helpers";

export type SeedGovernorate = { code: string; name: Localized };
export type SeedShippingZone = {
  code: string;
  name: Localized;
  governorates: readonly string[];
  /** Illustrative flat fee in whole EGP. */
  feeEgp: number;
  /** Delivery estimate in working days. */
  etaDays: { min: number; max: number };
};

/** The 27 governorates of Egypt: the address book's list (one source of truth, so the codes can never drift apart). */
export const governorates: readonly SeedGovernorate[] = GOVERNORATES.map((g) => ({
  code: g.code,
  name: t(g.en, g.ar),
}));

export const shippingZones: readonly SeedShippingZone[] = [
  {
    code: "greater-cairo",
    name: t("Greater Cairo", "القاهرة الكبرى"),
    governorates: ["cairo", "giza", "qalyubia"],
    feeEgp: 60,
    etaDays: { min: 1, max: 2 },
  },
  {
    code: "alexandria",
    name: t("Alexandria", "الإسكندرية"),
    governorates: ["alexandria"],
    feeEgp: 80,
    etaDays: { min: 2, max: 3 },
  },
  {
    code: "delta",
    name: t("Nile Delta", "الدلتا"),
    governorates: [
      "dakahlia",
      "sharqia",
      "gharbia",
      "monufia",
      "kafr-el-sheikh",
      "beheira",
      "damietta",
    ],
    feeEgp: 90,
    etaDays: { min: 2, max: 3 },
  },
  {
    code: "canal",
    name: t("Suez Canal", "القناة"),
    governorates: ["port-said", "ismailia", "suez"],
    feeEgp: 90,
    etaDays: { min: 2, max: 3 },
  },
  {
    code: "upper-egypt",
    name: t("Upper Egypt", "الصعيد"),
    governorates: ["fayoum", "beni-suef", "minya", "asyut", "sohag", "qena", "luxor", "aswan"],
    feeEgp: 110,
    etaDays: { min: 3, max: 5 },
  },
  {
    code: "red-sea-sinai-frontier",
    name: t("Red Sea, Sinai and Frontier", "البحر الأحمر وسيناء والمحافظات الحدودية"),
    governorates: ["red-sea", "new-valley", "matrouh", "north-sinai", "south-sinai"],
    feeEgp: 140,
    etaDays: { min: 4, max: 7 },
  },
];

/** Orders at or above this amount ship free (illustrative, whole EGP). Stored as the StoreSetting "shipping" by the seed (M6a-1). */
export const freeShippingThresholdEgp = 5000;
