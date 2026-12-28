"use client";

import { useState } from "react";

export type ChartDay = {
  key: string;
  label: string;
  short: string;
  value: number;
  valueText: string;
  ordersText: string;
};

const H = 200;
/**
 * One series, so one colour and no legend. Every bar has a full-height target for the mouse and is reachable with the
 * arrow keys through the group; the same numbers are in the table under the chart.
 */
export function SalesChart({
  days,
  label,
  ticks,
}: {
  days: readonly ChartDay[];
  label: string;
  ticks: readonly { value: number; text: string }[];
}) {
  const [at, setAt] = useState<number | null>(null);
  const max = ticks[ticks.length - 1]?.value || 1;
  const step = Math.max(1, Math.ceil(days.length / 7));
  const day = at === null ? null : days[at];
  const move = (by: number) =>
    setAt((i) => Math.min(days.length - 1, Math.max(0, (i ?? (by > 0 ? -1 : days.length)) + by)));
  return (
    <div className="flex flex-col gap-2">
      <p className="text-small min-h-6" aria-live="polite">
        {day ? (
          <>
            <span className="font-semibold">{day.valueText}</span>{" "}
            <span className="text-muted-foreground">
              · {day.ordersText} · {day.label}
            </span>
          </>
        ) : null}
      </p>
      <div dir="ltr" className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
        <div
          aria-hidden
          className="text-small text-muted-foreground relative w-16"
          style={{ height: H }}
        >
          {ticks.map((t) => (
            <span
              key={t.value}
              className="absolute end-0 -translate-y-1/2 tabular-nums"
              style={{ top: H - (t.value / max) * H }}
            >
              {t.text}
            </span>
          ))}
        </div>
        <div
          role="group"
          aria-label={label}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") {
              e.preventDefault();
              move(1);
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              move(-1);
            }
          }}
          onMouseLeave={() => setAt(null)}
          onBlur={() => setAt(null)}
          className="focus-visible:outline-ring relative flex focus-visible:outline-2 focus-visible:outline-offset-4"
          style={{ height: H }}
        >
          {ticks.map((t) => (
            <span
              key={t.value}
              aria-hidden
              className="border-border absolute inset-x-0 border-t"
              style={{ top: H - (t.value / max) * H }}
            />
          ))}
          {days.map((d, i) => (
            <span
              key={d.key}
              onMouseEnter={() => setAt(i)}
              className="relative flex h-full flex-1 items-end justify-center px-px"
            >
              <span
                className={`w-full max-w-7 rounded-t-[4px] ${at === null || at === i ? "bg-primary" : "bg-primary/45"}`}
                style={{ height: d.value > 0 ? Math.max(3, (d.value / max) * H) : 0 }}
              />
            </span>
          ))}
        </div>
        <span />
        <div aria-hidden className="text-small text-muted-foreground flex pt-1.5">
          {days.map((d, i) => (
            <span key={d.key} className="relative h-5 flex-1">
              {i % step === 0 ? (
                <span className="absolute start-0 whitespace-nowrap">{d.short}</span>
              ) : null}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
