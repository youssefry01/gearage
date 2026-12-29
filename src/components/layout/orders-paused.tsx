import { CirclePause } from "lucide-react";
import { useTranslations } from "next-intl";

/** On every store page while the owner takes no orders: what still works, or the owner's own words. */
export function OrdersPausedNotice({ note }: { note: string | null }) {
  const t = useTranslations("Checkout");
  return (
    <section
      aria-label={t("pausedTitle")}
      className="border-border bg-card border-b"
      data-testid="orders-paused"
    >
      <p className="max-w-page px-gutter text-small mx-auto flex items-start justify-center gap-2 py-2.5">
        <CirclePause aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <span>
          <span className="font-semibold">{t("pausedTitle")}</span>{" "}
          <bdi>{note ?? t("pausedBody")}</bdi>
        </span>
      </p>
    </section>
  );
}
