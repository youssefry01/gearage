import { createHmac, randomBytes } from "node:crypto";
import { cache } from "react";
import { brand } from "@/config/brand";
import { policies } from "@/domain/rate-limit";
import {
  actorLabel,
  can,
  isStaffRole,
  isStaffVerified,
  type Capability,
  type StaffActor,
  type StaffRole,
  type UserRole,
  COMMAND_LINE,
  needsOwner,
} from "@/domain/staff";
import {
  base32Encode,
  matchingStep,
  normalizeRecoveryCode,
  otpauthUri,
  RECOVERY_CODE_COUNT,
} from "@/domain/totp";
import type { Prisma } from "@/generated/prisma/client";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import type { AppSession } from "@/server/auth/session";
import { getDb } from "@/server/db";
import * as repo from "@/server/repositories/staff.repository";
import { hmacHex } from "@/server/security/keys";
import { open, seal } from "@/server/security/secret-box";
import { recordAudit } from "@/server/services/audit.service";
import { enforceLimit } from "@/server/services/enforce-limit";

type Deps = { now?: () => Date };
const clock = (deps: Deps): Date => (deps.now ?? (() => new Date()))();
const PURPOSE = "staff-totp";
const PURPOSE_NEXT = "staff-totp-next";
const hmacSha1 = (key: Uint8Array, message: Uint8Array) =>
  new Uint8Array(createHmac("sha1", key).update(message).digest());
const recoveryHash = (userId: string, code: string) =>
  hmacHex("staff-recovery", normalizeRecoveryCode(code), userId);

export type StaffAccess =
  | { state: "none" }
  | { state: "enroll" | "verify"; role: StaffRole }
  | { state: "ready"; role: StaffRole; actor: StaffActor };

/**
 * What this session may do in the admin area. Read from the database on every request (memoized within one), so taking a
 * role away works at once. `ready` means: a staff role, an authenticator set up, and a code entered in this session.
 */
export const getStaffAccess = cache(
  async (session: AppSession, now: Date = new Date()): Promise<StaffAccess> => {
    const row = await repo.findAccess(session.user.id, session.sessionId);
    if (!row || !isStaffRole(row.role) || !session.user.emailVerified) return { state: "none" };
    if (!row.enrolled) return { state: "enroll", role: row.role };
    if (!isStaffVerified(row.verifiedAt, now)) return { state: "verify", role: row.role };
    return {
      state: "ready",
      role: row.role,
      actor: { id: session.user.id, label: actorLabel(session.user) },
    };
  },
);

/** For Server Actions and route handlers: the acting staff member, or an error that says nothing to outsiders. */
export async function requireCapability(session: AppSession | null, capability: Capability) {
  if (!session) throw new AppError("UNAUTHENTICATED", "Please sign in.");
  const access = await getStaffAccess(session);
  if (access.state === "none") throw new AppError("NOT_FOUND", "Not found");
  if (access.state !== "ready")
    throw new AppError("FORBIDDEN", "Enter your code again", { details: { issue: "step_up" } });
  if (!can(access.role, capability))
    throw new AppError("FORBIDDEN", "Not allowed", { details: { issue: "not_allowed" } });
  return access;
}

async function requireStaffSession(session: AppSession): Promise<StaffRole> {
  const row = await repo.findAccess(session.user.id, session.sessionId);
  if (!row || !isStaffRole(row.role)) throw new AppError("NOT_FOUND", "Not found");
  return row.role;
}

/** Starts (or restarts) setting up the authenticator. Refused once one is confirmed: an admin has to reset it. */
export async function startEnrollment(session: AppSession, deps: Deps = {}) {
  await requireStaffSession(session);
  const userId = session.user.id;
  const existing = await repo.findTotp(userId);
  if (existing?.confirmedAt)
    throw new AppError("CONFLICT", "Already set up", { details: { issue: "already_enrolled" } });
  // The same secret is shown again while it is unconfirmed, so reloading the page does not break a scanned code.
  const secret = existing
    ? open(PURPOSE, existing.secret, userId)
    : new Uint8Array(randomBytes(20));
  if (!existing) await repo.saveTotpSecret(userId, seal(PURPOSE, secret, userId), clock(deps));
  const text = base32Encode(secret);
  return {
    secret: text,
    uri: otpauthUri({ secret: text, account: session.user.email, issuer: brand.name.en }),
  };
}

