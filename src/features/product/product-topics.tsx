import { textIn } from "@/i18n/text";
import { useLocale, useTranslations } from "next-intl";
import { categoryHref } from "@/domain/category-tree";
import type { ProductTopic } from "@/domain/product-topics";
import type { Locale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import { SpecValue } from "./specs-table";

/** What this product has in common with others, each a link to them (ADR 0056). */
export function ProductTopics({ topics }: { topics: readonly ProductTopic[] }) {
  const t = useTranslations("Product");
  const locale = useLocale() as Locale;
  if (topics.length === 0) return null;
  return (
    <nav aria-labelledby="topics-heading" className="flex max-w-xl flex-col gap-2.5">
      <h2 id="topics-heading" className="text-small font-medium">
        {t("topicsTitle")}
      </h2>
      <ul className="flex flex-wrap gap-2" data-testid="product-topics">
        {topics.map((topic) => (
          <li key={topic.path + topic.query}>
            <Link
              href={`${categoryHref(topic.path)}${topic.query}`}
              // Filtered lists are not for search engines (ADR 0016).
              rel="nofollow"
              prefetch={false}
              className="bg-secondary text-secondary-foreground hover:bg-accent hover:text-accent-foreground duration-fast text-small inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 transition-colors"
            >
              {topic.label ? (
                <span className="text-muted-foreground">{textIn(topic.label, locale)}</span>
              ) : null}{" "}
              <span className="font-medium">
                <SpecValue display={topic.value} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
