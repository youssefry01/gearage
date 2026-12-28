import { getTranslations } from "next-intl/server";
import { Fragment, type ReactNode } from "react";
import { storeName } from "@/config/brand";
import { formatAddressLines } from "@/domain/address";
import { toLocalMobile } from "@/domain/auth";
import { documentNumber } from "@/domain/invoice";
import { formatPrice } from "@/domain/money";
import type { SellerSettings } from "@/domain/store-settings";
import type { Locale } from "@/i18n/locales";
import { formatDate } from "@/lib/format-datetime";
import type { OrderDocuments } from "@/server/services/invoice.service";

type CreditNoteView = OrderDocuments["creditNotes"][number];

/**
 * An invoice (`note` absent) or one credit note, with English AND Arabic labels on the same sheet (M8b-3, ADR 0045).
 * The page language leads; the other follows. Amounts and dates are written once, in the page language.
 */
export async function InvoiceDocument({
  documents,
  note,
  locale,
  asOf,
}: {
  documents: OrderDocuments;
  note?: CreditNoteView;
  locale: Locale;
  asOf: Date;
}) {
  const { order, items, invoice, creditNotes, refunds, credited } = documents;
  const other: Locale = locale === "ar" ? "en" : "ar";
  const [t, t2, ta] = await Promise.all([
    getTranslations({ locale, namespace: "Invoice" }),
    getTranslations({ locale: other, namespace: "Invoice" }),
    getTranslations({ locale, namespace: "Account.addresses" }),
  ]);
  type Key = Parameters<typeof t>[0];

  /** One label in both languages. */
  const both = (key: Key) => (
    <>
      <span lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
        {t(key)}
      </span>
      {" / "}
      <span lang={other} dir={other === "ar" ? "rtl" : "ltr"}>
        {t2(key)}
      </span>
    </>
  );
  /** A value that itself differs by language (a title, the seller's name). */
  const pair = (en: string, ar: string) => {
    const [first, second] = locale === "ar" ? [ar, en] : [en, ar];
    return (
      <>
        <span className="block">
          <bdi>{first || second}</bdi>
        </span>
        {second && second !== first ? (
          <span className="text-small text-muted-foreground block">
            <bdi>{second}</bdi>
          </span>
        ) : null}
      </>
    );
  };
  const money = (n: number) => <bdi className="tabular-nums">{formatPrice(n, locale)}</bdi>;
  const count = new Intl.NumberFormat(locale, { numberingSystem: "latn" });

  const seller: SellerSettings | null = note ? note.seller : invoice.seller;
  // One group per order line, so a bundle is named once above its parts.
  const groups = items
    .map((line) => ({
      line,
      rows: line.components.flatMap((part) => {
        if (!note)
          return [
            {
              part,
              quantity: part.quantity,
              amount: part.allocatedTotal,
              vat: part.vatAmount,
            },
          ];
        const credit = note.lines.find((l) => l.componentId === part.id);
        return credit
          ? [{ part, quantity: credit.quantity, amount: credit.amount, vat: credit.vat }]
          : [];
      }),
    }))
    .filter((group) => group.rows.length > 0);
  const address = formatAddressLines(
    {
      governorate: order.shipGovernorate,
      city: order.shipCity,
      area: order.shipArea,
      street: order.shipStreet,
      building: order.shipBuilding,
      floor: order.shipFloor,
      apartment: order.shipApartment,
      landmark: order.shipLandmark,
    },
    locale,
    { floor: ta("floorWord"), apartment: ta("apartmentWord"), landmark: ta("landmarkWord") },
  );
  const number = note ? documentNumber("CN", note.number) : documentNumber("INV", invoice.number);

  return (
    <article
      data-print-document
      data-testid="document"
      className="border-border bg-card rounded-card flex min-w-0 flex-col gap-6 border p-4 wrap-anywhere sm:p-6 print:border-0 print:p-0"
    >
      <header className="border-border flex flex-col gap-2 border-b pb-4">
        <h2 className="text-heading font-bold">{both(note ? "creditTitle" : "title")}</h2>
        <p className="text-small text-muted-foreground">{both("notTax")}</p>
        <dl className="flex flex-col gap-1">
          <Fact label={both("number")}>
            <bdi dir="ltr" data-testid="document-number">
              {number}
            </bdi>
          </Fact>
          <Fact label={both("issued")}>
            {formatDate(note ? note.issuedAt : invoice.issuedAt, locale)}
          </Fact>
          {note ? (
            <>
              <Fact label={both("forInvoice")}>
                <bdi dir="ltr">{documentNumber("INV", invoice.number)}</bdi>
              </Fact>
              <Fact label={both("forReturn")}>{count.format(note.returnNumber)}</Fact>
            </>
          ) : null}
          <Fact label={both("orderNumber")}>
            <bdi dir="ltr">{order.number}</bdi>
          </Fact>
          <Fact label={both("orderDate")}>{formatDate(order.placedAt, locale)}</Fact>
        </dl>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 print:grid-cols-2">
        <section className="flex min-w-0 flex-col gap-1" data-testid="document-seller">
          <h3 className="font-semibold">{both("seller")}</h3>
          <p>
            {pair(seller?.legalName.en ?? storeName("en"), seller?.legalName.ar ?? storeName("ar"))}
          </p>
          {seller ? <p>{pair(seller.address.en, seller.address.ar)}</p> : null}
          {seller?.taxRegistrationNumber ? (
            <p className="text-small">
              {both("taxNumber")}: <bdi dir="ltr">{seller.taxRegistrationNumber}</bdi>
            </p>
          ) : null}
          {seller?.commercialRegisterNumber ? (
            <p className="text-small">
              {both("registerNumber")}: <bdi dir="ltr">{seller.commercialRegisterNumber}</bdi>
            </p>
          ) : null}
          {seller?.phone ? (
            <p className="text-small">
              <bdi dir="ltr">{seller.phone}</bdi>
            </p>
          ) : null}
          {seller?.email ? (
            <p className="text-small">
              <bdi dir="ltr">{seller.email}</bdi>
            </p>
          ) : null}
        </section>
        <section className="flex min-w-0 flex-col gap-1">
          <h3 className="font-semibold">{both("customer")}</h3>
          <p>
            <bdi>{order.customerName}</bdi>
          </p>
          <p className="text-small">
            <bdi dir="ltr">{toLocalMobile(order.shipPhone)}</bdi>
          </p>
          {address.map((line) => (
            <p key={line} className="text-small">
              <bdi>{line}</bdi>
            </p>
          ))}
        </section>
      </div>

      <table className="text-small w-full table-fixed border-collapse sm:text-base print:text-base">
        <thead className="border-border border-b">
          <tr className="text-small align-bottom">
            <th scope="col" className="py-2 pe-2 text-start font-semibold">
              {both("item")}
            </th>
            <th scope="col" className="w-12 px-1 py-2 text-center font-semibold sm:w-24 print:w-24">
              {both("quantity")}
            </th>
            <th scope="col" className="w-28 py-2 ps-2 text-end font-semibold sm:w-36 print:w-36">
              {both("amount")}
            </th>
          </tr>
        </thead>
        {groups.map(({ line, rows }) => (
          <tbody key={line.id} className="border-border divide-border divide-y border-b">
            {line.type === "BUNDLE" ? (
              <tr data-testid="document-bundle">
                <th colSpan={3} scope="rowgroup" className="bg-muted px-2 py-2 text-start">
                  <span className="text-small text-muted-foreground block font-normal">
                    {both("bundle")}
                  </span>
                  {pair(line.titleEn, line.titleAr)}
                </th>
              </tr>
            ) : null}
            {rows.map(({ part, quantity, amount, vat }) => (
              <tr key={part.id} className="align-top" data-testid="document-line">
                <th scope="row" className="py-2 pe-2 text-start font-normal">
                  {pair(part.titleEn, part.titleAr)}
                  <span className="text-small text-muted-foreground block">
                    <bdi translate="no">{t("sku", { sku: part.sku })}</bdi>
                  </span>
                  {!note && part.promoShare > 0 ? (
                    <span className="text-small text-muted-foreground block">
                      {both("before")}: {money(part.allocatedSubtotal)}
                      <br />
                      {both("discount")}: {money(part.promoShare)}
                    </span>
                  ) : null}
                  <span className="text-small text-muted-foreground block">
                    {both("vatIncluded")}: {money(vat)}
                  </span>
                </th>
                <td className="px-1 py-2 text-center tabular-nums">{count.format(quantity)}</td>
                <td className="py-2 ps-2 text-end font-semibold">{money(amount)}</td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>

      <dl className="border-border flex flex-col gap-1 border-t pt-4" data-testid="document-totals">
        {note ? (
          <>
            {note.shipping > 0 ? (
              <Fact label={both("delivery")}>{money(note.shipping)}</Fact>
            ) : null}
            <Fact label={both("totalCredited")} strong>
              {money(note.total)}
            </Fact>
            <Fact label={both("vatGoods")}>{money(note.vat)}</Fact>
          </>
        ) : (
          <>
            <Fact label={both("subtotal")}>{money(order.subtotal)}</Fact>
            {order.promoDiscount > 0 ? (
              <Fact
                label={
                  <>
                    {both("promo")} <bdi dir="ltr">{order.promoCode}</bdi>
                  </>
                }
              >
                <bdi dir="ltr">{`\u2212 `}</bdi>
                {money(order.promoDiscount)}
              </Fact>
            ) : null}
            <Fact label={both("delivery")}>{money(order.shippingFee)}</Fact>
            <Fact label={both("total")} strong>
              {money(order.total)}
            </Fact>
            <Fact label={both("vatGoods")}>{money(order.vatTotal)}</Fact>
            <Fact label={both("payment")} long>
              {both(order.paymentMethod === "CARD" ? "card" : "cod")}
            </Fact>
          </>
        )}
      </dl>

      {!note && (creditNotes.length > 0 || refunds.length > 0) ? (
        <section
          className="border-border flex flex-col gap-2 border-t pt-4"
          data-testid="document-adjustments"
        >
          <h3 className="font-semibold">{both("since")}</h3>
          <p className="text-small text-muted-foreground">
            {both("asOf")}: {formatDate(asOf, locale)}
          </p>
          <dl className="flex flex-col gap-1">
            {creditNotes.map((c) => (
              <Fact
                key={c.number}
                label={
                  <>
                    {both("creditTitle")} <bdi dir="ltr">{documentNumber("CN", c.number)}</bdi>
                  </>
                }
              >
                {money(c.total)}
              </Fact>
            ))}
            {creditNotes.length > 0 ? (
              <Fact label={both("lessCredits")} strong>
                <span data-testid="document-net">{money(order.total - credited)}</span>
              </Fact>
            ) : null}
            {refunds.map((r) => (
              <Fragment key={r.reference}>
                <Fact
                  label={
                    <>
                      {both("refundSent")} ({formatDate(r.createdAt, locale)})
                      <span className="text-small block">
                        {both("reference")}: <bdi dir="ltr">{r.reference}</bdi>
                      </span>
                    </>
                  }
                >
                  {money(r.amount)}
                </Fact>
              </Fragment>
            ))}
          </dl>
        </section>
      ) : null}
    </article>
  );
}

function Fact({
  label,
  children,
  strong,
  long,
}: {
  label: ReactNode;
  children: ReactNode;
  strong?: boolean;
  /** The value is words, not an amount: it may wrap, or it would crush its label on a phone. */
  long?: boolean;
}) {
  return (
    <div className={`flex items-baseline justify-between gap-3 ${strong ? "font-bold" : ""}`}>
      <dt className={`min-w-0 ${strong ? "" : "text-muted-foreground"}`}>{label}</dt>
      <dd className={`text-end ${long ? "min-w-0" : "shrink-0"}`}>{children}</dd>
    </div>
  );
}
