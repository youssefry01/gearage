import { columnIn } from "@/i18n/text";
import { ArrowLeft } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { buttonStyles } from "@/components/ui/button";
import { storeName } from "@/config/brand";
import { adminRoutes } from "@/config/admin-routes";
import { formatAddressLines } from "@/domain/address";
import { toLocalMobile } from "@/domain/auth";
import { deliveryOf } from "@/domain/delivery-address";
import { formatPrice } from "@/domain/money";
import { requireStaff } from "@/features/admin/require-staff";
import { InvoiceDocument } from "@/features/orders/invoice-document";
import { PrintButton } from "@/features/orders/print-button";
import { Link } from "@/i18n/navigation";
import { formatDate } from "@/lib/format-datetime";
import { getAdminOrder } from "@/server/services/admin-order.service";
import { getDocumentsForStaff } from "@/server/services/invoice.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string; number: string }> };

/** The invoice once the order is delivered; before that, a packing slip to put in the box. */
export default async function PrintOrderPage({ params }: Props) {
  const { locale: raw, number } = await params;
  const { locale } = await requireStaff(raw, "orders", adminRoutes.orderPrint(Number(number) || 0));
  const o = await getAdminOrder(Number(number));
  if (!o) notFound();
  const documents = await getDocumentsForStaff(o.id);
  const [t, i, a, m, c] = await Promise.all([
    getTranslations({ locale, namespace: "Admin.order" }),
    getTranslations({ locale, namespace: "Admin.slip" }),
    getTranslations({ locale, namespace: "Account.addresses" }),
    getTranslations({ locale, namespace: "Admin.method" }),
    getTranslations({ locale, namespace: "Admin.common" }),
  ]);
  const title = (p: { titleEn: string; titleAr: string }) => columnIn(p, "title", locale);
  // Null for gift cards: they go nowhere.
  const to = deliveryOf(o);
  const address = to
    ? formatAddressLines(to, locale, {
        floor: a("floorWord"),
        apartment: a("apartmentWord"),
        landmark: a("landmarkWord"),
      })
    : [];
  const cash = o.paymentMethod === "COD" && o.paymentStatus === "UNPAID";
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3" data-print="hide">
        <Link href={adminRoutes.order(o.number)} className={buttonStyles({ variant: "ghost" })}>
          <ArrowLeft aria-hidden className="size-4 rtl:-scale-x-100" />
          {c("back")}
        </Link>
        <PrintButton label={t(documents ? "print" : "packingSlip")} />
      </div>
      <h1 className="sr-only">{t("title", { number: o.number })}</h1>
      {documents ? (
        <InvoiceDocument documents={documents} locale={locale} asOf={new Date()} />
      ) : (
        <article
          data-print-document
          className="border-border bg-card rounded-panel flex flex-col gap-6 border p-6 print:border-0 print:p-0"
        >
          <header className="border-border flex flex-wrap items-start justify-between gap-4 border-b pb-4">
            <div>
              <p className="text-heading font-semibold" translate="no">
                {storeName(locale)}
              </p>
              <p>{i("title")}</p>
            </div>
            <div className="text-end">
              <p className="text-heading font-semibold tabular-nums">{o.number}</p>
              <p>{formatDate(o.placedAt, locale)}</p>
            </div>
          </header>
          {to ? (
            <section>
              <h2 className="font-semibold">{t("deliverTo")}</h2>
              <p className="text-lg font-bold">
                <bdi>{to.name}</bdi>
              </p>
              <p>
                <bdi dir="ltr">{toLocalMobile(to.phone)}</bdi>
              </p>
              {address.map((l) => (
                <p key={l}>
                  <bdi>{l}</bdi>
                </p>
              ))}
            </section>
          ) : null}
          <table className="w-full">
            <thead className="border-border border-b">
              <tr>
                <th scope="col" className="w-10 py-2">
                  <span className="sr-only">{i("picked")}</span>
                </th>
                <th scope="col" className="py-2 text-start">
                  {t("items")}
                </th>
                <th scope="col" className="py-2 text-end">
                  {i("quantity")}
                </th>
              </tr>
            </thead>
            <tbody>
              {o.items.flatMap((l) =>
                l.components.map((p) => (
                  <tr key={p.id} className="border-border border-b align-top">
                    <td className="py-3">
                      <span aria-hidden className="border-input block size-5 border" />
                    </td>
                    <th scope="row" className="py-2 text-start font-normal">
                      <bdi>{title(p)}</bdi>
                      {l.type === "BUNDLE" ? (
                        <span className="text-small text-muted-foreground block">
                          <bdi>{title(l)}</bdi>
                        </span>
                      ) : null}
                      <bdi
                        dir="ltr"
                        translate="no"
                        className="text-small text-muted-foreground block"
                      >
                        {p.sku}
                      </bdi>
                    </th>
                    <td className="py-2 text-end text-lg font-bold tabular-nums">{p.quantity}</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
          <p className="text-lg font-bold">
            {cash
              ? i("collect", { amount: formatPrice(o.total, locale) })
              : i("paid", { method: m(o.paymentMethod) })}
          </p>
        </article>
      )}
    </>
  );
}
