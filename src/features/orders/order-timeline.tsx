import { Check, X } from "lucide-react";
import type { OrderStatus } from "@/domain/order";
import type { TimelineState } from "@/domain/order-view";

export type TimelineItem = {
  status: OrderStatus;
  state: TimelineState;
  label: string;
  /** The time the order reached this step, already formatted for the page language; null when not reached. */
  time: string | null;
  /** The same moment as an ISO string for the <time> element. */
  iso: string | null;
};

const MARKER: Record<TimelineState, string> = {
  done: "border-success bg-card text-success",
  current: "border-primary bg-primary text-primary-foreground",
  upcoming: "border-border bg-card text-muted-foreground",
  stopped: "",
};
const STOPPED: Partial<Record<OrderStatus, string>> = {
  CANCELLED: "border-danger bg-card text-danger",
  RETURNED: "border-warning bg-card text-warning",
};

/**
 * The order's progress as a vertical list (M6b-2b): one ordered list, so a screen reader hears "list, 5 items" and
 * each step's state in words (the icon and colour are decoration). The present step carries aria-current="step".
 * Vertical at every width: nothing to scroll sideways on a 320px phone, and nothing to mirror for right-to-left
 * beyond logical properties.
 */
export function OrderTimeline({
  items,
  stateLabels,
}: {
  items: TimelineItem[];
  stateLabels: Record<TimelineState, string>;
}) {
  return (
    <ol className="flex flex-col" data-testid="order-timeline">
      {items.map((item, index) => {
        const last = index === items.length - 1;
        const marker =
          item.state === "stopped" ? (STOPPED[item.status] ?? MARKER.upcoming) : MARKER[item.state];
        return (
          <li
            key={item.status}
            data-state={item.state}
            data-status={item.status}
            aria-current={item.state === "current" ? "step" : undefined}
            className={`relative flex gap-3 ${last ? "" : "pb-6"}`}
          >
            {last ? null : (
              <span
                aria-hidden="true"
                className={`absolute start-[0.8125rem] top-7 bottom-0 w-0.5 ${
                  item.state === "done" ? "bg-success" : "bg-border"
                }`}
              />
            )}
            <span
              aria-hidden="true"
              className={`relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full border-2 ${marker}`}
            >
              {item.state === "done" ? <Check className="size-4" /> : null}
              {item.state === "stopped" ? <X className="size-4" /> : null}
              {item.state === "current" ? (
                <span className="bg-primary-foreground size-2 rounded-full" />
              ) : null}
            </span>
            <div className="flex min-w-0 flex-col pt-0.5">
              <span
                className={item.state === "upcoming" ? "text-muted-foreground" : "font-semibold"}
              >
                {item.label}
                <span className="sr-only">{`, ${stateLabels[item.state]}`}</span>
              </span>
              {item.time && item.iso ? (
                <time dateTime={item.iso} className="text-small text-muted-foreground">
                  {item.time}
                </time>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
