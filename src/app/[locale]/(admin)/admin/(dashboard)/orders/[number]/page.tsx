import { columnIn } from "@/i18n/text";
import { Printer } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { buttonStyles } from "@/components/ui/button";
import { adminRoutes } from "@/config/admin-routes";
import { formatAddressLines } from "@/domain/address";
import { poundsText } from "@/domain/admin-input";
import { toLocalMobile } from "@/domain/auth";
import { deliveryOf } from "@/domain/delivery-address";
import { formatPrice } from "@/domain/money";
import { restocksByDefault } from "@/domain/returns";
import { can } from "@/domain/staff";
import {
  DeliverCodes,
  NoteForm,
  OrderSteps,
  RefundForm,
  ReturnActions,
  SerialsForm,
  TransferForm,
} from "@/features/admin/orders/order-forms";
import { requireStaff } from "@/features/admin/require-staff";
import { ORDER_TONE, PAYMENT_TONE, RETURN_TONE } from "@/features/admin/tones";
import { Badge, Card, Facts, PageHeader, rowLink } from "@/features/admin/ui/kit";
import { Link } from "@/i18n/navigation";
import { formatDateTime } from "@/lib/format-datetime";
import { getAdminOrder, type AdminOrder } from "@/server/services/admin-order.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string; number: string }> };

