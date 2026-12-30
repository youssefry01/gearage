import { localeOr } from "@/i18n/locales";
import { gatewayLabel, gatewayReference, planGatewayRefund } from "@/domain/gateway-refund";
import type { GatewayEvent } from "@/domain/payment";
import { isFullyRefunded } from "@/domain/refund";
import type { StaffActor } from "@/domain/staff";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import * as orderRepo from "@/server/repositories/order.repository";
import * as repo from "@/server/repositories/return.repository";
import type { Ledger } from "@/server/repositories/return.repository";
import { recordAudit } from "@/server/services/audit.service";
import { enqueueEmail } from "@/server/services/email.service";
import { balanceOf, refundFacts } from "@/server/services/return-ledger";
import { orderUrl } from "@/server/services/return.service";

type Tx = Parameters<typeof orderRepo.lockOrderById>[0];
type Method = Ledger["refunds"][number]["method"];

/**
 * Writes one refund with everything that follows from it: the order's payment state, the customer's email and the audit
 * line. The caller holds the order lock and has checked the amount against what is owed.
 */
export async function writeRefund(
  tx: Tx,
  ledger: Ledger,
  refund: { amount: number; method: Method; reference: string; returnId: string | null },
  { now, actor }: { now: Date; actor?: StaffActor },
): Promise<{ emailId: string; owed: number }> {
  const { id: orderId, number: orderNumber } = ledger.order;
  await repo.insertRefund(tx, { orderId, ...refund, createdAt: now });
  const after = await repo.loadLedger(orderId, tx);
  if (!after) throw new AppError("INTERNAL", "Order vanished");
  if (isFullyRefunded(refundFacts(after)))
    await orderRepo.setOrderPaymentStatus(tx, orderId, "REFUNDED", now);
  const { amount, method, reference } = refund;
  const locale = localeOr(ledger.order.locale);
  const emailId = await enqueueEmail(
    {
      template: "refund-sent",
      to: ledger.order.customerEmail,
      locale,
      payload: { orderNumber, orderUrl: orderUrl(locale, orderId), amount, method, reference },
    },
    { db: tx, now },
  );
  if (actor)
    await recordAudit(
      tx,
      actor,
      {
        action: "refund.recorded",
        entityType: "order",
        entityId: orderId,
        label: `#${orderNumber}`,
        details: { amount, method, reference },
      },
      now,
    );
  logger.info("refund_recorded", { orderId });
  return { emailId, owed: balanceOf(after).owed };
}

/** Who the activity log names for a refund the gateway reported. No account has this id. */
const GATEWAY_ACTOR_ID = "00000000-0000-4000-8000-000000000001";

/**
 * Applies a verified gateway message about money sent back (ADR 0051). Runs inside the caller's transaction, under the
 * order lock. Returns the outcome to store on the event.
 */
export async function applyGatewayRefund(
  tx: Tx,
  {
    event,
    orderId,
    transactionId,
    paid,
    now,
  }: {
    event: GatewayEvent;
    orderId: string;
    /** The payment's own transaction, which the customer and Paymob know it by. */
    transactionId: string;
    paid: number;
    now: Date;
  },
): Promise<{
  outcome: "refund_applied" | "refund_recorded" | "refund_needs_staff";
  emailId: string | null;
}> {
  const ledger = await repo.loadLedger(orderId, tx);
  if (!ledger) throw new AppError("INTERNAL", "Payment without an order");
  const plan = planGatewayRefund({
    reference: gatewayReference(event.provider, transactionId),
    refundedTotal: event.refundedTotal ?? null,
    paid,
    owed: balanceOf(ledger).owed,
    refunds: ledger.refunds,
    returns: ledger.returns
      .filter((r) => r.status === "RECEIVED")
      .map((r) => ({
        id: r.id,
        remaining:
          r.itemsRefund +
          r.shippingRefund -
          ledger.refunds.filter((x) => x.returnId === r.id).reduce((n, x) => n + x.amount, 0),
      })),
  });
  if (plan.action === "nothing") return { outcome: "refund_recorded", emailId: null };
  if (plan.action === "ask_staff") {
    logger.warn("gateway_refund_needs_staff", { orderId, provider: event.provider });
    return { outcome: "refund_needs_staff", emailId: null };
  }
  const { emailId } = await writeRefund(
    tx,
    ledger,
    {
      amount: plan.amount,
      method: "CARD_REVERSAL",
      reference: plan.reference,
      returnId: plan.returnId,
    },
    { now, actor: { id: GATEWAY_ACTOR_ID, label: gatewayLabel(event.provider) } },
  );
  return { outcome: "refund_applied", emailId };
}
