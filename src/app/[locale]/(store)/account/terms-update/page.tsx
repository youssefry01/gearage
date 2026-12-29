import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { accountRoutes, routes } from "@/config/routes";
import { safeNextPath } from "@/domain/auth";
import { requireSession } from "@/features/account/require-session";
import { AcceptTermsForm } from "@/features/content/forms";
import { Markdown } from "@/features/content/markdown";
import { Link, redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getPublicLegal, LEGAL_PATHS, pendingAcceptance } from "@/server/services/legal.service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };
type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string | string[] }>;
};

/** Shown to a signed-in person when an important change to the terms or the privacy policy has come into force. */
export default async function TermsUpdatePage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const session = await requireSession(locale, accountRoutes.termsUpdate);
  const raw = (await searchParams).next;
  const next = safeNextPath(typeof raw === "string" ? raw : null, routes.account);
  const pending = await pendingAcceptance(session.user.id);
  if (pending.length === 0) return redirect({ href: next, locale });
  const t = await getTranslations({ locale, namespace: "Legal" });
  const r = await getTranslations({ locale, namespace: "Routes" });
  const inline = "inline-link text-link hover:text-link-hover underline underline-offset-4";
  const docs = await Promise.all(
    pending.map(async (type) => ({ type, doc: await getPublicLegal(type, locale) })),
  );
  return (
    <main
      id="main"
      className="px-gutter mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 py-10 sm:py-14"
    >
      <header className="flex flex-col gap-2">
        <h1 className="text-title font-semibold text-balance">{t("updateTitle")}</h1>
        <p className="text-muted-foreground">{t("updateBody")}</p>
      </header>
      {docs.map(({ type, doc }) => (
        <section
          key={type}
          className="border-border bg-card rounded-panel flex flex-col gap-3 border p-5"
        >
          <h2 className="text-heading font-semibold">
            {r(type === "TERMS" ? "terms" : "privacy")}
          </h2>
          <p>{doc.summary}</p>
          <details>
            <summary className="text-link hover:text-link-hover min-h-11 content-center font-semibold">
              {t("read")}
            </summary>
            <Markdown source={doc.body} />
          </details>
          <Link
            href={LEGAL_PATHS[type]}
            className="text-link hover:text-link-hover inline-flex min-h-11 w-fit items-center underline underline-offset-4"
          >
            {t("openPage")}
          </Link>
        </section>
      ))}
      <AcceptTermsForm next={next} />
      <p className="text-small text-muted-foreground">
        {t.rich("refuse", {
          orders: (text) => (
            <Link href={accountRoutes.orders} className={inline}>
              {text}
            </Link>
          ),
          data: (text) => (
            <Link href={accountRoutes.data} className={inline}>
              {text}
            </Link>
          ),
        })}
      </p>
    </main>
  );
}