const wrongCode = () =>
  new AppError("BAD_REQUEST", "Wrong code", { details: { field: "code", issue: "wrong_code" } });

/** Gives this person new recovery codes; the ones before stop working. They are returned once and stored only as hashes. */
async function issueRecoveryCodes(userId: string, tx: Prisma.TransactionClient) {
  const codes = Array.from({ length: RECOVERY_CODE_COUNT }, () => {
    const raw = base32Encode(new Uint8Array(randomBytes(10)));
    return raw.match(/.{4}/g)!.join("-");
  });
  await repo.replaceRecoveryCodes(
    userId,
    codes.map((c) => recoveryHash(userId, c)),
    tx,
  );
  return codes;
}

/** Confirms the authenticator with its first code. Returns the recovery codes, which are shown once and never again. */
export async function confirmEnrollment(session: AppSession, code: string, deps: Deps = {}) {
  await requireStaffSession(session);
  await enforceLimit(policies.staffCodeUser, session.user.id);
  const userId = session.user.id;
  const now = clock(deps);
  const codes = await getDb().$transaction(async (tx) => {
    const row = await repo.lockTotp(userId, tx);
    if (!row || row.confirmedAt)
      throw new AppError("CONFLICT", "Start again", { details: { issue: "already_enrolled" } });
    const step = matchingStep({
      secret: open(PURPOSE, row.secret, userId),
      code,
      now,
      lastUsedStep: row.lastUsedStep,
      hmac: hmacSha1,
    });
    if (step === null) throw wrongCode();
    await repo.updateTotp(userId, { confirmedAt: now, lastUsedStep: step }, tx);
    const issued = await issueRecoveryCodes(userId, tx);
    await repo.markSessionVerified(session.sessionId, now, tx);
    // The first administrator of a new store is its owner.
    if ((await repo.lockAdmins(tx)) === 1) await repo.claimOwnership(userId, tx);
    await recordAudit(
      tx,
      { id: userId, label: actorLabel(session.user) },
      {
        action: "staff.authenticator_added",
        entityType: "staff",
        entityId: userId,
        label: session.user.email,
      },
      now,
    );
    return issued;
  });
  return { recoveryCodes: codes };
}

const ownAudit = (
  tx: Prisma.TransactionClient,
  session: AppSession,
  action: string,
  now: Date,
): Promise<unknown> =>
  recordAudit(
    tx,
    { id: session.user.id, label: actorLabel(session.user) },
    {
      action,
      entityType: "staff",
      entityId: session.user.id,
      label: session.user.email,
    },
    now,
  );

/** Uses up a code from the authenticator or a recovery code, or throws. True when it was a recovery code. */
async function useCode(
  session: AppSession,
  input: string,
  now: Date,
  tx: Prisma.TransactionClient,
): Promise<boolean> {
  const userId = session.user.id;
  const digits = input.replace(/\s/g, "");
  const row = await repo.lockTotp(userId, tx);
  if (!row?.confirmedAt)
    throw new AppError("CONFLICT", "Not set up", { details: { issue: "not_enrolled" } });
  const isRecovery = !/^\d{6}$/.test(digits);
  if (isRecovery) {
    if (!(await repo.useRecoveryCode(userId, recoveryHash(userId, input), now, tx)))
      throw wrongCode();
    await ownAudit(tx, session, "staff.recovery_code_used", now);
  } else {
    const step = matchingStep({
      secret: open(PURPOSE, row.secret, userId),
      code: digits,
      now,
      lastUsedStep: row.lastUsedStep,
      hmac: hmacSha1,
    });
    if (step === null) throw wrongCode();
    await repo.updateTotp(userId, { lastUsedStep: step }, tx);
  }
  await repo.markSessionVerified(session.sessionId, now, tx);
  return isRecovery;
}

/** The second step of a staff sign-in: a code from the authenticator, or one of the recovery codes. */
export async function verifyStaffCode(session: AppSession, input: string, deps: Deps = {}) {
  await requireStaffSession(session);
  await enforceLimit(policies.staffCodeUser, session.user.id);
  const now = clock(deps);
  const usedRecovery = await getDb().$transaction((tx) => useCode(session, input, now, tx));
  logger.info("staff_verified", { recovery: usedRecovery });
  return { usedRecovery };
}

