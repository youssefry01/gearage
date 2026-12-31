import { adminRoutes } from "@/config/admin-routes";
import type { Prisma } from "@/generated/prisma/client";
import {
  domainOf,
  isSharedDomain,
  mailboxOf,
  type OrderFacts,
  type PayLater,
  payLaterFor,
  refuseOrder,
  strangerMail,
} from "@/domain/protection";
import { policies } from "@/domain/rate-limit";
import { getEnv } from "@/lib/env";
import { AppError, isAppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { getDb } from "@/server/db";
import * as repo from "@/server/repositories/protection.repository";
import { getLimiter } from "@/server/security/rate-limit/limiter";
import { dispatchAfterResponse } from "@/server/services/after-response";
import { enqueueEmail } from "@/server/services/email.service";
import { enforceLimit } from "@/server/services/enforce-limit";
import {
  getContactSettings,
  getProtectionSettings,
} from "@/server/services/store-settings.service";

/** One counter for everybody. */
const STORE = "store";

/**
 * Tells the owner that a store-wide limit was reached, at most once in six hours for each kind. Never fails the request that
 * noticed it.
 */
async function alertOwner(kind: "signups" | "orders"): Promise<void> {
  logger.warn("store_limit_reached", { kind });
  try {
    if (!(await getLimiter().hit(policies.attackAlert, kind)).allowed) return;
    const to = (await getContactSettings()).email ?? getEnv().EMAIL_REPLY_TO;
    if (!to) return;
    const adminUrl = `${getEnv().APP_URL.replace(/\/+$/, "")}/en${kind === "orders" ? `${adminRoutes.orders}?status=PENDING` : adminRoutes.settings}`;
    dispatchAfterResponse([
      await enqueueEmail({
        template: "attack-notify",
        to,
        locale: "en",
        payload: { kind, adminUrl },
      }),
    ]);
  } catch (err) {
    logger.error("attack_alert_failed", { err });
  }
}

/**
 * Called before any email that someone without a proved address can cause. The email plan has a daily number: without this, a
 * wave of fake sign-ups would use it up and customers would get no order or password emails.
 */
export async function takeStrangerMail(): Promise<void> {
  const { underAttack } = await getProtectionSettings();
  const max = strangerMail(getEnv().EMAIL_DAILY_LIMIT, underAttack);
  for (const policy of [
    { ...policies.strangerMailHour, max: max.hour },
    { ...policies.strangerMailDay, max: max.day },
  ]) {
    try {
      await enforceLimit(policy, STORE);
    } catch (error) {
      if (!isAppError(error) || error.code !== "RATE_LIMITED") throw error;
      await alertOwner("signups");
      throw new AppError("RATE_LIMITED", "Too many people at once. Try again later.", {
        details: { ...(error.details as object), reason: "busy" },
      });
    }
  }
}

/** The same without refusing: false when nothing more may be sent to strangers for now. */
export async function mayMailStranger(): Promise<boolean> {
  try {
    await takeStrangerMail();
    return true;
  } catch (error) {
    if (isAppError(error) && error.code === "RATE_LIMITED") return false;
    throw error;
  }
}

/**
 * Before an account is made, and before the costly password hash. The same for every address, known or not, so the answer says
 * nothing about who has an account.
 */
export async function guardSignUp(email: string): Promise<void> {
  await enforceLimit(policies.registerMailbox, mailboxOf(email));
  const domain = domainOf(email);
  if (!isSharedDomain(domain)) await enforceLimit(policies.registerDomain, domain);
  await takeStrangerMail();
}

type Facts = Omit<OrderFacts, "method" | "total">;
async function factsFor(
  tx: Prisma.TransactionClient,
  input: {
    userId: string;
    phone: string | null;
    blocked: boolean;
    cardOffered: boolean;
    now: Date;
  },
  lock: boolean,
): Promise<Facts> {
  const known = await repo.isKnownCustomer(tx, input.userId);
  if (lock && !known) await repo.lockNewCustomerOrders(tx);
  const open = await repo.countOpenOrders(tx, input.userId, input.phone);
  const fresh = known
    ? { lastHour: 0, waiting: 0 }
    : await repo.countNewCustomerOrders(tx, input.now);
  return {
    blocked: input.blocked,
    known,
    cardOffered: input.cardOffered,
    openOfCustomer: open.customer,
    openOfPhone: open.phone,
    waitingOfCustomer: open.waiting,
    newLastHour: fresh.lastHour,
    newWaitingForCard: fresh.waiting,
  };
}

type OrderInput = Parameters<typeof factsFor>[1] & Pick<OrderFacts, "method" | "total">;

/** Refuses an order that would keep items from others without payment, beyond what the owner allows. Inside the order's transaction. */
export async function guardOrder(tx: Prisma.TransactionClient, input: OrderInput): Promise<void> {
  const facts = await factsFor(tx, input, true);
  const issue = refuseOrder(
    { ...facts, method: input.method, total: input.total },
    await getProtectionSettings(),
  );
  if (issue) throw new AppError("CONFLICT", "This order cannot be placed", { details: { issue } });
}

/** The same rules for the checkout page, so that nobody learns only after pressing the button that they must pay first. */
export async function getPayLater(userId: string, cardOffered: boolean): Promise<PayLater> {
  const db = getDb();
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { ordersBlockedAt: true },
  });
  const facts = await factsFor(
    db,
    {
      userId,
      phone: null,
      blocked: Boolean(user?.ordersBlockedAt),
      cardOffered,
      now: new Date(),
    },
    false,
  );
  return payLaterFor(facts, await getProtectionSettings());
}

/** After a refusal, outside the transaction that was rolled back. */
export async function noteRefusedOrder(error: unknown): Promise<void> {
  const issue = isAppError(error) && (error.details as { issue?: string } | undefined)?.issue;
  if (issue === "pay_later_busy") await alertOwner("orders");
}
