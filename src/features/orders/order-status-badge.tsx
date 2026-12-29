import type { DisplayStatus } from "@/domain/payment-view";

/**
 * The order's status as a small pill. The colour is a second cue only: the word is always there (never colour alone).
 * In-progress states are neutral, delivered is green, cancelled is red, returned is amber; each uses a text-on-tone
 * contrast pair that `npm run contrast` checks.
 */
const TONE: Record<DisplayStatus, string> = {
  AWAITING_PAYMENT: "text-warning",
  PENDING: "text-secondary-foreground",
  CONFIRMED: "text-secondary-foreground",
  PACKED: "text-secondary-foreground",
  SHIPPED: "text-secondary-foreground",
  DELIVERED: "text-success",
  CANCELLED: "text-danger",
  RETURNED: "text-warning",
};

export function OrderStatusBadge({ status, label }: { status: DisplayStatus; label: string }) {
  return (
    <span
      data-testid="order-status"
      data-status={status}
      className={`bg-secondary inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[status]}`}
    >
      {label}
    </span>
  );
}
