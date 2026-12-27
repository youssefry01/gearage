import { ArrowLeft } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { accountRoutes } from "@/config/routes";
import { documentNumber } from "@/domain/invoice";
import { AccountShell } from "@/features/account/account-shell";
import { requireSession } from "@/features/account/require-session";
import { InvoiceDocument } from "@/features/orders/invoice-document";
import { PrintButton } from "@/features/orders/print-button";
import { Link, redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import { isAppError } from "@/lib/errors";
import { getDocuments } from "@/server/services/invoice.service";

/**
 * The body of the invoice page and the credit-note page: owner only, and an order that was not delivered goes back to
 * its order page. `returnNumber` picks a credit note; without it the invoice is shown.
 */
export async function DocumentPage({
  locale,
  orderId,
  returnNumber,
}: {
  locale: Locale;
  orderId: string;
  returnNumber?: number;
}) {
  const path =
    returnNumber === undefined
      ? accountRoutes.invoice(orderId)
      : accountRoutes.creditNote(orderId, returnNumber);
  const session = await requireSession(locale, path);
  const documents = await getDocuments(session.user.id, orderId).catch((e: unknown) => {
    if (isAppError(e) && e.code === "NOT_FOUND") notFound();
    throw e;
  });
  if (!documents) return redirect({ href: accountRoutes.order(orderId), locale });
  const note = documents.creditNotes.find((c) => c.returnNumber === returnNumber);
  if (returnNumber !== undefined && !note) notFound();

  const t = await getTranslations({ locale, namespace: "Invoice" });
  const title = note
    ? `${t("creditTitle")} ${documentNumber("CN", note.number)}`
    : `${t("title")} ${documentNumber("INV", documents.invoice.number)}`;

  return (
    <AccountShell locale={locale} current="orders" title={title}>
      <div className="flex flex-wrap items-center justify-between gap-3" data-print="hide">
        <Link
          href={accountRoutes.order(orderId)}
          className="text-link hover:text-link-hover inline-flex min-h-11 min-w-11 items-center gap-2 underline underline-offset-4 rtl:[&>svg]:-scale-x-100"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {t("back")}
        </Link>
        <PrintButton label={t("print")} />
      </div>
      <p className="text-small text-muted-foreground" data-print="hide">
        {t("printHint")}
      </p>
      <InvoiceDocument documents={documents} note={note} locale={locale} asOf={new Date()} />
    </AccountShell>
  );
}
