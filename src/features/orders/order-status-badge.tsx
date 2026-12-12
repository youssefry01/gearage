import type { DisplayStatus } from "@/domain/payment-view";

/**
 * The order's status as a small pill. The colour is a second cue only: the word is always there (never colour alone).
 * In-progress states are neutral, delivered is green, cancelled is red, returned is amber; each uses a text-on-card
 * contrast pair that `npm run contrast` checks.
 */
const TONE: Record<DisplayStatus, string> = {
  AWAITING_PAYMENT: "border-warning text-warning",
  PENDING: "border-input bg-secondary text-secondary-foreground",
  CONFIRMED: "border-input bg-secondary text-secondary-foreground",
  PACKED: "border-input bg-secondary text-secondary-foreground",
  SHIPPED: "border-input bg-secondary text-secondary-foreground",
  DELIVERED: "border-success text-success",
  CANCELLED: "border-danger text-danger",
  RETURNED: "border-warning text-warning",
};

export function OrderStatusBadge({ status, label }: { status: DisplayStatus; label: string }) {
  return (
    <span
      data-testid="order-status"
      data-status={status}
      className={`text-small rounded-control inline-flex min-h-7 items-center border px-2.5 py-0.5 font-semibold ${TONE[status]}`}
    >
      {label}
    </span>
  );
}
