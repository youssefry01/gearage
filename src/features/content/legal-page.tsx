import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { routes, type TitledRouteKey } from "@/config/routes";
import { parseMarkdown } from "@/domain/markdown";
import type { LegalType } from "@/domain/store-content";
import { routing } from "@/i18n/routing";
import { formatDate } from "@/lib/format-datetime";
import { clip, pageMetadata } from "@/lib/seo";
import { getPublicLegal } from "@/server/services/legal.service";
import { Markdown } from "./markdown";

const ROUTE: Record<LegalType, TitledRouteKey> = {
  TERMS: "terms",
  PRIVACY: "privacy",
  COOKIES: "cookies",
  RETURNS: "returns",
  SHIPPING: "shipping",
  WARRANTY: "warranty",
};
type Props = { params: Promise<{ locale: string }> };

export const legalMetadata =
  (type: LegalType) =>
  async ({ params }: Props): Promise<Metadata> => {
    const { locale } = await params;
    if (!hasLocale(routing.locales, locale)) return {};
    const t = await getTranslations({ locale, namespace: "Routes" });
    // The text's own first words say best what is on the page.
    const first = parseMarkdown((await getPublicLegal(type, locale)).body).find(
      (b) => b.kind === "paragraph",
    );
    return pageMetadata(locale, {
      path: routes[ROUTE[type]],
      title: t(ROUTE[type]),
      description: first && clip(first.content.map((part) => part.text).join("")),
    });
  };

/** One legal text: the version in force, a table of contents, and a note about a version that is coming. */
export async function LegalPage({ type, params }: Props & { type: LegalType }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const doc = await getPublicLegal(type, locale);
  const t = await getTranslations({ locale, namespace: "Legal" });
  const r = await getTranslations({ locale, namespace: "Routes" });
  const crumbs = await getTranslations({ locale, namespace: "Breadcrumb" });
  const headings = parseMarkdown(doc.body).flatMap((b) =>
    b.kind === "heading" && b.level === 2 ? [b] : [],
  );
  return (
    <main
      id="main"
      className="max-w-page px-gutter mx-auto flex w-full flex-1 flex-col gap-6 py-8 sm:py-12"
    >
      <Breadcrumbs
        items={[{ label: crumbs("home"), href: "/" }, { label: r(ROUTE[type]) }]}
        currentPath={routes[ROUTE[type]]}
      />
      <header className="flex max-w-prose flex-col gap-2">
        <h1 className="text-title font-semibold text-balance">{r(ROUTE[type])}</h1>
        {doc.draft ? null : (
          <p className="text-small text-muted-foreground">
            {t("version", { version: doc.version!, date: formatDate(doc.effectiveAt!, locale) })}
          </p>
        )}
      </header>
      {doc.draft ? (
        <p
          role="note"
          className="border-warning text-warning rounded-control max-w-prose border p-3 font-medium"
          data-testid="legal-draft-note"
        >
          {t("draft")}
        </p>
      ) : null}
      {doc.next ? (
        <details className="border-link rounded-control max-w-prose border p-4">
          <summary className="hover:text-link-hover min-h-11 content-center font-semibold">
            {t("coming", { date: formatDate(doc.next.effectiveAt, locale) })}
          </summary>
          <p className="py-2">{doc.next.summary}</p>
          <Markdown source={doc.next.body} />
        </details>
      ) : null}
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,65ch)_16rem] lg:justify-between">
        <article>
          {doc.summary ? (
            <p className="text-muted-foreground pb-4">
              {t("changed")} {doc.summary}
            </p>
          ) : null}
          <Markdown source={doc.body} />
        </article>
        <nav
          aria-label={t("contents")}
          className="border-border order-first border-s-2 ps-4 lg:sticky lg:top-[calc(var(--header-sticky-h)+1rem)] lg:order-none [@media(max-height:32rem)]:static"
        >
          <p className="text-small font-semibold">{t("contents")}</p>
          <ol>
            {headings.map((h) => (
              <li key={h.id}>
                <a
                  href={`#${h.id}`}
                  className="text-muted-foreground hover:text-foreground flex min-h-11 items-center"
                >
                  {h.text}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </main>
  );
}
