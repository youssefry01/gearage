import { z } from "zod";
import { adminRoutes } from "@/config/admin-routes";
import { getEnv } from "@/lib/env";
import { storeMailbox } from "@/server/services/contact.service";
import { enqueueEmail } from "@/server/services/email.service";
import type { StaffActor } from "@/domain/staff";
import { getDb } from "@/server/db";
import { namesOf } from "@/server/repositories/admin-order.repository";
import * as repo from "@/server/repositories/admin-stock.repository";
import {
  ADMIN_PAGE_SIZE,
  pageOf,
  pagesOf,
  pickOf,
  textOf,
  type RawQuery,
} from "@/server/services/admin-order.service";
import { recordAudit } from "@/server/services/audit.service";
import { getAvailability } from "@/server/services/catalog.service";
import { adjustStock } from "@/server/services/inventory.service";

const UUID = z.uuid();
export const MANUAL_REASONS = ["RECEIVED", "COUNT", "DAMAGED", "CORRECTION", "OTHER"] as const;

export async function listStock(query: RawQuery) {
  const page = pageOf(query);
  const view = pickOf(query, "view", ["low", "out"] as const);
  const q = textOf(query, "q") || undefined;
  const { rows, total } = await repo.listStock(
    { q, view },
    { skip: (page - 1) * ADMIN_PAGE_SIZE, take: ADMIN_PAGE_SIZE },
  );
  return { rows, total, page, pages: pagesOf(total), view, q };
}

export async function getStockItem(id: string) {
  if (!UUID.safeParse(id).success) return null;
  const item = await repo.findStockItem(id);
  if (!item) return null;
  const [names, availability] = await Promise.all([
    namesOf([...new Set(item.adjustments.flatMap((a) => (a.actorId ? [a.actorId] : [])))]),
    getAvailability([id]),
  ]);
  const onHand = item.inventory?.onHand ?? 0;
  const available = availability.get(id) ?? onHand;
  return { ...item, names, onHand, available, reserved: onHand - available };
}

export const adjustmentSchema = z.object({
  productId: z.uuid(),
  delta: z
    .number({ error: "number" })
    .int("number")
    .min(-100_000, "number")
    .max(100_000, "number")
    .refine((n) => n !== 0, "number"),
  reason: z.enum(MANUAL_REASONS),
  note: z.string().trim().max(300).optional(),
});

/** A manual stock change. `adjustStock` keeps its own history row; the audit log names the person and the product. */
export async function adjustByStaff(
  input: z.output<typeof adjustmentSchema>,
  actor: StaffActor,
  now = new Date(),
) {
  return getDb().$transaction(async (tx) => {
    const done = await adjustStock(
      { ...input, note: input.note || undefined, actorId: actor.id },
      { tx, now },
    );
    const item = await tx.product.findUniqueOrThrow({
      where: { id: input.productId },
      select: { titleEn: true },
    });
    await recordAudit(
      tx,
      actor,
      {
        action: "stock.adjusted",
        entityType: "product",
        entityId: input.productId,
        label: item.titleEn,
        details: { delta: input.delta, reason: input.reason, onHand: done.onHand },
      },
      now,
    );
    return done;
  });
}

const DIGEST_KEY = "low-stock-digest";
/** Emails the store when products newly reach their warning level. What was already reported is remembered in a setting. */
export async function sendLowStockDigest(now = new Date()): Promise<number> {
  const to = await storeMailbox();
  if (!to) return 0;
  const asked = await Promise.all(
    (["PHYSICAL", "GIFT_CARD"] as const).flatMap((type) =>
      (["out", "low"] as const).map((view) =>
        repo.listStock({ view, type }, { skip: 0, take: 500 }),
      ),
    ),
  );
  const all = asked.flatMap((a) => a.rows).filter((p) => p.status === "ACTIVE");
  return getDb().$transaction(async (tx) => {
    const seen = new Set(
      (
        (await tx.storeSetting.findUnique({ where: { key: DIGEST_KEY } }))?.value as {
          ids?: string[];
        } | null
      )?.ids ?? [],
    );
    const fresh = all.filter((p) => !seen.has(p.id));
    const value = { ids: all.map((p) => p.id) };
    await tx.storeSetting.upsert({
      where: { key: DIGEST_KEY },
      create: { key: DIGEST_KEY, value },
      update: { value },
    });
    if (fresh.length === 0) return 0;
    await enqueueEmail(
      {
        template: "low-stock",
        to,
        locale: "en",
        payload: {
          items: fresh
            .slice(0, 50)
            .map((p) => ({ title: p.titleEn, available: Math.max(0, p.available) })),
          adminUrl: `${getEnv().APP_URL.replace(/\/+$/, "")}/en${adminRoutes.inventory}?view=low`,
        },
      },
      { db: tx, now },
    );
    return fresh.length;
  });
}
