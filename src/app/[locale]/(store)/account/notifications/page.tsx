import { textIn } from "@/i18n/text";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { accountRoutes } from "@/config/routes";
import { accountMetadata } from "@/features/account/account-metadata";
import { AccountShell } from "@/features/account/account-shell";
import { NotificationsForm } from "@/features/account/notifications-form";
import { requireAcceptedTerms, requireSession } from "@/features/account/require-session";
import { routing } from "@/i18n/routing";
import { ALERT_RETENTION_DAYS } from "@/domain/wishlist";
import { AlertsList } from "@/features/wishlist/alerts-list";
import type { Locale } from "@/i18n/locales";
import { formatDate, formatDateTime } from "@/lib/format-datetime";
import { getNotificationSettings } from "@/server/services/account.service";
import { listAlertsFor } from "@/server/services/stock-alert.service";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return hasLocale(routing.locales, locale)
    ? accountMetadata(locale, "notifications", accountRoutes.notifications)
    : {};
}

export default async function NotificationsPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const session = await requireSession(locale, accountRoutes.notifications);
  await requireAcceptedTerms(locale, session, accountRoutes.notifications);
  const [settings, alerts] = await Promise.all([
    getNotificationSettings(session.user.id),
    listAlertsFor(session.user.id),
  ]);
  const t = await getTranslations({ locale, namespace: "Account.notifications" });

  return (
    <AccountShell locale={locale} current="notifications" title={t("title")} intro={t("intro")}>
      <section
        aria-labelledby="always-heading"
        className="border-border bg-card rounded-panel flex flex-col gap-3 border p-5 sm:p-6"
      >
        <h2 id="always-heading" className="text-lg font-semibold">
          {t("alwaysHeading")}
        </h2>
        <p className="text-muted-foreground">{t("alwaysBody")}</p>
        <ul className="list-disc ps-6">
          <li>{t("alwaysOrders")}</li>
          <li>{t("alwaysSecurity")}</li>
        </ul>
      </section>
      <section
        aria-labelledby="optional-heading"
        className="border-border bg-card rounded-panel flex flex-col gap-4 border p-5 sm:p-6"
      >
        <h2 id="optional-heading" className="text-lg font-semibold">
          {t("optionalHeading")}
        </h2>
        <NotificationsForm initialMarketing={settings.marketing} />
      </section>
      <section
        aria-labelledby="alerts-heading"
        className="border-border bg-card rounded-panel flex flex-col gap-3 border p-5 sm:p-6"
      >
        <h2 id="alerts-heading" className="text-lg font-semibold">
          {t("alertsHeading")}
        </h2>
        <p className="text-muted-foreground">{t("alertsIntro")}</p>
        <AlertsList
          items={alerts.map((a) => ({
            productId: a.productId,
            slug: a.slug,
            title: textIn(a.title, locale as Locale),
            sentLabel: a.notifiedAt ? formatDate(a.notifiedAt, locale as Locale) : null,
          }))}
        />
        {alerts.length > 0 ? (
          <p className="text-small text-muted-foreground">
            {t("alertsRetention", { days: ALERT_RETENTION_DAYS })}
          </p>
        ) : null}
      </section>
      <section
        aria-labelledby="history-heading"
        className="border-border bg-card rounded-panel flex flex-col gap-3 border p-5 sm:p-6"
      >
        <h2 id="history-heading" className="text-lg font-semibold">
          {t("historyHeading")}
        </h2>
        <p className="text-muted-foreground text-small">{t("historyIntro")}</p>
        <ul className="divide-border divide-y" data-testid="consent-history">
          {settings.history.map((entry, i) => (
            <li
              key={i}
              className="flex flex-col gap-0.5 py-2 sm:flex-row sm:justify-between sm:gap-4"
            >
              <span>
                {t(entry.granted ? "historyGranted" : "historyWithdrawn")}
                <span className="text-muted-foreground">
                  {" · "}
                  {t(entry.source === "register" ? "sourceRegister" : "sourceAccount")}
                </span>
              </span>
              <time dateTime={entry.at.toISOString()} className="text-muted-foreground text-small">
                {formatDateTime(entry.at, locale)}
              </time>
            </li>
          ))}
        </ul>
      </section>
    </AccountShell>
  );
}
