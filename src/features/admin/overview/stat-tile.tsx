import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

/** One number of a period, and how it compares with the period before. */
export function StatTile({
  label,
  text,
  value,
  before,
  days,
  testId,
}: {
  label: string;
  text: string;
  value: number;
  before: number;
  days: number;
  testId: string;
}) {
  const t = useTranslations("Admin.overview");
  const n = new Intl.NumberFormat(useLocale(), { numberingSystem: "latn" });
  const change = before > 0 ? Math.round(((value - before) / before) * 100) : null;
  const Icon = change === null || change === 0 ? null : change > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <div
      className="border-border bg-card rounded-panel flex flex-col gap-1 border p-5"
      data-testid={testId}
    >
      <dt className="text-small text-muted-foreground font-medium">{label}</dt>
      <dd className="text-heading font-semibold tabular-nums">{text}</dd>
      <dd
        className={`text-small flex items-start gap-1 ${change === null || change === 0 ? "text-muted-foreground" : change > 0 ? "text-success" : "text-danger"}`}
      >
        {Icon ? <Icon aria-hidden className="mt-0.5 size-4 shrink-0" /> : null}
        {change === null
          ? t("noBefore")
          : change === 0
            ? t("same", { days })
            : t(change > 0 ? "up" : "down", { percent: n.format(Math.abs(change)), days })}
      </dd>
    </div>
  );
}
