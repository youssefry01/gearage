import { textIn } from "@/i18n/text";
import { useLocale, useTranslations } from "next-intl";
import { useId } from "react";
import { productHref } from "@/domain/catalog";
import { GLOBAL, giftAmount, giftChoices, type GiftVariant } from "@/domain/gift-variants";
import type { Locale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import { pointsText } from "./gift-yield";

/** Region and amount of a gift card. Every choice is a page of its own, so these are links: they work without script. */
export function GiftPicker({ gift, slug }: { gift: { variants: GiftVariant[] }; slug: string }) {
  const t = useTranslations("GiftCards.picker");
  const locale = useLocale() as Locale;
  const choices = giftChoices(slug, gift.variants);
  if (!choices) return null;
  const current = choices.amounts.find((a) => a.current)!;
  const region = choices.regions.find((r) => r.current)!;
  return (
    <div className="flex flex-col gap-4" data-testid="gift-picker">
      <Group label={t("region")} testId="gift-regions">
        {choices.regions.map((r) => (
          <Choice
            key={r.region}
            slug={r.slug}
            current={r.current}
            inStock={r.inStock}
            soldOut={t("soldOut")}
          >
            {textIn(r.label, locale)}
          </Choice>
        ))}
      </Group>
      <Group label={t("amount")} testId="gift-amounts">
        {choices.amounts.map((a) => (
          <Choice
            key={a.slug}
            slug={a.slug}
            current={a.current}
            inStock={a.inStock}
            soldOut={t("soldOut")}
          >
            <bdi dir="ltr">
              {giftAmount(a.amount, a.currency, locale)}{" "}
              {a.points.length > 0 ? (
                <span className="ms-1 font-normal opacity-80">
                  {a.points.map((p) => pointsText(p, locale)).join(" / ")}
                </span>
              ) : null}
            </bdi>
          </Choice>
        ))}
      </Group>
      <p className="text-small text-muted-foreground">
        {t.rich(region.region === GLOBAL ? "checkGlobal" : "check", {
          region: textIn(region.label, locale),
          amount: giftAmount(current.amount, current.currency, locale),
          b: (chunks) => <strong className="text-foreground font-semibold">{chunks}</strong>,
        })}
      </p>
    </div>
  );
}

function Group({
  label,
  testId,
  children,
}: {
  label: string;
  testId: string;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <nav aria-labelledby={id} className="flex flex-col gap-2" data-testid={testId}>
      <p id={id} className="text-small font-semibold">
        {label}
      </p>
      <ul className="flex flex-wrap gap-2">{children}</ul>
    </nav>
  );
}

function Choice({
  slug,
  current,
  inStock,
  soldOut,
  children,
}: {
  slug: string;
  current: boolean;
  inStock: boolean;
  soldOut: string;
  children: React.ReactNode;
}) {
  return (
    <li>
      <Link
        href={productHref(slug)}
        scroll={false}
        aria-current={current ? "true" : undefined}
        className={`text-small inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border px-4 font-medium ${
          current
            ? "border-primary bg-primary text-primary-foreground hover:bg-primary-hover"
            : "border-input hover:border-foreground hover:bg-accent"
        } ${inStock || current ? "" : "text-muted-foreground border-dashed line-through"}`}
      >
        {children}
        {inStock ? null : <span className="sr-only"> ({soldOut})</span>}
      </Link>
    </li>
  );
}
