import type { Prisma } from "@/generated/prisma/client";
import type { UserRole } from "@/domain/staff";
import { getDb } from "@/server/db";

type Db = Prisma.TransactionClient | ReturnType<typeof getDb>;
type Tx = Prisma.TransactionClient;

/** The role of the account and when this session passed the second step. Read on every staff request, never cached. */
export async function findAccess(userId: string, sessionId: string, db: Db = getDb()) {
  const row = await db.session.findFirst({
    where: { id: sessionId, userId },
    select: {
      staffVerifiedAt: true,
      user: { select: { role: true, staffTotp: { select: { confirmedAt: true } } } },
    },
  });
  return row
    ? {
        role: row.user.role as UserRole,
        verifiedAt: row.staffVerifiedAt,
        enrolled: !!row.user.staffTotp?.confirmedAt,
      }
    : null;
}

export const markSessionVerified = (sessionId: string, now: Date, db: Db = getDb()) =>
  db.session.update({ where: { id: sessionId }, data: { staffVerifiedAt: now } });

export const findTotp = (userId: string, db: Db = getDb()) =>
  db.staffTotp.findUnique({ where: { userId } });

/** Locks the row so two requests cannot both use one code. */
export async function lockTotp(userId: string, tx: Tx) {
  await tx.$executeRaw`SELECT 1 FROM "staff_totp" WHERE "userId" = ${userId}::uuid FOR UPDATE`;
  return findTotp(userId, tx);
}

export const saveTotpSecret = (userId: string, secret: string, now: Date, db: Db = getDb()) =>
  db.staffTotp.upsert({
    where: { userId },
    create: { userId, secret, createdAt: now },
    update: { secret, confirmedAt: null, lastUsedStep: null, createdAt: now },
  });

export const updateTotp = (
  userId: string,
  data: { confirmedAt?: Date; lastUsedStep?: number },
  tx: Tx,
) => tx.staffTotp.update({ where: { userId }, data });

/** Puts a confirmed new secret in place of the old one. Other browsers of this person need a code again. */
export async function replaceTotp(
  userId: string,
  data: { secret: string; step: number; sessionId: string; now: Date },
  tx: Tx,
) {
  await tx.staffTotp.update({
    where: { userId },
    data: { secret: data.secret, confirmedAt: data.now, lastUsedStep: data.step },
  });
  await tx.session.updateMany({
    where: { userId, id: { not: data.sessionId } },
    data: { staffVerifiedAt: null },
  });
}

export const countRecoveryCodes = (userId: string, db: Db = getDb()) =>
  db.staffRecoveryCode.count({ where: { userId, usedAt: null } });

export async function replaceRecoveryCodes(userId: string, hashes: readonly string[], tx: Tx) {
  await tx.staffRecoveryCode.deleteMany({ where: { userId } });
  await tx.staffRecoveryCode.createMany({ data: hashes.map((codeHash) => ({ userId, codeHash })) });
}

/** Uses a recovery code up. True only for the one request that used it. */
export async function useRecoveryCode(
  userId: string,
  codeHash: string,
  now: Date,
  db: Db = getDb(),
) {
  const { count } = await db.staffRecoveryCode.updateMany({
    where: { userId, codeHash, usedAt: null },
    data: { usedAt: now },
  });
  return count === 1;
}

export const listStaff = (db: Db = getDb()) =>
  db.user.findMany({
    where: { role: { not: "CUSTOMER" } },
    orderBy: [{ isOwner: "desc" }, { role: "desc" }, { createdAt: "asc" }],
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isOwner: true,
      staffTotp: { select: { confirmedAt: true } },
      sessions: { orderBy: { updatedAt: "desc" }, take: 1, select: { staffVerifiedAt: true } },
    },
  });

export const findByEmail = (email: string, db: Db = getDb()) =>
  db.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isOwner: true,
      emailVerified: true,
    },
  });

export const findById = (id: string, db: Db = getDb()) =>
  db.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isOwner: true,
      emailVerified: true,
    },
  });

/** Serializes role changes, so two admins cannot demote each other at the same moment and leave none. */
export async function lockAdmins(tx: Tx): Promise<number> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "user" WHERE "role" = 'ADMIN' ORDER BY "id" FOR UPDATE`;
  return rows.length;
}

/** Changes the role and ends every session: the person signs in again with exactly the new access. */
export async function setRole(userId: string, role: UserRole, now: Date, tx: Tx) {
  await tx.user.update({ where: { id: userId }, data: { role, updatedAt: now } });
  await tx.session.deleteMany({ where: { userId } });
  if (role === "CUSTOMER") await tx.staffTotp.deleteMany({ where: { userId } });
}

export async function resetTotp(userId: string, tx: Tx) {
  await tx.staffTotp.deleteMany({ where: { userId } });
  await tx.staffRecoveryCode.deleteMany({ where: { userId } });
  await tx.session.deleteMany({ where: { userId } });
}

export const findOwner = (db: Db = getDb()) =>
  db.user.findFirst({ where: { isOwner: true }, select: { id: true, email: true } });

/** Moves the ownership. The old owner first, because the database allows only one. */
export async function moveOwnership(toUserId: string, now: Date, tx: Tx) {
  await tx.user.updateMany({
    where: { isOwner: true },
    data: { isOwner: false, updatedAt: now },
  });
  await tx.user.update({ where: { id: toUserId }, data: { isOwner: true, updatedAt: now } });
}

/** Makes this administrator the owner when there is none yet. */
export const claimOwnership = (userId: string, tx: Tx) =>
  tx.$executeRaw`UPDATE "user" SET "isOwner" = true WHERE "id" = ${userId}::uuid AND "role" = 'ADMIN'
    AND NOT EXISTS (SELECT 1 FROM "user" WHERE "isOwner")`;
