import {
  evaluatePromo,
  normalizePromoCode,
  type PromoEvaluation,
  type PromoKind,
  type PromoLine,
} from "@/domain/promo";
import { policies } from "@/domain/rate-limit";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import type { Tx } from "@/server/repositories/inventory.repository";
import * as repo from "@/server/repositories/promo.repository";
import { enforceLimit } from "@/server/services/enforce-limit";

/**
 * Promo codes (M6a-3, ADR 0032). Two jobs, kept apart on purpose:
 *  - `checkPromo`: the READ-ONLY check the cart makes (apply and every refresh). It counts nothing and reserves nothing.
 *  - `redeemPromo`: the WRITE the order transaction makes (M6b): lock the code, re-evaluate, count, record the use.
 *    The limits are decided here, under the lock, never at apply.
 * Whatever the reason, a shopper is told ONE thing when a code does not work (`rejected`): the reason (unknown, inactive,
 * not yet, expired, used up, used by you already, below the minimum, nothing eligible) is logged as a reason code only
 * and is never in a response, so codes cannot be discovered or probed.
 */

export type PromoView =
  /** No code was sent. */
  | { status: "none" }
  | { status: "applied"; code: string; kind: PromoKind; discount: number }
  /** The one failure the shopper sees, for every reason. */
  | { status: "rejected" }
  /** Too many code checks from this address or account; the cart itself still loads. */
  | { status: "rate_limited" }
  /** The check could not run (a database error). The total is shown WITHOUT the code and the shopper is told. */
  | { status: "error" };

type Deps = { now?: () => Date };
const clock = (deps: Deps): Date => (deps.now ?? (() => new Date()))();

export type PromoCheck = {
  view: PromoView;
  evaluation: Extract<PromoEvaluation, { ok: true }> | null;
};

/**
 * Checks a typed code against the cart's lines. `userId` null is a guest (the per-person limit is skipped). `ipLimited`
 * is the per-IP verdict the route already took. Never throws: every problem becomes a view the cart can show.
 */
export async function checkPromo(
  input: {
    rawCode: string | null;
    userId: string | null;
    lines: readonly PromoLine[];
    ipLimited?: boolean;
  },
  deps: Deps = {},
): Promise<PromoCheck> {
  if (input.rawCode === null || input.rawCode === "")
    return { view: { status: "none" }, evaluation: null };
  if (input.ipLimited) return { view: { status: "rate_limited" }, evaluation: null };
  try {
    if (input.userId) await enforceLimit(policies.promoCheckUser, input.userId);
  } catch (error) {
    if (error instanceof AppError && error.code === "RATE_LIMITED")
      return { view: { status: "rate_limited" }, evaluation: null };
    // The limiter fails open for this policy, so anything else is unexpected: do not block the code over it.
    logger.warn("promo_user_limit_failed", { err: error });
  }
  const code = normalizePromoCode(input.rawCode);
  if (code === null) return reject("malformed");
  try {
    const promo = await repo.findPromoByCode(code);
    if (!promo) return reject("unknown");
    const usage = await repo.countRedemptions(promo.id, input.userId);
    const result = evaluatePromo(promo, input.lines, usage, clock(deps));
    if (!result.ok) return reject(result.reason);
    return {
      view: { status: "applied", code: result.code, kind: result.kind, discount: result.discount },
      evaluation: result,
    };
  } catch (error) {
    logger.error("promo_check_failed", { err: error });
    return { view: { status: "error" }, evaluation: null };
  }
}

function reject(reason: string): PromoCheck {
  // The reason is for operators. The code itself is not logged (it is not a secret, but nothing needs it).
  logger.info("promo_rejected", { reason });
  return { view: { status: "rejected" }, evaluation: null };
}

/**
 * Takes one use of a code for an order, INSIDE the order's transaction (M6b calls this; nothing calls it yet but the
 * tests). Locks the code's row, re-reads it, re-evaluates against the lines that are being bought, counts the uses that
 * are not released, and records this order's use with the discount it received. Two orders racing for the last use
 * are serialized by the lock: exactly one wins. `orderId` is unique, so an order cannot take two uses (one code per
 * order) and a retried transaction cannot double-count.
 * Any reason the code cannot be used throws the same CONFLICT; the caller rolls the order back.
 * LOCK ORDER (deadlock rule): inventory rows first (ADR 0008), then this lock.
 */
export async function redeemPromo(
  tx: Tx,
  input: { rawCode: string; userId: string | null; orderId: string; lines: readonly PromoLine[] },
  deps: Deps = {},
): Promise<Extract<PromoEvaluation, { ok: true }>> {
  const unavailable = () =>
    new AppError("CONFLICT", "Promo code cannot be used", {
      details: { issue: "promo_unavailable" },
    });
  const code = normalizePromoCode(input.rawCode);
  if (code === null) throw unavailable();
  const lockedId = await repo.lockPromoByCode(code, tx);
  if (!lockedId) throw unavailable();
  const promo = await repo.findPromoByCode(code, tx);
  if (!promo) throw unavailable();
  const now = clock(deps);
  const usage = await repo.countRedemptions(promo.id, input.userId, tx);
  const result = evaluatePromo(promo, input.lines, usage, now);
  if (!result.ok) {
    logger.info("promo_redeem_refused", { reason: result.reason });
    throw unavailable();
  }
  await repo.insertRedemption(
    {
      promoCodeId: promo.id,
      userId: input.userId,
      orderId: input.orderId,
      amount: result.discount,
    },
    now,
    tx,
  );
  return result;
}

/**
 * Gives an order's use back (cancelled, or never paid), so it no longer counts toward any limit. Idempotent: the second
 * call finds nothing to release and returns false.
 */
export async function releasePromo(tx: Tx, orderId: string, deps: Deps = {}): Promise<boolean> {
  return repo.releaseRedemption(orderId, clock(deps), tx);
}
