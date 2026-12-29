/**
 * Refunds the card gateway reports (ADR 0051). Pure. Money is integer piastres.
 *
 * A gateway reports a running total per payment: after two partial refunds of 100 it says 200. The store records a
 * refund by itself only when there is one possible reading; everything else is shown to staff.
 */
const GATEWAY_LABEL: Record<string, string> = { paymob: "Paymob", mock: "Mock" };
export const gatewayLabel = (provider: string): string => GATEWAY_LABEL[provider] ?? provider;

/** How a refund that came through the gateway is referred to, on the order and in the customer's email. */
export const gatewayReference = (provider: string, transactionId: string): string =>
  `${gatewayLabel(provider)} ${transactionId}`;

type Recorded = { amount: number; method: string; reference: string };

const isGatewayReference = (reference: string): boolean =>
  Object.values(GATEWAY_LABEL).some((label) => reference.startsWith(`${label} `));
const sum = (values: readonly { amount: number }[]): number =>
  values.reduce((n, v) => n + v.amount, 0);

export type GatewayRefundPlan =
  /** Everything the gateway reports is already recorded. */
  | { action: "nothing" }
  | { action: "ask_staff" }
  | { action: "record"; amount: number; reference: string; returnId: string | null };

export function planGatewayRefund(input: {
  /** `gatewayReference` of the payment the report is about. */
  reference: string;
  /** All that has gone back for this payment so far, or null when the gateway did not say. */
  refundedTotal: number | null;
  paid: number;
  owed: number;
  refunds: readonly Recorded[];
  /** Received returns that still wait for money. */
  returns: readonly { id: string; remaining: number }[];
}): GatewayRefundPlan {
  const { reference, refundedTotal, paid, owed, refunds, returns } = input;
  const own = refunds.filter(
    (r) => r.reference === reference || r.reference.startsWith(`${reference} (`),
  );
  // Staff may have typed this very refund with a reference of their own: never count the same money twice.
  const typed = refunds.some(
    (r) => r.method === "CARD_REVERSAL" && !isGatewayReference(r.reference),
  );
  if (typed) return { action: owed === 0 ? "nothing" : "ask_staff" };
  if (refundedTotal === null || refundedTotal > paid) return { action: "ask_staff" };
  const amount = refundedTotal - sum(own);
  if (amount <= 0) return { action: "nothing" };
  if (amount > owed) return { action: "ask_staff" };

  const waiting = returns.filter((r) => r.remaining > 0);
  const match = waiting.filter((r) => r.remaining === amount);
  if (waiting.length > 0 && match.length !== 1) return { action: "ask_staff" };
  return {
    action: "record",
    amount,
    reference: own.length === 0 ? reference : `${reference} (${own.length + 1})`,
    returnId: match[0]?.id ?? null,
  };
}

/** What the gateway says went back but nobody recorded: shown to staff on the order. Null when the two agree. */
export function unrecordedGatewayRefund(
  reports: readonly { reference: string; refundedTotal: number }[],
  refunds: readonly Recorded[],
): { amount: number; reference: string } | null {
  const reported = reports.reduce((n, r) => n + r.refundedTotal, 0);
  const amount = reported - sum(refunds.filter((r) => r.method === "CARD_REVERSAL"));
  const open = reports.find((r) => !refunds.some((x) => x.reference === r.reference)) ?? reports[0];
  return amount > 0 && open ? { amount, reference: open.reference } : null;
}
