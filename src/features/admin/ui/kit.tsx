import type { ReactNode } from "react";

/** Building blocks of the admin pages. Server-safe: no state, no handlers. */

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-heading font-semibold text-balance wrap-anywhere">{title}</h1>
        {description ? (
          <p className="text-small text-muted-foreground max-w-prose">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function Card({
  title,
  actions,
  children,
  className,
  ...rest
}: {
  title?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  "data-testid"?: string;
}) {
  return (
    <section
      className={`border-border bg-card rounded-panel flex min-w-0 flex-col gap-4 border p-4 sm:p-5 ${className ?? ""}`}
      {...rest}
    >
      {title || actions ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {title ? <h2 className="font-semibold">{title}</h2> : <span />}
          {actions}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export type Tone = "neutral" | "good" | "warn" | "bad" | "brand";
const TONES: Record<Tone, string> = {
  neutral: "text-secondary-foreground",
  good: "text-success",
  warn: "text-warning",
  bad: "text-danger",
  brand: "text-link",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`bg-secondary inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

/** A wide table scrolls inside its own frame, by keyboard too; the page never scrolls sideways. */
export function DataTable({
  label,
  head,
  children,
}: {
  label: string;
  head: readonly { label: ReactNode; end?: boolean; key: string }[];
  children: ReactNode;
}) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      // `relative` keeps words for screen readers inside the frame; without it they would widen the page.
      className="border-border bg-card rounded-panel focus-visible:outline-ring relative overflow-x-auto border focus-visible:outline-2"
    >
      <table className="text-small w-full border-collapse">
        <thead className="bg-muted text-muted-foreground">
          <tr>
            {head.map((h) => (
              <th
                key={h.key}
                scope="col"
                className={`px-4 py-3 font-semibold whitespace-nowrap ${h.end ? "text-end" : "text-start"}`}
              >
                {h.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-border divide-y">{children}</tbody>
      </table>
    </div>
  );
}

export function Cell({
  children,
  end,
  className,
}: {
  children: ReactNode;
  end?: boolean;
  className?: string;
}) {
  return (
    <td
      className={`px-4 py-3 align-middle ${end ? "text-end tabular-nums" : ""} ${className ?? ""}`}
    >
      {children}
    </td>
  );
}

export const rowLink =
  "text-link hover:text-link-hover inline-flex min-h-11 items-center font-semibold underline-offset-4 hover:underline";

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="bg-card rounded-panel flex flex-col items-center gap-2 px-6 py-14 text-center">
      <p className="font-semibold">{title}</p>
      {body ? <p className="text-small text-muted-foreground max-w-prose">{body}</p> : null}
      {action ? <div className="pt-2">{action}</div> : null}
    </div>
  );
}

export function Facts({
  rows,
}: {
  rows: readonly { label: ReactNode; value: ReactNode; strong?: boolean; key: string }[];
}) {
  return (
    <dl className="text-small flex flex-col gap-2">
      {rows.map((r) => (
        <div
          key={r.key}
          className={`flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 ${r.strong ? "text-base font-bold" : ""}`}
        >
          <dt className={r.strong ? "" : "text-muted-foreground"}>{r.label}</dt>
          <dd className="min-w-0 text-end wrap-anywhere">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}
