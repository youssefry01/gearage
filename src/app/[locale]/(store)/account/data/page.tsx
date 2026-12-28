import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { accountRoutes } from "@/config/routes";
import { accountMetadata } from "@/features/account/account-metadata";
import { AccountShell } from "@/features/account/account-shell";
import { DeleteAccountForm, ExportForm } from "@/features/account/data-forms";
import { requireSession } from "@/features/account/require-session";
import { routing } from "@/i18n/routing";
import { getDeletionBlockers } from "@/server/services/account-data.service";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return hasLocale(routing.locales, locale)
    ? accountMetadata(locale, "data", accountRoutes.data)
    : {};
}

export default async function YourDataPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const session = await requireSession(locale, accountRoutes.data);
  const [t, blockers] = await Promise.all([
    getTranslations({ locale, namespace: "Account.data" }),
    getDeletionBlockers(session.user.id),
  ]);

  const card = "border-border bg-card rounded-panel flex flex-col gap-4 border p-5 sm:p-6";
  return (
    <AccountShell locale={locale} current="data" title={t("title")} intro={t("intro")}>
      <section aria-labelledby="export-heading" className={card}>
        <h2 id="export-heading" className="text-heading font-semibold text-balance">
          {t("exportHeading")}
        </h2>
        <p className="text-small text-muted-foreground">{t("exportBody")}</p>
        <ExportForm />
      </section>

      <section aria-labelledby="delete-heading" className={card}>
        <h2 id="delete-heading" className="text-heading font-semibold text-balance">
          {t("deleteHeading")}
        </h2>
        <p>{t("deleteBody")}</p>
        <p className="text-small text-muted-foreground">{t("deleteKept")}</p>
        <p className="text-small text-muted-foreground">{t("deleteReturns")}</p>
        {blockers.length > 0 ? (
          <div
            className="border-border rounded-control flex flex-col gap-2 border p-4"
            data-testid="delete-blocked"
          >
            <h3 className="font-semibold">{t("blockedHeading")}</h3>
            <ul className="list-disc ps-6">
              {blockers.map((b) => (
                <li key={b}>{t(b)}</li>
              ))}
            </ul>
          </div>
        ) : (
          <DeleteAccountForm />
        )}
      </section>
    </AccountShell>
  );
}
