import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { buttonStyles } from "@/components/ui/button";
import { accountRoutes, routes } from "@/config/routes";
import { accountMetadata } from "@/features/account/account-metadata";
import { Link, redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getSession } from "@/server/auth/session";

/** Reads the session cookie, so it is never prerendered or cached (ADR 0024). */
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return hasLocale(routing.locales, locale)
    ? accountMetadata(locale, "wishlist", routes.wishlist)
    : {};
}

/**
 * The address the header's heart links to. Someone who is signed in goes straight to their list in the account area; a
 * visitor gets a plain 200 page (never a redirect: every header link must resolve, and the shell test checks it) that says
 * the list needs an account and leads to sign-in, then to the list.
 */
export default async function WishlistEntry({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  if (await getSession()) return redirect({ href: accountRoutes.wishlist, locale });
  const t = await getTranslations({ locale, namespace: "Wishlist" });
  return (
    <main
      id="main"
      className="max-w-page px-gutter mx-auto flex w-full flex-1 flex-col items-start gap-4 py-10 sm:py-16"
    >
      <h1 className="text-title font-semibold text-balance">{t("title")}</h1>
      <p className="text-muted-foreground">{t("intro")}</p>
      <p>{t("signInHint")}</p>
      <div className="flex flex-wrap gap-3">
        <Link
          href={`${routes.login}?next=${encodeURIComponent(accountRoutes.wishlist)}`}
          className={buttonStyles({ variant: "primary" })}
        >
          {t("signIn")}
        </Link>
        <Link href={routes.search} className={buttonStyles({ variant: "secondary" })}>
          {t("browse")}
        </Link>
      </div>
    </main>
  );
}
