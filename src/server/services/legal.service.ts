import { createHash } from "node:crypto";
import type { z } from "zod";
import { brandVars } from "@/config/brand";
import { legalTemplates } from "@/config/legal-templates";
import { CONSENT_VERSIONS } from "@/domain/auth";
import type { StaffActor } from "@/domain/staff";
import {
  legalLabel,
  MATERIAL_NOTICE_DAYS,
  type legalDraftSchema,
  type LegalType,
} from "@/domain/store-content";
import type { Prisma } from "@/generated/prisma/client";
import type { Locale } from "@/i18n/locales";
import { AppError } from "@/lib/errors";
import { formatDate } from "@/lib/format-datetime";
import { getEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import { ttlCache } from "@/server/cache/ttl";
import { getDb } from "@/server/db";
import { recordAudit } from "@/server/services/audit.service";
import { enqueueEmail } from "@/server/services/email.service";

/**
 * Versioned legal texts (ADR 0047). The version in force is the newest PUBLISHED one whose date has come. Until a store
 * publishes its own, the built-in drafts are shown and labelled as drafts.
 */
type Db = Prisma.TransactionClient | ReturnType<typeof getDb>;
/** Documents a person accepts. The others inform. */
export const ACCEPTED_TYPES = ["TERMS", "PRIVACY"] as const;
export const LEGAL_PATHS: Record<LegalType, string> = {
  TERMS: "/terms",
  PRIVACY: "/privacy",
  COOKIES: "/cookies",
  RETURNS: "/returns-refunds",
  SHIPPING: "/shipping-delivery",
  WARRANTY: "/warranty",
};

/** Puts the store's name and details in place of `{brand}` and the like. */
export const fillLegal = (text: string, locale: Locale) => {
  const vars = brandVars(locale) as Record<string, string>;
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => vars[key] ?? whole);
};
const hashOf = (v: { bodyEn: string; bodyAr: string }) =>
  createHash("sha256").update(`${v.bodyEn}\u0000${v.bodyAr}`).digest("hex");

const inForce = (type: LegalType, now: Date, db: Db) =>
  db.legalVersion.findFirst({
    where: { type, status: "PUBLISHED", effectiveAt: { lte: now } },
    orderBy: { version: "desc" },
  });

export async function getPublicLegal(type: LegalType, locale: Locale, now = new Date()) {
  const row = process.env.DATABASE_URL ? await inForce(type, now, getDb()) : null;
  const next = process.env.DATABASE_URL
    ? await getDb().legalVersion.findFirst({
        where: { type, status: "PUBLISHED", effectiveAt: { gt: now } },
        orderBy: { version: "asc" },
      })
    : null;
  const pick = (v: { bodyEn: string; bodyAr: string }) =>
    fillLegal(locale === "ar" ? v.bodyAr : v.bodyEn, locale);
  const summary = (v: { summaryEn: string; summaryAr: string }) =>
    locale === "ar" ? v.summaryAr : v.summaryEn;
  return {
    body: pick(row ?? legalTemplates[type]),
    draft: !row,
    version: row?.version ?? null,
    effectiveAt: row?.effectiveAt ?? null,
    summary: row ? summary(row) : "",
    next: next
      ? { effectiveAt: next.effectiveAt!, summary: summary(next), body: pick(next) }
      : null,
  };
}

/** The label an order or account records for the text that applies now. */
export async function currentLegalLabel(
  type: "TERMS" | "PRIVACY",
  db: Db = getDb(),
  now = new Date(),
): Promise<string> {
  const row = await inForce(type, now, db);
  return row
    ? legalLabel(type, row.version!)
    : CONSENT_VERSIONS[type === "TERMS" ? "terms" : "privacy"];
}

/** Writes the proof that a person accepted the texts in force. Accepting the same version twice changes nothing. */
export async function recordAcceptance(
  userId: string,
  source: "REGISTER" | "CHECKOUT" | "PROMPT",
  db: Db = getDb(),
  now = new Date(),
) {
  for (const type of ACCEPTED_TYPES) {
    const v = await inForce(type, now, db);
    if (v)
      await db.legalAcceptance.createMany({
        data: [{ userId, versionId: v.id, contentHash: v.contentHash!, source, acceptedAt: now }],
        skipDuplicates: true,
      });
  }
}

