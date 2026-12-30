import { textIn } from "@/i18n/text";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { accountRoutes } from "@/config/routes";
import { accountMetadata } from "@/features/account/account-metadata";
import { AccountShell } from "@/features/account/account-shell";
import { requireSession } from "@/features/account/require-session";
import { ReturnForm } from "@/features/orders/return-form";
import { Link, redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { isAppError } from "@/lib/errors";
import { getReturnView } from "@/server/services/return.service";

/** Per-visitor page (ADR 0024). */
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string; orderId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return hasLocale(routing.locales, locale)
    ? accountMetadata(locale, "orderDetail", accountRoutes.orders)
    : {};
}

/** The return request form. Owner-only; an order with nothing left to return goes back to its own page. */
export default async function ReturnPage({ params }: Props) {
  const { locale, orderId } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const session = await requireSession(locale, accountRoutes.orderReturn(orderId));
  const view = await getReturnView(session.user.id, orderId).catch((e: unknown) => {
    if (isAppError(e) && e.code === "NOT_FOUND") return null;
    throw e;
  });
  if (!view) notFound();
  if (view.reasons.length === 0) redirect({ href: accountRoutes.order(orderId), locale });
  const t = await getTranslations({ locale, namespace: "Account.returns" });
  const pick = (en: string, ar: string) => textIn({ en, ar }, locale);

  const lines = view.lines.map((line) => {
    const item = view.ledger.items.find((i) => i.id === line.itemId)!;
    return {
      ...line,
      title: pick(item.titleEn, item.titleAr),
      partTitles: Object.fromEntries(
        item.components.map((c) => [c.id, pick(c.titleEn, c.titleAr)]),
      ),
    };
  });

  return (
    <AccountShell
      locale={locale}
      current="orders"
      title={t("title", { number: view.ledger.order.number })}
      intro={t("intro")}
    >
      <Link
        href={accountRoutes.order(orderId)}
        className="text-link hover:text-link-hover inline-flex min-h-11 min-w-11 items-center gap-2 self-start underline underline-offset-4 rtl:[&>svg]:-scale-x-100"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t("back")}
      </Link>
      <div className="border-border bg-card rounded-panel border p-4 sm:p-6">
        <ReturnForm
          orderId={orderId}
          locale={locale}
          reasons={view.reasons}
          lines={lines}
          shippingFee={view.ledger.order.shippingFee}
        />
      </div>
    </AccountShell>
  );
}
