import { useLocale, useTranslations } from "next-intl";
import { productHref } from "@/domain/catalog";
import type { PublicQuestion } from "@/domain/questions";
import { routes } from "@/config/routes";
import type { Locale } from "@/i18n/locales";
import { formatDate } from "@/lib/format-datetime";
import { AskForm } from "./ask-form";

/** What other shoppers asked about this product and what the store answered, and a place to ask (ADR 0061). */
export function QuestionsSection({
  productId,
  slug,
  questions,
}: {
  productId: string;
  slug: string;
  questions: readonly PublicQuestion[];
}) {
  const t = useTranslations("Questions");
  const locale = useLocale() as Locale;
  return (
    <section
      aria-labelledby="questions-heading"
      className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-start lg:gap-14"
      data-testid="questions"
    >
      <h2 id="questions-heading" className="sr-only">
        {t("title")}
      </h2>
      {questions.length === 0 ? (
        <p className="text-muted-foreground" data-testid="questions-empty">
          {t("none")}
        </p>
      ) : (
        <ul className="divide-border flex flex-col divide-y" data-testid="question-list">
          {questions.map((q) => (
            <li key={q.id} className="flex flex-col gap-2 py-6 first:pt-0 last:pb-0">
              {/* `bdi` orders the words by their own language; the side they stand on is the page's. */}
              <h3 className="font-semibold break-words">
                <bdi>{q.question}</bdi>
              </h3>
              <p className="max-w-prose break-words whitespace-pre-line">
                <bdi>{q.answer}</bdi>
              </p>
              <p className="text-small text-muted-foreground">
                {t("askedBy", { name: q.asker })} ·{" "}
                <time dateTime={q.answeredAt}>
                  {t("answeredOn", { date: formatDate(new Date(q.answeredAt), locale) })}
                </time>
              </p>
            </li>
          ))}
        </ul>
      )}
      <AskForm
        productId={productId}
        loginHref={`${routes.login}?next=${encodeURIComponent(`${productHref(slug)}#questions`)}`}
      />
    </section>
  );
}
