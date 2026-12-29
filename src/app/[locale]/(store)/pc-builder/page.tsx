import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { routes } from "@/config/routes";
import { parseBuild } from "@/domain/pc-build";
import { Builder } from "@/features/builder/builder";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { getBuild } from "@/server/services/builder.service";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** The clean address is the canonical one, so shared builds are not indexed as separate pages. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Builder" });
  return pageMetadata(locale, { path: routes.builder, title: t("title"), description: t("intro") });
}

export default async function PcBuilderPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const { parts, missing } = await getBuild(parseBuild(await searchParams));
  const t = await getTranslations({ locale, namespace: "Builder" });
  const crumbs = await getTranslations({ locale, namespace: "Breadcrumb" });
  return (
    <main
      id="main"
      className="max-w-page px-gutter mx-auto flex w-full flex-1 flex-col gap-6 py-8 sm:py-12"
    >
      <Breadcrumbs
        items={[{ label: crumbs("home"), href: "/" }, { label: t("title") }]}
        currentPath={routes.builder}
      />
      <header className="flex max-w-prose flex-col gap-2">
        <h1 className="text-title font-semibold text-balance">{t("title")}</h1>
        <p className="text-muted-foreground">{t("intro")}</p>
      </header>
      <Builder initial={parts} missing={missing} />
    </main>
  );
}
