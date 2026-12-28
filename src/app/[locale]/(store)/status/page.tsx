import type { Metadata } from "next";
import { hasLocale, useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { routes } from "@/config/routes";
import { StatusBoard } from "@/features/status/status-board";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "StatusPage" });
  return {
    title: t("title"),
    // A live reading, not content: a cached copy in a search result would be wrong the moment it was made.
    robots: { index: false, follow: true },
    ...pageMetadata(locale, {
      path: routes.status,
      title: t("title"),
      description: t("metaDescription"),
    }),
  };
}

/**
 * The public status page (M7b, ADR 0038). A static, localized shell: it holds no data and touches no database at build
 * or render time. The live board reads the cached, rate-limited `/api/status` in the browser.
 */
function Page() {
  const t = useTranslations("StatusPage");
  const crumbs = useTranslations("Breadcrumb");
  return (
    <main
      id="main"
      className="max-w-page px-gutter mx-auto flex w-full flex-1 flex-col gap-6 py-6 sm:py-8"
      data-testid="status-page"
    >
      <Breadcrumbs
        items={[{ label: crumbs("home"), href: "/" }, { label: t("title") }]}
        currentPath={routes.status}
      />
      <div className="flex max-w-3xl flex-col gap-2">
        <h1 className="text-title font-bold">{t("title")}</h1>
        <p className="text-muted-foreground">{t("intro")}</p>
      </div>
      <div className="max-w-3xl">
        <StatusBoard />
        <noscript>
          <p className="text-muted-foreground">{t("noscript")}</p>
        </noscript>
      </div>
    </main>
  );
}

export default async function StatusPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return <Page />;
}
