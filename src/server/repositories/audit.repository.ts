import { Prisma } from "@/generated/prisma/client";
import { getDb } from "@/server/db";

type Db = Prisma.TransactionClient | ReturnType<typeof getDb>;

export type AuditEntry = {
  actorId: string | null;
  actorLabel: string;
  action: string;
  entityType: string;
  entityId: string;
  label: string;
  details?: Record<string, unknown>;
  createdAt: Date;
};

export const insertAudit = ({ details, label, ...entry }: AuditEntry, db: Db = getDb()) =>
  db.auditLog.create({
    data: {
      ...entry,
      label: label.slice(0, 300),
      details: details ? (details as Prisma.InputJsonValue) : Prisma.DbNull,
    },
  });

export async function listAudit(
  filter: { entityType?: string; entityId?: string; actorId?: string },
  page: { skip: number; take: number },
  db: Db = getDb(),
) {
  const where = filter;
  const [rows, total] = await Promise.all([
    db.auditLog.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], ...page }),
    db.auditLog.count({ where }),
  ]);
  return { rows, total };
}
