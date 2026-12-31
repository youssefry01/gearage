import { locales } from "@/i18n/locales";
import { z } from "zod";
import { optionalPounds, optionalText, pounds, requiredText } from "./admin-input";
import { SLUG_PATTERN } from "./catalog";
import { GOVERNORATE_CODES, isGovernorateCode } from "./egypt-governorates";
import { normalizePromoCode } from "./promo";

/** Forms for the content and rules staff edit. Error codes are translated by the admin area. */
const whole = (min: number, max: number) =>
  z.coerce.number({ error: "number" }).int("number").min(min, "number").max(max, "number");
const optionalWhole = (max: number) =>
  z
    .union([z.literal(""), z.null(), whole(1, max)])
    .transform((v) => (typeof v === "number" ? v : null));

/** "2026-12-28T14:30" as typed in Cairo becomes a UTC instant (Egypt has summer time, so the offset is looked up). */
export function cairoToUtc(local: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(local);
  if (!m) return null;
  const guess = Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +(m[4] ?? 0), +(m[5] ?? 0));
  const offset = (at: number) => {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat("en-US", {
        timeZone: "Africa/Cairo",
        hourCycle: "h23",
        year: "numeric",
        month: "numeric",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
      })
        .formatToParts(at)
        .map((x) => [x.type, Number(x.value)]),
    );
    return Date.UTC(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!) - at;
  };
  const first = guess - offset(guess);
  return new Date(guess - offset(first));
}
export function utcToCairo(date: Date): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Cairo",
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
      .formatToParts(date)
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
const when = z.string().transform((v, ctx) => {
  const d = cairoToUtc(v);
  if (!d) {
    ctx.addIssue({ code: "custom", message: "date" });
    return z.NEVER;
  }
  return d;
});

export const promoSchema = z
  .object({
    id: z.uuid().nullable(),
    code: requiredText(32).transform((v, ctx) => {
      const code = normalizePromoCode(v);
      if (!code) {
        ctx.addIssue({ code: "custom", message: "promo_code" });
        return z.NEVER;
      }
      return code;
    }),
    description: requiredText(200),
    kind: z.enum(["PERCENT", "FIXED"]),
    percent: z.coerce.number({ error: "number" }).min(0, "number").max(100, "number").nullable(),
    amount: optionalPounds,
    minOrder: optionalPounds,
    maxDiscount: optionalPounds,
    startsAt: when,
    expiresAt: z
      .union([z.literal(""), z.null(), when])
      .transform((v) => (v instanceof Date ? v : null)),
    usageLimit: optionalWhole(1_000_000),
    perUserLimit: optionalWhole(1000),
    isActive: z.boolean(),
    categoryIds: z.array(z.uuid()).max(50),
  })
  .superRefine((p, ctx) => {
    if (p.kind === "PERCENT" && !p.percent)
      ctx.addIssue({ code: "custom", path: ["percent"], message: "required" });
    if (p.kind === "FIXED" && !p.amount)
      ctx.addIssue({ code: "custom", path: ["amount"], message: "required" });
    if (p.expiresAt && p.expiresAt <= p.startsAt)
      ctx.addIssue({ code: "custom", path: ["expiresAt"], message: "date_order" });
  });