/** The version in force of each accepted document. Changes rarely, asked often: remembered for a minute. */
const accepted = ttlCache(async () => {
  const rows = await getDb().legalVersion.findMany({
    where: {
      type: { in: [...ACCEPTED_TYPES] },
      status: "PUBLISHED",
      effectiveAt: { lte: new Date() },
    },
    orderBy: { version: "desc" },
    select: { type: true, version: true, effectiveAt: true },
  });
  return ACCEPTED_TYPES.flatMap((t) => rows.find((r) => r.type === t) ?? []);
}, 60_000);
export const clearLegalCache = () => accepted.clear();

/**
 * Documents this person still has to accept. EVERY new version of the terms or the privacy policy needs a new agreement,
 * whatever changed. Someone who joined after it took effect accepted it then.
 */
export async function pendingAcceptance(userId: string): Promise<LegalType[]> {
  const needed = await accepted.get();
  if (needed.length === 0) return [];
  const [user, rows] = await Promise.all([
    getDb().user.findUnique({ where: { id: userId }, select: { createdAt: true } }),
    getDb().legalAcceptance.findMany({
      where: { userId, version: { type: { in: needed.map((n) => n.type) } } },
      select: { version: { select: { type: true, version: true } } },
    }),
  ]);
  return needed
    .filter(
      (n) =>
        user &&
        user.createdAt < n.effectiveAt! &&
        !rows.some((r) => r.version.type === n.type && r.version.version! >= n.version!),
    )
    .map((n) => n.type);
}
/**
 * For anything that changes an account. Browsing is never blocked, checkout has its own tick box (which records the same
 * agreement), and orders, returns, the data export and deletion stay open to someone who does not agree.
 */
export async function assertTermsAccepted(userId: string): Promise<void> {
  if ((await pendingAcceptance(userId)).length > 0)
    throw new AppError("CONFLICT", "New terms", { details: { issue: "terms_update" } });
}

// --- Admin -----------------------------------------------------------------------------------------------------------

export async function listLegalAdmin() {
  const rows = await getDb().legalVersion.findMany({
    orderBy: [{ type: "asc" }, { version: "desc" }],
    select: {
      id: true,
      type: true,
      status: true,
      version: true,
      effectiveAt: true,
      material: true,
      updatedAt: true,
    },
  });
  return rows;
}
export async function getLegalAdmin(type: LegalType, now = new Date()) {
  const rows = await getDb().legalVersion.findMany({
    where: { type },
    orderBy: { version: "desc" },
    include: { _count: { select: { acceptances: true } } },
  });
  const draft = rows.find((r) => r.status === "DRAFT") ?? null;
  const published = rows.filter((r) => r.status === "PUBLISHED");
  const live = published.find((r) => r.effectiveAt! <= now) ?? null;
  return {
    draft,
    published,
    live,
    start: draft ??
      published[0] ?? { ...legalTemplates[type], summaryEn: "", summaryAr: "", material: false },
  };
}

export async function saveLegalDraft(
  { type, ...data }: z.output<typeof legalDraftSchema>,
  actor: StaffActor,
  now = new Date(),
) {
  await getDb().$transaction(async (tx) => {
    const draft = await tx.legalVersion.findFirst({ where: { type, status: "DRAFT" } });
    const saved = draft
      ? await tx.legalVersion.update({ where: { id: draft.id }, data: { ...data, updatedAt: now } })
      : await tx.legalVersion.create({ data: { type, ...data, createdAt: now, updatedAt: now } });
    await recordAudit(
      tx,
      actor,
      { action: "legal.draft_saved", entityType: "legal", entityId: saved.id, label: type },
      now,
    );
  });
}

