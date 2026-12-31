import type { z } from "zod";
import { defaultFaq } from "@/config/faq-defaults";
import type { StaffActor } from "@/domain/staff";
import {
  faqForProduct,
  hoursSchema,
  type branchSchema,
  type faqSchema,
} from "@/domain/store-content";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { shared } from "@/server/cache/shared";
import { getDb } from "@/server/db";
import { recordAudit } from "@/server/services/audit.service";

/** Branches and answers: what the store shows, and what staff edit (ADR 0047). */
const hasDb = () => !!process.env.DATABASE_URL;

export async function listPublicBranches() {
  if (!hasDb()) return [];
  const rows = await getDb().branch.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { slug: "asc" }],
  });
  return rows.map((b) => ({ ...b, hours: hoursSchema.parse(b.hours) }));
}
export const listBranches = async () =>
  (await getDb().branch.findMany({ orderBy: [{ sortOrder: "asc" }, { slug: "asc" }] })).map(
    (b) => ({ ...b, hours: hoursSchema.parse(b.hours) }),
  );

/** The answers staff wrote; until there are any, the ones that come with the store. */
export async function listPublicFaq() {
  if (hasDb()) {
    const rows = await getDb().faqEntry.findMany({
      orderBy: [{ topic: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
    });
    if (rows.length > 0) return rows.filter((r) => r.isActive);
  }
  return defaultFaq.map((f, i) => ({ ...f, id: f.seedKey, sortOrder: i, isActive: true }));
}
type PublicFaq = Awaited<ReturnType<typeof listPublicFaq>>[number];
/** For product pages, from the shared cache (ADR 0058): any change by staff drops it. */
export const listProductFaq = shared("product-faq", async (isGiftCard: number) =>
  faqForProduct<PublicFaq>(await listPublicFaq(), isGiftCard === 1).map((f) => ({
    id: f.id,
    questionEn: f.questionEn,
    questionAr: f.questionAr,
    answerEn: f.answerEn,
    answerAr: f.answerAr,
  })),
);
export type ProductFaq = Awaited<ReturnType<typeof listProductFaq>>;
export const listFaq = () =>
  getDb().faqEntry.findMany({
    orderBy: [{ topic: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
  });

/** Copies the built-in answers into the database so they can be edited. Safe to press twice. */
export async function adoptDefaultFaq(actor: StaffActor, now = new Date()) {
  await getDb().$transaction(async (tx) => {
    const { count } = await tx.faqEntry.createMany({
      data: defaultFaq.map((f, sortOrder) => ({ ...f, sortOrder, createdAt: now, updatedAt: now })),
      skipDuplicates: true,
    });
    if (count > 0)
      await recordAudit(
        tx,
        actor,
        { action: "faq.adopted", entityType: "faq", entityId: "defaults", label: String(count) },
        now,
      );
  });
}
export async function saveFaq(
  { id, ...data }: z.output<typeof faqSchema>,
  actor: StaffActor,
  now = new Date(),
) {
  await getDb().$transaction(async (tx) => {
    const saved = id
      ? await tx.faqEntry.update({ where: { id }, data: { ...data, updatedAt: now } })
      : await tx.faqEntry.create({ data: { ...data, createdAt: now, updatedAt: now } });
    await recordAudit(
      tx,
      actor,
      {
        action: id ? "faq.updated" : "faq.created",
        entityType: "faq",
        entityId: saved.id,
        label: saved.questionEn,
      },
      now,
    );
  });
}
export async function saveBranch(
  { id, ...data }: z.output<typeof branchSchema>,
  actor: StaffActor,
  now = new Date(),
) {
  await getDb().$transaction(async (tx) => {
    if (
      (await tx.branch.count({ where: { slug: data.slug, ...(id ? { id: { not: id } } : {}) } })) >
      0
    )
      throw new AppError("CONFLICT", "In use", { details: { field: "slug", issue: "taken" } });
    const hours = data.hours as object[];
    const saved = id
      ? await tx.branch.update({ where: { id }, data: { ...data, hours, updatedAt: now } })
      : await tx.branch.create({ data: { ...data, hours, createdAt: now, updatedAt: now } });
    await recordAudit(
      tx,
      actor,
      {
        action: id ? "branch.updated" : "branch.created",
        entityType: "branch",
        entityId: saved.id,
        label: saved.nameEn,
      },
      now,
    );
  });
}
export async function deleteContent(
  kind: "faq" | "branch",
  id: string,
  actor: StaffActor,
  now = new Date(),
) {
  await getDb().$transaction(async (tx) => {
    const label =
      kind === "faq"
        ? (await tx.faqEntry.delete({ where: { id } })).questionEn
        : (await tx.branch.delete({ where: { id } })).nameEn;
    await recordAudit(
      tx,
      actor,
      { action: `${kind}.deleted`, entityType: kind, entityId: id, label },
      now,
    );
  });
  logger.info("content_deleted", { kind });
}
