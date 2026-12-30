import { useLocale, useTranslations } from "next-intl";
import { giftAmount } from "@/domain/gift-variants";
import type { GiftYield, Points } from "@/domain/gift-yield";
import type { Locale } from "@/i18n/locales";
import { textIn } from "@/i18n/text";

/** "1,000 VP"; "≈ 1,000 Robux", because Roblox's prices decide. */
export const pointsText = ({ amount, unit }: Points, locale: Locale): string =>
  `${unit === "Robux" ? "≈ " : ""}${giftAmount(amount, unit, locale)}`;

/** What the card gives in the game, above the choices. Nothing for a card that gives money, or that nobody filled in. */
export function GiftYieldBox({ gives }: { gives: GiftYield }) {
  const t = useTranslations("GiftCards.gives");
  const locale = useLocale() as Locale;
  const strong = (chunks: React.ReactNode) => (
    <strong className="text-foreground font-semibold">{chunks}</strong>
  );
  const [first, second] = gives.points;
  if (first)
    return (
      <div className="flex flex-col gap-1" data-testid="gift-gives">
        <p>
          {t.rich(second ? "either" : first.unit === "Robux" ? "about" : "one", {
            b: strong,
            points: () => <bdi dir="ltr">{giftAmount(first.amount, first.unit, locale)}</bdi>,
            other: () =>
              second ? <bdi dir="ltr">{giftAmount(second.amount, second.unit, locale)}</bdi> : null,
          })}
        </p>
        {first.unit === "Robux" ? (
          <p className="text-small text-muted-foreground">{t("roblox")}</p>
        ) : null}
      </div>
    );
  if (gives.byRegion.length === 0) return null;
  return (
    <div className="flex flex-col gap-2" data-testid="gift-gives">
      <table className="text-small w-full max-w-sm">
        <caption className="pb-1 text-start font-semibold">{t("byRegion")}</caption>
        <tbody className="divide-border divide-y">
          {gives.byRegion.map((r) => (
            <tr key={r.region}>
              <th scope="row" className="text-muted-foreground py-2 text-start font-normal">
                {textIn(r.label, locale)}
              </th>
              <td className="py-2 text-end font-semibold">
                <bdi dir="ltr">{pointsText({ amount: r.amount, unit: "Robux" }, locale)}</bdi>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-small text-muted-foreground">{t("robloxGlobal")}</p>
    </div>
  );
}
