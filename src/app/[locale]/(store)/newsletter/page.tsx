import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { NewsletterLink } from "@/features/content/forms";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Newsletter" });
  return {
    ...pageMetadata(locale, { path: "/newsletter", title: t("pageTitle") }),
    robots: { index: false, follow: true },
  };
}

export default async function NewsletterPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Newsletter" });
  return (
    <main
      id="main"
      className="max-w-page px-gutter mx-auto flex w-full flex-1 flex-col gap-6 py-10 sm:py-16"
    >
      <h1 className="text-title font-semibold">{t("pageTitle")}</h1>
      <NewsletterLink />
    </main>
  );
}
