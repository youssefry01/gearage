import { storeName } from "@/config/brand";
import {
  deletionBlockers,
  EXPORT_FORMAT_VERSION,
  type DeletionBlocker,
} from "@/domain/account-data";
import { policies } from "@/domain/rate-limit";
import type { Locale } from "@/i18n/locales";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { getDb } from "@/server/db";
import * as repo from "@/server/repositories/account-data.repository";
import { lockOwner } from "@/server/repositories/address.repository";
import * as authRepo from "@/server/repositories/auth.repository";
import { verifyPassword } from "@/server/security/password";
import { dispatchAfterResponse } from "@/server/services/after-response";
import { enforceLimit } from "@/server/services/enforce-limit";
import { enqueueEmail } from "@/server/services/email.service";

/**
 * Export and deletion (M8b-1, ADR 0043). Both ask for the password again: a stolen session must not be able to take a
 * copy of everything or destroy the account. The user id always comes from the session. Nothing personal is logged.
 */
type Deps = { now?: () => Date };

async function requirePassword(userId: string, password: string): Promise<void> {
  await enforceLimit(policies.accountDataUser, userId);
  const stored = await authRepo.getCredentialHash(userId);
  if (!stored || !(await verifyPassword(password, stored)).valid) {
    throw new AppError("BAD_REQUEST", "Wrong current password", {
      details: { field: "password", issue: "wrong_current_password" },
    });
  }
}

export async function getDeletionBlockers(
  userId: string,
  deps: Deps = {},
): Promise<DeletionBlocker[]> {
  const now = (deps.now ?? (() => new Date()))();
  return deletionBlockers(await repo.deletionFacts(userId, now));
}

export async function exportAccountData(
  userId: string,
  password: string,
  deps: Deps = {},
): Promise<{ fileName: string; json: string }> {
  const now = (deps.now ?? (() => new Date()))();
  await requirePassword(userId, password);
  await enforceLimit(policies.dataExportUser, userId);
  // One snapshot, so an order placed meanwhile cannot appear in one section and not in another.
  const data = await getDb().$transaction((tx) => repo.readExport(userId, tx), {
    isolationLevel: "RepeatableRead",
    timeout: 20_000,
  });
  if (!data.profile) throw new AppError("NOT_FOUND", "Account not found");
  const file = {
    formatVersion: EXPORT_FORMAT_VERSION,
    store: storeName("en"),
    generatedAt: now,
    moneyUnit: "piastres (100 = 1 EGP)",
    ...data,
  };
  logger.info("account_data_exported", {});
  return {
    fileName: `account-data-${now.toISOString().slice(0, 10)}.json`,
    json: JSON.stringify(file, null, 2),
  };
}

export async function deleteAccount(
  args: { userId: string; password: string; locale: Locale },
  deps: Deps = {},
): Promise<{ status: "deleted" }> {
  const now = (deps.now ?? (() => new Date()))();
  await requirePassword(args.userId, args.password);
  const emailId = await getDb().$transaction(
    async (tx) => {
      // The row lock conflicts with the key lock a new order takes on its owner: an order placed at the same moment
      // either commits first (and blocks here) or fails because the account is gone.
      if (!(await lockOwner(args.userId, tx))) throw new AppError("NOT_FOUND", "Account not found");
      const blockers = deletionBlockers(await repo.deletionFacts(args.userId, now, tx));
      if (blockers.length > 0) {
        throw new AppError("CONFLICT", "The account cannot be deleted yet", {
          details: { issue: "deletion_blocked" },
        });
      }
      const user = await repo.findDeletable(args.userId, tx);
      if (!user) throw new AppError("NOT_FOUND", "Account not found");
      const emails = [user.email, ...user.emailChangeReverts.map((r) => r.oldEmail)];
      await repo.deleteAccountRows(args.userId, emails, tx);
      return enqueueEmail(
        { template: "account-deleted", to: user.email, locale: args.locale, payload: {} },
        { db: tx, now },
      );
    },
    { timeout: 20_000 },
  );
  dispatchAfterResponse([emailId]);
  logger.info("account_deleted", {});
  return { status: "deleted" };
}
