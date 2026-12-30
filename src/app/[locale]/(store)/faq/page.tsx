import { columnIn } from "@/i18n/text";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { routes } from "@/config/routes";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { ChevronDown } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { parseMarkdown } from "@/domain/markdown";
import { FAQ_TOPICS } from "@/domain/store-content";
import { Markdown } from "@/features/content/markdown";
import { Link } from "@/i18n/navigation";
import { serializeJsonLd } from "@/lib/json-ld";
import { listPublicFaq } from "@/server/services/content.service";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Faq" });
  return pageMetadata(locale, { path: routes.faq, title: t("title"), description: t("intro") });
}

const plain = (md: string) =>
  parseMarkdown(md)
    .flatMap((b) =>
      b.kind === "heading"
        ? [b.text]
        : b.kind === "paragraph"
          ? [b.content.map((c) => c.text).join("")]
          : b.items.map((i) => i.map((c) => c.text).join("")),
    )
    .join(" ");

export default async function FaqPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const list = await listPublicFaq();
  const t = await getTranslations({ locale, namespace: "Faq" });
  const crumbs = await getTranslations({ locale, namespace: "Breadcrumb" });
  const q = (f: (typeof list)[number]) => columnIn(f, "question", locale);
  const a = (f: (typeof list)[number]) => columnIn(f, "answer", locale);
  return (
    <main
      id="main"
      className="max-w-page px-gutter mx-auto flex w-full flex-1 flex-col gap-8 py-8 sm:py-12"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: list.map((f) => ({
              "@type": "Question",
              name: q(f),
              acceptedAnswer: { "@type": "Answer", text: plain(a(f)) },
            })),
          }),
        }}
      />
      <Breadcrumbs
        items={[{ label: crumbs("home"), href: "/" }, { label: t("title") }]}
        currentPath={routes.faq}
      />
      <header className="flex max-w-prose flex-col gap-2">
        <h1 className="text-title font-semibold text-balance">{t("title")}</h1>
        <p className="text-muted-foreground">{t("intro")}</p>
      </header>
      <div className="grid gap-10 lg:grid-cols-2">
        {FAQ_TOPICS.filter((x) => list.some((f) => f.topic === x)).map((topic) => (
          <section key={topic} aria-labelledby={`faq-${topic}`} className="flex flex-col gap-2">
            <h2 id={`faq-${topic}`} className="text-heading font-semibold">
              {t(`topics.${topic}`)}
            </h2>
            <div className="border-border divide-border divide-y border-y">
              {list
                .filter((f) => f.topic === topic)
                .map((f) => (
                  <details key={f.id} className="group">
                    <summary className="hover:text-link flex min-h-14 list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                      {q(f)}
                      <ChevronDown
                        aria-hidden
                        className="text-muted-foreground duration-base size-5 shrink-0 transition-transform group-open:rotate-180"
                      />
                    </summary>
                    <div className="text-muted-foreground max-w-prose pb-5">
                      <Markdown source={a(f)} />
                    </div>
                  </details>
                ))}
            </div>
          </section>
        ))}
      </div>
      <p className="flex flex-wrap items-center gap-4">
        {t("more")}{" "}
        <Link href={routes.contact} className={buttonStyles({ variant: "secondary" })}>
          {t("contact")}
        </Link>
      </p>
    </main>
  );
}