export default async function OrderPage({ params }: Props) {
  const { locale: raw, number } = await params;
  const { locale, role } = await requireStaff(
    raw,
    "orders",
    adminRoutes.order(Number(number) || 0),
  );
  const o = await getAdminOrder(Number(number));
  if (!o) notFound();
  const [t, st, ps, m, rt, a] = await Promise.all([
    getTranslations({ locale, namespace: "Admin.order" }),
    getTranslations({ locale, namespace: "Admin.orderStatus" }),
    getTranslations({ locale, namespace: "Admin.paymentStatus" }),
    getTranslations({ locale, namespace: "Admin.method" }),
    getTranslations({ locale, namespace: "Admin.returns" }),
    getTranslations({ locale, namespace: "Account.addresses" }),
  ]);
  const price = (v: number) => formatPrice(v, locale);
  const date = (d: Date) => formatDateTime(d, locale);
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
  const who = (e: { actorId: string | null }) =>
    e.actorId === null
      ? t("system")
      : t("by", {
          name: e.actorId === o.userId ? t("theCustomer") : (o.names.get(e.actorId) ?? "?"),
        });
  const eventNote = (note: string | null) =>
    note === "refused" ||
    note === "payment_expired" ||
    note === "return_received" ||
    note === "codes_delivered"
      ? t(`eventNote.${note}`)
      : null;
  const received = o.returns.filter((r) => r.status === "RECEIVED").map((r) => r.number);
  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {t("title", { number: o.number })}{" "}
            <Badge tone={ORDER_TONE[o.status]}>{st(o.status)}</Badge>{" "}
            <Badge tone={PAYMENT_TONE[o.paymentStatus]}>{ps(o.paymentStatus)}</Badge>
          </span>
        }
        description={t("placedOn", { date: formatDateTime(o.placedAt, locale) })}
        actions={
          // Gift cards have nothing to pack; their invoice exists once they are delivered.
          o.digital && !o.invoice ? null : (
            <Link
              href={adminRoutes.orderPrint(o.number)}
              className={buttonStyles({ variant: "secondary" })}
            >
              <Printer aria-hidden className="size-4" />
              {t(o.invoice ? "print" : "packingSlip")}
            </Link>
          )
        }
      />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card title={t("items")}>
            <ul className="divide-border divide-y">
              {o.items.map((i) => (
                <li key={i.id} className="flex flex-col gap-2 py-3 first:pt-0">
                  <div className="flex items-baseline justify-between gap-x-4">
                    <span className="min-w-0 font-semibold">
                      <bdi>{title(i)}</bdi>{" "}
                      <span className="text-muted-foreground font-normal">
                        {t("qty", { count: i.quantity })}
                      </span>
                    </span>
                    <span className="font-semibold whitespace-nowrap tabular-nums">
                      {price(i.lineTotal)}
                    </span>
                  </div>
                  {i.components.map((c) => (
                    <div
                      key={c.id}
                      className={
                        i.type === "BUNDLE"
                          ? "border-border text-small text-muted-foreground border-s-2 ps-3"
                          : "text-small text-muted-foreground"
                      }
                    >
                      <p>
                        {i.type === "BUNDLE" ? (
                          <>
                            <bdi>{title(c)}</bdi> {t("qty", { count: c.quantity })} ·{" "}
                          </>
                        ) : null}
                        <bdi translate="no">{t("sku", { sku: c.sku })}</bdi>
                      </p>
                      {i.type === "GIFT_CARD" ? null : (
                        <SerialsForm
                          key={c.serials.map((s) => s.serial).join()}
                          orderNumber={o.number}
                          componentId={c.id}
                          units={c.quantity}
                          serials={c.serials.map((s) => s.serial)}
                          title={title(c)}
                        />
                      )}
                    </div>
                  ))}
                  <CodesOfLine
                    codes={o.codes.filter((c) => c.orderItemId === i.id)}
                    t={t}
                    date={date}
                  />
                </li>
              ))}
            </ul>
            <div className="border-border border-t pt-3">
              <Facts
                rows={[
                  { key: "s", label: t("subtotal"), value: price(o.subtotal) },
                  ...(o.promoDiscount > 0
                    ? [
                        {
                          key: "p",
                          label: t("discount", { code: o.promoCode ?? "" }),
                          value: `\u2212 ${price(o.promoDiscount)}`,
                        },
                      ]
                    : []),
                  ...(to ? [{ key: "d", label: t("delivery"), value: price(o.shippingFee) }] : []),
                  { key: "t", label: t("total"), value: price(o.total), strong: true },
                  { key: "v", label: t("vat"), value: price(o.vatTotal) },
                  ...(can(role, "refunds") && o.margin !== null
                    ? [{ key: "m", label: t("margin"), value: price(o.margin) }]
                    : []),
                ]}
              />
            </div>
          </Card>
          {o.returns.length > 0 ? (
            <Card title={t("returns")} data-testid="admin-returns">
              {o.returns.map((r) => (
                <article
                  key={r.id}
                  className="border-border flex flex-col gap-3 border-t pt-4 first-of-type:border-0 first-of-type:pt-0"
                >
                  <h3 className="flex flex-wrap items-center gap-2 font-semibold">
                    {rt("number")} {r.number}{" "}
                    <Badge tone={RETURN_TONE[r.status]}>{rt(`statuses.${r.status}`)}</Badge>
                  </h3>
                  <Facts
                    rows={[
                      { key: "r", label: rt("reason"), value: rt(`reasons.${r.reason}`) },
                      {
                        key: "m",
                        label: rt("refund"),
                        value: price(r.itemsRefund + r.shippingRefund),
                      },
                    ]}
                  />
                  <ul className="text-small">
                    {r.items.map((i) => (
                      <li key={i.id}>
                        <bdi>{title(i.component)}</bdi> {t("qty", { count: i.quantity })}
                      </li>
                    ))}
                  </ul>
                  {r.note ? (
                    <blockquote className="border-border text-small border-s-2 ps-3">
                      <p className="text-muted-foreground">{rt("customerNote")}</p>
                      <p className="whitespace-pre-wrap" dir="auto">
                        {r.note}
                      </p>
                    </blockquote>
                  ) : null}
                  {(r.status === "REQUESTED" || r.status === "APPROVED") && can(role, "returns") ? (
                    <ReturnActions
                      key={r.status}
                      returnNumber={r.number}
                      status={r.status}
                      restockDefault={restocksByDefault(r.reason)}
                    />
                  ) : null}
                </article>
              ))}
            </Card>
          ) : null}
          <Card title={t("notes")}>
            {o.staffNotes.length > 0 ? (
              <ul className="flex flex-col gap-3">
                {o.staffNotes.map((n) => (
                  <li key={n.id} className="bg-muted rounded-control p-3">
                    <p className="whitespace-pre-wrap" dir="auto">
                      {n.body}
                    </p>
                    <p className="text-small text-muted-foreground pt-1">
                      <bdi>{n.authorLabel.replace(/ <.*$/, "")}</bdi> ·{" "}
                      {formatDateTime(n.createdAt, locale)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : null}
            <NoteForm orderNumber={o.number} />
          </Card>
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <Card title={t("next")} data-testid="admin-next">
            {o.canConfirmTransfer ? (
              can(role, "refunds") ? (
                <TransferForm orderNumber={o.number} amount={price(o.total)} digital={o.digital} />
              ) : (
                <p className="text-small text-muted-foreground">{t("waitingTransfer")}</p>
              )
            ) : o.waitingForMoney && o.status === "PENDING" ? (
              <p className="text-small text-muted-foreground">{t("waitingCard")}</p>
            ) : null}
            {o.canDeliverCodes ? (
              can(role, "codes") ? (
                <DeliverCodes orderNumber={o.number} />
              ) : (
                <p className="text-small text-muted-foreground">{t("codesWaiting")}</p>
              )
            ) : null}
            {!o.forward && !o.canCancel && !o.canRefuse && !o.canDeliverCodes ? (
              <p className="text-small text-muted-foreground">{t("done")}</p>
            ) : null}
            <OrderSteps
              key={o.status}
              orderNumber={o.number}
              forward={o.forward as "CONFIRMED" | null}
              canCancel={o.canCancel}
              canRefuse={o.canRefuse}
              codAmount={o.paymentMethod === "COD" ? price(o.total) : null}
              tracking={{ carrier: o.trackingCarrier ?? "", number: o.trackingNumber ?? "" }}
            />
          </Card>
          {(o.balance.owed > 0 || o.gatewayRefund) && can(role, "refunds") ? (
            <Card title={t("refundTitle")}>
              {o.gatewayRefund ? (
                <div
                  className="border-warning rounded-control text-small mb-3 flex flex-col gap-1 border p-3"
                  data-testid="gateway-refund"
                >
                  <p className="font-semibold">
                    {t("gatewayRefund", {
                      amount: price(o.gatewayRefund.amount),
                      reference: o.gatewayRefund.reference,
                    })}
                  </p>
                  <p>{t(o.balance.owed > 0 ? "gatewayRefundOwed" : "gatewayRefundOpen")}</p>
                </div>
              ) : null}
              {o.balance.owed > 0 ? (
                <RefundForm
                  orderNumber={o.number}
                  owed={poundsText(
                    Math.min(o.balance.owed, o.gatewayRefund?.amount ?? o.balance.owed),
                  )}
                  reference={o.gatewayRefund?.reference ?? ""}
                  returns={received}
                  method={o.paymentMethod}
                />
              ) : null}
            </Card>
          ) : null}
          <Card title={t("customer")}>
            <div className="text-small flex flex-col gap-1">
              <p className="text-base font-semibold">
                <bdi>{o.customerName}</bdi>
              </p>
              <a href={`mailto:${o.customerEmail}`} className={rowLink}>
                <bdi dir="ltr" className="break-all">
                  {o.customerEmail}
                </bdi>
              </a>
              <a href={`tel:${o.customerPhone}`} className={rowLink}>
                <bdi dir="ltr">{toLocalMobile(o.customerPhone)}</bdi>
              </a>
              {o.userId ? (
                <Link href={adminRoutes.customer(o.userId)} className={rowLink}>
                  {t("openCustomer")}
                </Link>
              ) : (
                <p className="text-muted-foreground">{t("guestGone")}</p>
              )}
            </div>
            {to ? (
              <div className="border-border text-small border-t pt-3">
                <h3 className="text-muted-foreground pb-1">{t("deliverTo")}</h3>
                <p className="font-semibold">
                  <bdi>{to.name}</bdi> · <bdi dir="ltr">{toLocalMobile(to.phone)}</bdi>
                </p>
                {address.map((l) => (
                  <p key={l}>
                    <bdi>{l}</bdi>
                  </p>
                ))}
              </div>
            ) : null}
          </Card>
          <Card title={t("payment")}>
            <Facts
              rows={[
                { key: "m", label: m(o.paymentMethod), value: ps(o.paymentStatus) },
                { key: "c", label: t("collected"), value: price(o.balance.collected) },
                ...(o.balance.refunded > 0
                  ? [{ key: "r", label: t("refunded"), value: price(o.balance.refunded) }]
                  : []),
                ...(o.balance.owed > 0
                  ? [{ key: "o", label: t("owed"), value: price(o.balance.owed), strong: true }]
                  : []),
              ]}
            />
            {o.refunds.length > 0 ? (
              <ul className="text-small text-muted-foreground flex flex-col gap-1">
                {o.refunds.map((r) => (
                  <li key={r.id}>
                    {price(r.amount)} · {t(`refundMethods.${r.method}`)} ·{" "}
                    <bdi dir="ltr">{r.reference}</bdi>
                  </li>
                ))}
              </ul>
            ) : null}
          </Card>
          <Card title={t("history")}>
            <ol className="text-small flex flex-col gap-3">
              {o.events.map((e) => (
                <li key={e.id} className="border-primary border-s-2 ps-3">
                  <p className="font-semibold">
                    {st(e.toStatus)}
                    {eventNote(e.note) ? (
                      <span className="font-normal"> · {eventNote(e.note)}</span>
                    ) : null}
                  </p>
                  <p className="text-muted-foreground">
                    {formatDateTime(e.createdAt, locale)} · <bdi>{who(e)}</bdi>
                  </p>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}

/** The codes a line was given: by reference, when the buyer opened them, and the reports about them. */
function CodesOfLine({
  codes,
  t,
  date,
}: {
  codes: AdminOrder["codes"];
  t: Awaited<ReturnType<typeof getTranslations<"Admin.order">>>;
  date: (d: Date) => string;
}) {
  if (codes.length === 0) return null;
  return (
    <ul className="text-small flex flex-col gap-1" data-testid="admin-order-codes">
      {codes.map((c) => (
        <li key={c.id} className="flex flex-wrap items-baseline gap-x-2">
          <Link
            href={`${adminRoutes.codes}?q=${encodeURIComponent(c.reference)}`}
            className={rowLink}
          >
            <bdi>{c.reference}</bdi>
          </Link>
          <span className="text-muted-foreground">
            {c.firstViewedAt
              ? t("codeOpened", { date: date(c.firstViewedAt), count: c.viewCount })
              : t("codeClosed")}
          </span>
          {c.problems.map((p) => (
            <Link key={p.number} href={adminRoutes.problem(p.number)} className={rowLink}>
              {t("codeReport", { number: p.number })}
            </Link>
          ))}
        </li>
      ))}
    </ul>
  );
}
