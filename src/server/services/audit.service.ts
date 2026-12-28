import type { StaffActor } from "@/domain/staff";
import type { Prisma } from "@/generated/prisma/client";
import * as repo from "@/server/repositories/audit.repository";

/**
 * Records what a staff member did, in the SAME transaction as the change, so there is never one without the other.
 * `details` is for facts worth reading later (old and new status, amounts); never a password, token or full address.
 */
export function recordAudit(
  tx: Prisma.TransactionClient,
  actor: StaffActor,
  entry: {
    action: string;
    entityType: string;
    entityId: string;
    label: string;
    details?: Record<string, unknown>;
  },
  now: Date,
) {
  return repo.insertAudit(
    { ...entry, actorId: actor.id, actorLabel: actor.label, createdAt: now },
    tx,
  );
}

export const AUDIT_PAGE_SIZE = 50;
export async function listAudit(
  filter: { entityType?: string; entityId?: string } = {},
  page = 1,
  size = AUDIT_PAGE_SIZE,
) {
  const { rows, total } = await repo.listAudit(filter, { skip: (page - 1) * size, take: size });
  return { rows, total, pages: Math.max(1, Math.ceil(total / size)) };
}
