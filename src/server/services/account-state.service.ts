import { accountStateFor, type AccountState } from "@/domain/account-state";
import type { AppSession } from "@/server/auth/session";
import { pendingAcceptance } from "./legal.service";
import { getStaffAccess } from "./staff.service";

/** What the header shows about this session (ADR 0028). Of the staff role only one yes or no leaves the server. */
export async function getAccountState(session: AppSession | null): Promise<AccountState> {
  if (!session) return accountStateFor(null);
  const [waiting, access] = await Promise.all([
    pendingAcceptance(session.user.id),
    getStaffAccess(session),
  ]);
  return accountStateFor(session.user.firstName, {
    termsWaiting: waiting.length > 0,
    admin: access.state !== "none" && access.role === "ADMIN",
  });
}
