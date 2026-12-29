import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { routes } from "@/config/routes";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { BadgeCheck, Boxes, RotateCcw, ShieldCheck } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "About" });
  return pageMetadata(locale, { path: routes.about, title: t("title"), description: t("lead") });
}

export default async function AboutPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "About" });
  const crumbs = await getTranslations({ locale, namespace: "Breadcrumb" });
  const points = [
    ["fit", Boxes],
    ["specs", BadgeCheck],
    ["returns", RotateCcw],
    ["privacy", ShieldCheck],
  ] as const;
  return (
    <main
      id="main"
      className="max-w-page px-gutter mx-auto flex w-full flex-1 flex-col gap-10 py-8 sm:py-12"
    >
      <Breadcrumbs
        items={[{ label: crumbs("home"), href: "/" }, { label: t("title") }]}
        currentPath={routes.about}
      />
      <header className="flex max-w-3xl flex-col gap-4">
        <h1 className="text-display tracking-display font-bold text-balance">{t("heading")}</h1>
        <p className="text-muted-foreground text-lg">{t("lead")}</p>
      </header>
      <ul className="grid gap-px overflow-hidden sm:grid-cols-2">
        {points.map(([key, Icon]) => (
          <li key={key} className="border-border flex flex-col gap-2 border-t py-6 sm:pe-8">
            <Icon aria-hidden className="text-link size-7" />
            <h2 className="text-heading font-semibold">{t(`points.${key}.title`)}</h2>
            <p className="text-muted-foreground max-w-prose">{t(`points.${key}.body`)}</p>
          </li>
        ))}
      </ul>
      <section
        id="pictures"
        aria-labelledby="pictures-heading"
        className="border-border flex max-w-prose flex-col gap-2 border-t pt-6"
      >
        <h2 id="pictures-heading" className="text-heading font-semibold">
          {t("pictures.title")}
        </h2>
        <p className="text-muted-foreground">{t("pictures.body")}</p>
        <p lang="en" dir="ltr" translate="no" className="text-small text-start">
          Database Right data-sheet 2026 Icecat. All rights reserved.
        </p>
        <p className="text-muted-foreground">{t("pictures.warranty")}</p>
        <a
          href="https://iceclog.com/open-content-license/"
          rel="noopener noreferrer"
          className="text-link hover:text-link-hover inline-flex min-h-11 items-center self-start underline underline-offset-4"
        >
          {t("pictures.license")}
        </a>
      </section>
      <div className="flex flex-wrap gap-3">
        <Link href={routes.builder} className={buttonStyles()}>
          {t("build")}
        </Link>
        <Link href={routes.contact} className={buttonStyles({ variant: "secondary" })}>
          {t("contact")}
        </Link>
      </div>
    </main>
  );
}