export const zoneSchema = z
  .object({
    id: z.uuid().nullable(),
    nameEn: requiredText(80),
    nameAr: requiredText(80),
    fee: pounds,
    etaMinDays: whole(0, 60),
    etaMaxDays: whole(0, 60),
    isActive: z.boolean(),
    governorates: z.array(z.string().refine(isGovernorateCode)).max(GOVERNORATE_CODES.length),
  })
  .refine((z2) => z2.etaMaxDays >= z2.etaMinDays, { path: ["etaMaxDays"], message: "date_order" });

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "time");
export const DAYS = ["sat", "sun", "mon", "tue", "wed", "thu", "fri"] as const;
export const hoursSchema = z.array(z.object({ open: time, close: time }).nullable()).length(7);
export type OpeningHours = z.output<typeof hoursSchema>;
export const branchSchema = z.object({
  id: z.uuid().nullable(),
  slug: requiredText(60).regex(SLUG_PATTERN, "slug"),
  nameEn: requiredText(80),
  nameAr: requiredText(80),
  addressEn: requiredText(300),
  addressAr: requiredText(300),
  governorate: z.string().refine(isGovernorateCode, "required"),
  phone: optionalText(30).refine((v) => v === null || /^\+?[0-9 ()-]{5,30}$/.test(v), "phone"),
  latitude: z.coerce.number({ error: "number" }).min(21, "egypt").max(32.5, "egypt"),
  longitude: z.coerce.number({ error: "number" }).min(24, "egypt").max(37.5, "egypt"),
  hours: hoursSchema,
  isActive: z.boolean(),
  sortOrder: whole(0, 1000),
});
/** Open now? A day that closes after midnight ("18:00" to "02:00") still counts the next morning. */
export function isOpenAt(hours: OpeningHours, now: Date): boolean {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Africa/Cairo",
      hourCycle: "h23",
      weekday: "short",
      hour: "numeric",
      minute: "numeric",
    })
      .formatToParts(now)
      .map((x) => [x.type, x.value]),
  );
  const day = DAYS.indexOf(p.weekday!.toLowerCase() as (typeof DAYS)[number]);
  const at = Number(p.hour) * 60 + Number(p.minute);
  const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const today = hours[day];
  if (today) {
    const [o, c] = [mins(today.open), mins(today.close)];
    if (c > o ? at >= o && at < c : at >= o) return true;
  }
  const before = hours[(day + 6) % 7];
  return !!before && mins(before.close) <= mins(before.open) && at < mins(before.close);
}

export const FAQ_TOPICS = [
  "ORDERS",
  "DELIVERY",
  "PAYMENT",
  "RETURNS",
  "PRODUCTS",
  "GIFT_CARDS",
  "ACCOUNT",
] as const;
/**
 * The questions a product page shows (ADR 0065). Delivery and returns mean nothing for a code, so gift cards have their own.
 */
export const faqForProduct = <
  T extends { topic: (typeof FAQ_TOPICS)[number]; showOnProducts: boolean },
>(
  list: readonly T[],
  isGiftCard: boolean,
): T[] => list.filter((f) => f.showOnProducts && (f.topic === "GIFT_CARDS") === isGiftCard);
export const faqSchema = z.object({
  id: z.uuid().nullable(),
  topic: z.enum(FAQ_TOPICS),
  questionEn: requiredText(200),
  questionAr: requiredText(200),
  answerEn: requiredText(3000),
  answerAr: requiredText(3000),
  sortOrder: whole(0, 1000),
  isActive: z.boolean(),
  showOnProducts: z.boolean(),
});

export const CONTACT_TOPICS = [
  "ORDER",
  "PRODUCT",
  "RETURN",
  "PAYMENT",
  "BUSINESS",
  "OTHER",
] as const;
export const contactSchema = z.object({
  name: requiredText(120),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("email"))
    .pipe(z.string().max(254, "too_long")),
  topic: z.enum(CONTACT_TOPICS, { error: "required" }),
  orderNumber: z
    .union([
      z.literal(""),
      z.null(),
      z.coerce
        .number({ error: "number" })
        .int("number")
        .min(1, "number")
        .max(2_000_000_000, "number"),
    ])
    .transform((v) => (typeof v === "number" ? v : null)),
  body: requiredText(4000).pipe(z.string().min(10, "too_short")),
  locale: z.enum(locales),
  /** A field people never see. Filled in means a robot. */
  website: z.string().max(200).optional(),
});

export const LEGAL_TYPES = [
  "TERMS",
  "PRIVACY",
  "COOKIES",
  "RETURNS",
  "SHIPPING",
  "WARRANTY",
] as const;
export type LegalType = (typeof LEGAL_TYPES)[number];
export const legalDraftSchema = z.object({
  type: z.enum(LEGAL_TYPES),
  bodyEn: requiredText(60_000),
  bodyAr: requiredText(60_000),
  summaryEn: z.string().trim().max(1000, "too_long"),
  summaryAr: z.string().trim().max(1000, "too_long"),
  material: z.boolean(),
});
export const legalPublishSchema = z.object({ type: z.enum(LEGAL_TYPES), effectiveAt: when });
/** The label stored on orders and accounts: "terms-v3". */
export const legalLabel = (type: LegalType, version: number): string =>
  `${type.toLowerCase()}-v${version}`;
/** Days between publishing a material change and the day it applies, so people hear about it first. */
export const MATERIAL_NOTICE_DAYS = 14;
