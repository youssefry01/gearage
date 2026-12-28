import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { accountRoutes } from "@/config/routes";
import { accountMetadata } from "@/features/account/account-metadata";
import { DocumentPage } from "@/features/orders/document-page";
import { routing } from "@/i18n/routing";

/** Per-visitor page: it reads the session cookie, so it is never prerendered or cached (ADR 0024). */
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string; orderId: string; returnNumber: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return hasLocale(routing.locales, locale)
    ? accountMetadata(locale, "creditNote", accountRoutes.orders)
    : {};
}

export default async function CreditNotePage({ params }: Props) {
  const { locale, orderId, returnNumber } = await params;
  if (!hasLocale(routing.locales, locale) || !/^[1-9]\d{0,8}$/.test(returnNumber)) notFound();
  return <DocumentPage locale={locale} orderId={orderId} returnNumber={Number(returnNumber)} />;
}