/** Publishes the draft for a date. A material change after the first version needs a summary and two weeks' notice. */
export async function publishLegal(
  type: LegalType,
  effectiveAt: Date,
  actor: StaffActor,
  now = new Date(),
) {
  await getDb().$transaction(async (tx) => {
    await tx.$executeRaw`SELECT 1 FROM "legal_version" WHERE "type" = ${type}::"LegalDocumentType" FOR UPDATE`;
    const draft = await tx.legalVersion.findFirst({ where: { type, status: "DRAFT" } });
    if (!draft) throw new AppError("CONFLICT", "No draft", { details: { issue: "no_draft" } });
    const last = await tx.legalVersion.findFirst({
      where: { type, status: "PUBLISHED" },
      orderBy: { version: "desc" },
    });
    const when = effectiveAt < now ? now : effectiveAt;
    if (last && (!draft.summaryEn || !draft.summaryAr))
      throw new AppError("CONFLICT", "Summary needed", {
        details: { field: "summaryEn", issue: "summary_required" },
      });
    if (last && last.effectiveAt! >= when)
      throw new AppError("CONFLICT", "Too early", {
        details: { field: "effectiveAt", issue: "date_order" },
      });
    if (
      last &&
      draft.material &&
      when.getTime() < now.getTime() + MATERIAL_NOTICE_DAYS * 86_400_000
    )
      throw new AppError("CONFLICT", "Notice period", {
        details: { field: "effectiveAt", issue: "notice_period" },
      });
    const version = (last?.version ?? 0) + 1;
    await tx.legalVersion.update({
      where: { id: draft.id },
      data: {
        status: "PUBLISHED",
        version,
        effectiveAt: when,
        publishedAt: now,
        publishedBy: actor.label,
        contentHash: hashOf(draft),
        updatedAt: now,
      },
    });
    await recordAudit(
      tx,
      actor,
      {
        action: "legal.published",
        entityType: "legal",
        entityId: draft.id,
        label: `${type} v${version}`,
        details: { effectiveAt: when.toISOString(), material: draft.material },
      },
      now,
    );
  });
  clearLegalCache();
}

const NOTICE_BATCH = 200;
/**
 * Daily: tells account holders about a material change before it applies, a few hundred a day so that the free email plan's
 * limit is respected. The position is kept in a setting; a repeated run continues where the last one stopped.
 */
export async function sendLegalNotices(now = new Date()): Promise<number> {
  const db = getDb();
  const v = await db.legalVersion.findFirst({
    where: {
      status: "PUBLISHED",
      material: true,
      noticeAt: null,
      effectiveAt: { gt: now },
      version: { gt: 1 },
    },
    orderBy: { publishedAt: "asc" },
  });
  if (!v) return 0;
  const key = `legal-notice:${v.id}`;
  return db.$transaction(
    async (tx) => {
      const cursor = (
        (await tx.storeSetting.findUnique({ where: { key } }))?.value as { after?: string } | null
      )?.after;
      const users = await tx.user.findMany({
        where: {
          emailVerified: true,
          createdAt: { lt: v.publishedAt! },
          ...(cursor ? { id: { gt: cursor } } : {}),
        },
        orderBy: { id: "asc" },
        take: NOTICE_BATCH,
        select: { id: true, email: true, locale: true },
      });
      for (const u of users) {
        const locale: Locale = u.locale === "ar" ? "ar" : "en";
        await enqueueEmail(
          {
            template: "legal-notice",
            to: u.email,
            locale,
            payload: {
              document: v.type,
              effectiveOn: formatDate(v.effectiveAt!, locale),
              summary: locale === "ar" ? v.summaryAr : v.summaryEn,
              url: `${getEnv().APP_URL.replace(/\/+$/, "")}/${locale}${LEGAL_PATHS[v.type]}`,
            },
          },
          { db: tx, now },
        );
      }
      if (users.length < NOTICE_BATCH) {
        await tx.legalVersion.update({ where: { id: v.id }, data: { noticeAt: now } });
        await tx.storeSetting.deleteMany({ where: { key } });
      } else {
        const value = { after: users[users.length - 1]!.id };
        await tx.storeSetting.upsert({ where: { key }, create: { key, value }, update: { value } });
      }
      logger.info("legal_notices_queued", { document: v.type, count: users.length });
      return users.length;
    },
    { timeout: 60_000 },
  );
}
