import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { accountRoutes } from "@/config/routes";
import { accountMetadata } from "@/features/account/account-metadata";
import { DocumentPage } from "@/features/orders/document-page";
import { routing } from "@/i18n/routing";

/** Per-visitor page: it reads the session cookie, so it is never prerendered or cached (ADR 0024). */
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string; orderId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  // No order id in anything that can be shared or logged.
  return hasLocale(routing.locales, locale)
    ? accountMetadata(locale, "invoice", accountRoutes.orders)
    : {};
}

export default async function InvoicePage({ params }: Props) {
  const { locale, orderId } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return <DocumentPage locale={locale} orderId={orderId} />;
}