// --- Another way in (ADR 0068) -----------------------------------------------------------------------------------

export const countRecoveryCodes = (session: AppSession): Promise<number> =>
  repo.countRecoveryCodes(session.user.id);

/** New recovery codes for someone who can prove it is them right now; an open browser is not enough. */
export async function renewRecoveryCodes(session: AppSession, code: string, deps: Deps = {}) {
  await requireStaffSession(session);
  await enforceLimit(policies.staffCodeUser, session.user.id);
  const now = clock(deps);
  const recoveryCodes = await getDb().$transaction(async (tx) => {
    await useCode(session, code, now, tx);
    await ownAudit(tx, session, "staff.recovery_codes_renewed", now);
    return issueRecoveryCodes(session.user.id, tx);
  });
  return { recoveryCodes };
}

/** A secret for a new phone. Nothing is stored: the sealed copy comes back with the form, so the old phone works until then. */
export function offerAuthenticator(session: AppSession) {
  const secret = new Uint8Array(randomBytes(20));
  const text = base32Encode(secret);
  return {
    secret: text,
    uri: otpauthUri({ secret: text, account: session.user.email, issuer: brand.name.en }),
    sealed: seal(PURPOSE_NEXT, secret, session.user.id),
  };
}

function openOffer(sealed: string, userId: string): Uint8Array {
  try {
    return open(PURPOSE_NEXT, sealed, userId);
  } catch {
    throw new AppError("CONFLICT", "Start again", { details: { issue: "conflict" } });
  }
}

/** Moves the code app to a new phone: a code the person has now, and the first one from the new phone. All of it or nothing. */
export async function replaceAuthenticator(
  session: AppSession,
  input: { code: string; newCode: string; sealed: string },
  deps: Deps = {},
) {
  await requireStaffSession(session);
  await enforceLimit(policies.staffCodeUser, session.user.id);
  const userId = session.user.id;
  const now = clock(deps);
  const secret = openOffer(input.sealed, userId);
  const recoveryCodes = await getDb().$transaction(async (tx) => {
    await useCode(session, input.code, now, tx);
    const step = matchingStep({
      secret,
      code: input.newCode,
      now,
      lastUsedStep: null,
      hmac: hmacSha1,
    });
    if (step === null)
      throw new AppError("BAD_REQUEST", "Wrong code", {
        details: { field: "newCode", issue: "wrong_new_code" },
      });
    await repo.replaceTotp(
      userId,
      { secret: seal(PURPOSE, secret, userId), step, sessionId: session.sessionId, now },
      tx,
    );
    await ownAudit(tx, session, "staff.authenticator_replaced", now);
    return issueRecoveryCodes(userId, tx);
  });
  return { recoveryCodes };
}

// --- People ------------------------------------------------------------------------------------------------------

export async function listStaff() {
  return (await repo.listStaff()).map((u) => ({
    id: u.id,
    email: u.email,
    name: `${u.firstName} ${u.lastName}`.trim(),
    role: u.role as StaffRole,
    isOwner: u.isOwner,
    enrolled: !!u.staffTotp?.confirmedAt,
    lastVerifiedAt: u.sessions[0]?.staffVerifiedAt ?? null,
  }));
}

const ownerOnly = () =>
  new AppError("FORBIDDEN", "The owner's access cannot be changed", {
    details: { issue: "owner_protected" },
  });

/** Read inside the transaction, so someone who just handed the store over no longer counts as its owner. */
async function requireOwner(actor: StaffActor, tx: Parameters<typeof repo.lockAdmins>[0]) {
  if (actor.id === COMMAND_LINE.id) return;
  if ((await repo.findOwner(tx))?.id !== actor.id)
    throw new AppError("FORBIDDEN", "Only the owner manages administrators", {
      details: { issue: "owner_only" },
    });
}

/**
 * Gives or takes a role. The account must already exist with a verified email; the person signs in again and sets up an
 * authenticator before anything opens. The last admin can never be removed, nobody changes their own role, and nobody changes the
 * owner's. Only the owner makes or changes administrators (ADR 0064).
 */
