import { useLocale, useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { FaqList } from "@/features/content/faq-list";
import type { Locale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import { columnIn } from "@/i18n/text";
import type { ProductFaq } from "@/server/services/content.service";

/** The store's own questions and answers (ADR 0065). Anything else goes to the contact form, where it stays private. */
export function ProductQuestions({ questions }: { questions: ProductFaq }) {
  const t = useTranslations("Product");
  const locale = useLocale() as Locale;
  return (
    <section
      aria-labelledby="questions-heading"
      className="flex max-w-3xl flex-col gap-6"
      data-testid="questions"
    >
      <h2 id="questions-heading" className="sr-only">
        {t("tabQuestions")}
      </h2>
      <FaqList
        items={questions.map((f) => ({
          id: f.id,
          question: columnIn(f, "question", locale),
          answer: columnIn(f, "answer", locale),
        }))}
      />
      <p className="flex flex-wrap items-center gap-x-4 gap-y-3">
        {t("questionsMore")}
        <Link href={routes.contact} className={buttonStyles({ variant: "secondary" })}>
          {t("questionsContact")}
        </Link>
        <Link href={routes.faq} className="text-link underline underline-offset-4">
          {t("questionsAll")}
        </Link>
      </p>
    </section>
  );
}
