import { refundBalance, type RefundBalance, type RefundFacts } from "@/domain/refund";
import { countsAgainstQuantity, type ReturnableLine } from "@/domain/returns";
import type { Ledger } from "@/server/repositories/return.repository";

/** Turns the stored rows into the inputs of the pure return and refund rules. */
export function returnableLines(ledger: Ledger): ReturnableLine[] {
  const taken = new Map<string, { quantity: number; amount: number }>();
  for (const request of ledger.returns) {
    if (!countsAgainstQuantity(request.status)) continue;
    for (const item of request.items) {
      const seen = taken.get(item.componentId) ?? { quantity: 0, amount: 0 };
      taken.set(item.componentId, {
        quantity: seen.quantity + item.quantity,
        amount: seen.amount + item.amount,
      });
    }
  }
  return ledger.items.map((line) => ({
    itemId: line.id,
    isBundle: line.type === "BUNDLE",
    quantity: line.quantity,
    parts: line.components.map((part) => ({
      componentId: part.id,
      quantity: part.quantity,
      paidTotal: part.allocatedTotal,
      takenQuantity: taken.get(part.id)?.quantity ?? 0,
      takenAmount: taken.get(part.id)?.amount ?? 0,
    })),
  }));
}

export const refundFacts = (ledger: Ledger): RefundFacts => ({
  status: ledger.order.status,
  paymentStatus: ledger.order.paymentStatus,
  paymentMethod: ledger.order.paymentMethod,
  total: ledger.order.total,
  succeededPayments: ledger.succeededPayments,
  wasDelivered: ledger.deliveredAt !== null,
  receivedReturns: ledger.returns
    .filter((r) => r.status === "RECEIVED")
    .map((r) => r.itemsRefund + r.shippingRefund),
  codeRefunds: ledger.codeRefunds,
  refunds: ledger.refunds.map((r) => r.amount),
});

export const balanceOf = (ledger: Ledger): RefundBalance => refundBalance(refundFacts(ledger));