export async function setStaffRole(
  target: { email: string } | { id: string },
  role: UserRole,
  actor: StaffActor,
  deps: Deps = {},
) {
  const now = clock(deps);
  const user =
    "id" in target
      ? await repo.findById(target.id)
      : await repo.findByEmail(target.email.trim().toLowerCase());
  if (!user)
    throw new AppError("NOT_FOUND", "No such account", {
      details: { field: "email", issue: "no_account" },
    });
  if (!user.emailVerified)
    throw new AppError("CONFLICT", "Email not verified", {
      details: { field: "email", issue: "unverified_account" },
    });
  if (user.id === actor.id)
    throw new AppError("CONFLICT", "Not your own role", { details: { issue: "own_role" } });
  if (user.role === role) return { changed: false };
  await getDb().$transaction(async (tx) => {
    const admins = await repo.lockAdmins(tx);
    const current = await repo.findById(user.id, tx);
    if (current?.isOwner) throw ownerOnly();
    if (needsOwner((current ?? user).role as UserRole, role)) await requireOwner(actor, tx);
    if (user.role === "ADMIN" && admins <= 1)
      throw new AppError("CONFLICT", "The last admin", { details: { issue: "last_admin" } });
    await repo.setRole(user.id, role, now, tx);
    await recordAudit(
      tx,
      actor,
      {
        action: "staff.role_changed",
        entityType: "staff",
        entityId: user.id,
        label: user.email,
        details: { from: user.role, to: role },
      },
      now,
    );
  });
  return { changed: true };
}

/** For a lost phone with no recovery codes left: signs the person out and lets them set up a new authenticator. */
export async function resetAuthenticator(userId: string, actor: StaffActor, deps: Deps = {}) {
  const user = await repo.findById(userId);
  if (!user || !isStaffRole(user.role as UserRole))
    throw new AppError("NOT_FOUND", "No such staff member");
  if (user.id === actor.id)
    throw new AppError("CONFLICT", "Not your own", { details: { issue: "own_role" } });
  // From a terminal it is the way back in for an owner who lost both the phone and the recovery codes.
  if (user.isOwner && actor.id !== COMMAND_LINE.id) throw ownerOnly();
  await getDb().$transaction(async (tx) => {
    await repo.lockAdmins(tx);
    if (user.role === "ADMIN") await requireOwner(actor, tx);
    await repo.resetTotp(userId, tx);
    await recordAudit(
      tx,
      actor,
      {
        action: "staff.authenticator_reset",
        entityType: "staff",
        entityId: userId,
        label: user.email,
      },
      clock(deps),
    );
  });
}

/**
 * Hands the store over to another administrator (ADR 0064). Only the owner can, with a fresh code from their app, so an open
 * browser alone is not enough. The old owner stays an administrator.
 */
export async function handOverOwnership(
  session: AppSession,
  targetId: string,
  code: string,
  deps: Deps = {},
): Promise<void> {
  const owner = await repo.findOwner();
  if (owner?.id !== session.user.id) throw ownerOnly();
  await verifyStaffCode(session, code, deps);
  await makeOwner(targetId, { id: session.user.id, label: actorLabel(session.user) }, deps);
}

/**
 * Makes an administrator the owner, whoever was it before. Without the checks above: only for the command line, where whoever runs
 * it already holds the database.
 */
export async function makeOwner(
  targetId: string,
  actor: StaffActor,
  deps: Deps = {},
): Promise<void> {
  const now = clock(deps);
  await getDb().$transaction(async (tx) => {
    await repo.lockAdmins(tx);
    const target = await repo.findById(targetId, tx);
    const totp = target && (await repo.findTotp(target.id, tx));
    if (target?.role !== "ADMIN" || !totp?.confirmedAt)
      throw new AppError("CONFLICT", "Only an administrator with a code app", {
        details: { issue: "owner_needs_admin" },
      });
    const before = await repo.findOwner(tx);
    if (before?.id === target.id) return;
    await repo.moveOwnership(target.id, now, tx);
    await recordAudit(
      tx,
      actor,
      {
        action: "staff.owner_changed",
        entityType: "staff",
        entityId: target.id,
        label: target.email,
        details: { from: before?.email ?? null },
      },
      now,
    );
  });
}
