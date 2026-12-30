import { Video } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId } from "react";

/**
 * What a buyer must know before they open a code (ADR 0059): claims need a recording. The owner's own words when there are any
 * (Settings, Gift cards), one paragraph or point per line; otherwise the built-in ones.
 */
export function CodeTerms({
  own,
  className = "",
  bare = false,
}: {
  own: string | null;
  className?: string;
  /** Inside a dialog that already has a frame and a title. */
  bare?: boolean;
}) {
  const t = useTranslations("GiftCards");
  const id = useId();
  const lines = own
    ? own
        .split("\n")
        .map((l) => l.replace(/^[\s•*-]+/, "").trim())
        .filter(Boolean)
    : [t("terms.recording"), t("terms.start"), t("terms.noVideo")];
  const list = (
    <ul className="flex list-disc flex-col gap-1.5 ps-5">
      {lines.map((l) => (
        <li key={l}>{l}</li>
      ))}
    </ul>
  );
  if (bare) return list;
  return (
    <section
      aria-labelledby={id}
      className={`border-warning rounded-panel text-small flex flex-col gap-2 border p-4 ${className}`}
      data-testid="code-terms"
    >
      <h2 id={id} className="flex items-center gap-2 text-base font-semibold">
        <Video aria-hidden className="text-warning size-5 shrink-0" />
        {t("terms.title")}
      </h2>
      {list}
    </section>
  );
}
