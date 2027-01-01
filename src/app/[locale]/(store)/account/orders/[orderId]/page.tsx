import { textIn } from "@/i18n/text";
import { ArrowLeft, FileText } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { redeemPage } from "@/config/gift-cards";
import { accountRoutes, routes } from "@/config/routes";
import { formatAddressLines } from "@/domain/address";
import { toLocalMobile } from "@/domain/auth";
import { deliveryOf } from "@/domain/delivery-address";
import { formatPrice } from "@/domain/money";
import { ownCodeTerms } from "@/domain/gift-settings";
import { customerCanCancel } from "@/domain/order";
import { buildTimeline } from "@/domain/order-view";
import { transferNote } from "@/domain/payment-settings";
import { warrantyEnd } from "@/domain/serials";
import { canPayNow, displayStatus, returnState } from "@/domain/payment-view";
import { accountMetadata } from "@/features/account/account-metadata";
import { buttonStyles } from "@/components/ui/button";
import { AccountShell } from "@/features/account/account-shell";
import { requireSession } from "@/features/account/require-session";
import { OrderCodes } from "@/features/gift-cards/order-codes";
import { TransferBox } from "@/features/orders/transfer-box";
import { CancelOrder, ORDER_HEADING_ID } from "@/features/orders/cancel-order";
import { FocusedNotice } from "@/features/orders/focused-notice";
import { OrderReturns } from "@/features/orders/order-returns";
import { OrderStatusBadge } from "@/features/orders/order-status-badge";
import { OrderTimeline } from "@/features/orders/order-timeline";
import { LiveRefresh } from "@/features/live/live-refresh";
import { PayNowButton } from "@/features/payments/pay-now-button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { isAppError } from "@/lib/errors";
import { formatDate, formatDateTime } from "@/lib/format-datetime";
import { storeMailbox } from "@/server/services/contact.service";
import { getOrderCodes } from "@/server/services/gift-code.service";
import { getOrderStamp } from "@/server/services/live.service";
import { getMyOrder } from "@/server/services/order.service";
import { getReturnView } from "@/server/services/return.service";
import {
  getContactSettings,
  getGiftSettings,
  getPaymentSettings,
} from "@/server/services/store-settings.service";

/** Per-visitor page: it reads the session cookie, so it is never prerendered or cached (ADR 0024). */
export const dynamic = "force-dynamic";

const METHOD_TEXT = {
  COD: "paymentValue",
  CARD: "paymentValueCard",
  TRANSFER: "paymentValueTransfer",
} as const;

type Props = {
  params: Promise<{ locale: string; orderId: string }>;
  searchParams: Promise<{ return?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  // A static title and the bare list path: no order id or number in anything that can be shared or logged by a crawler.
  return hasLocale(routing.locales, locale)
    ? accountMetadata(locale, "orderDetail", accountRoutes.orders)
    : {};
}

/**
 * One order (ADR 0035). Owner-only: it is read with the signed-in person's id, and another person's id or an
 * unknown one is the same 404. Everything shown is what the ORDER stored (its snapshot), never the live catalog, so
 * it reads the same after later price, title or address edits. A bundle is one line with its parts listed under it.
 */
export default async function OrderDetailPage({ params, searchParams }: Props) {
  const [{ locale, orderId }, query] = await Promise.all([params, searchParams]);
  if (!hasLocale(routing.locales, locale)) notFound();
  const session = await requireSession(locale, accountRoutes.order(orderId));
  const stamp = await getOrderStamp(session.user.id, orderId).catch(() => "");
  const order = await getMyOrder(session.user.id, orderId).catch((e: unknown) => {
    if (isAppError(e) && e.code === "NOT_FOUND") return null;
    throw e;
  });
  if (!order) notFound();
  const [returns, codes, payments, gifts, contact, mailbox, tr, tg] = await Promise.all([
    getReturnView(session.user.id, orderId),
    getOrderCodes(session.user.id, orderId),
    getPaymentSettings(),
    getGiftSettings(),
    getContactSettings(),
    storeMailbox(),
    getTranslations({ locale, namespace: "Account.returns" }),
    getTranslations({ locale, namespace: "GiftCards" }),
  ]);

  const t = await getTranslations({ locale, namespace: "Account.orderDetail" });
  const ti = await getTranslations({ locale, namespace: "Invoice" });
  const to = await getTranslations({ locale, namespace: "Account.orders" });
  const tc = await getTranslations({ locale, namespace: "Checkout.confirmation" });
  const tcart = await getTranslations({ locale, namespace: "Cart" });
  const ta = await getTranslations({ locale, namespace: "Account.addresses" });
  const money = (n: number) => formatPrice(n, locale);
  const number = new Intl.NumberFormat(locale, { numberingSystem: "latn" });
  const pick = (en: string, ar: string) => textIn({ en, ar }, locale);

  // Null for gift cards: they go nowhere.
  const ship = deliveryOf(order);
  const addressLines = ship
    ? formatAddressLines(ship, locale, {
        floor: ta("floorWord"),
        apartment: ta("apartmentWord"),
        landmark: ta("landmarkWord"),
      })
    : [];

  const timeline = buildTimeline(order.status, order.events, order.placedAt, order.digital).map(
    (step) => ({
      status: step.status,
      state: step.state,
      label: to(`status.${step.status}`),
      time: step.at ? formatDateTime(step.at, locale) : null,
      iso: step.at ? step.at.toISOString() : null,
    }),
  );

  const now = new Date();
  const delivered = order.status === "DELIVERED" ? returns.ledger.deliveredAt : null;
  const until = (months: number) => {
    const end = warrantyEnd(delivered, months);
    return end ? { over: end < now, date: formatDate(end, locale) } : null;
  };
  const card = order.paymentMethod === "CARD";
  const cod = order.paymentMethod === "COD";
  const pay = returnState(order, now);
  const transfer = pay === "waiting_transfer";
  const awaiting = card && (pay === "waiting" || pay === "window_closed");
  const shown = displayStatus(order);
  const open = order.status !== "CANCELLED" && order.status !== "RETURNED";
  const showEta = open && order.status !== "DELIVERED";
  // Paid gift cards that the store looks at first (ADR 0059).
  const checking = order.digital && order.status === "PENDING" && order.paymentStatus === "PAID";
  const hasTracking = order.trackingNumber !== null;

  return (
    <AccountShell
      locale={locale}
      current="orders"
      title={t("heading", { number: order.number })}
      headingId={ORDER_HEADING_ID}
    >
      <Link
        href={accountRoutes.orders}
        className="text-link hover:text-link-hover inline-flex min-h-11 min-w-11 items-center gap-2 self-start underline underline-offset-4 rtl:[&>svg]:-scale-x-100"
        data-testid="order-back"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t("back")}
      </Link>

      {query.return === "requested" && returns.ledger.returns.length > 0 ? (
        <FocusedNotice testId="return-sent">{tr("sent")}</FocusedNotice>
      ) : null}

      <section
        aria-label={t("heading", { number: order.number })}
        className="border-border bg-card rounded-panel flex flex-col gap-3 border p-4 sm:p-6"
        data-testid="order-summary"
      >
        <div className="flex flex-wrap items-center gap-3">
          <OrderStatusBadge status={shown} label={to(`status.${shown}`)} />
          <p className="text-small text-muted-foreground">
            {t("placedOn", { date: formatDate(order.placedAt, locale) })}
          </p>
          {order.cancelledAt ? (
            <p className="text-small text-muted-foreground">
              {t("cancelledOn", { date: formatDate(order.cancelledAt, locale) })}
            </p>
          ) : null}
          {showEta ? (
            <LiveRefresh
              url={`/api/account/orders/${order.id}/changes`}
              stamp={stamp}
              summary={t("statusNow", { status: to(`status.${shown}`) })}
              className="ms-auto"
            />
          ) : null}
        </div>
        <CancelOrder
          orderId={order.id}
          canCancel={customerCanCancel(order.status, order.paymentStatus)}
          locked={order.status === "CONFIRMED" || order.status === "PACKED"}
          unpaidCard={awaiting || transfer}
          paidByCard={!cod && order.paymentStatus === "PAID" && order.status === "PENDING"}
        />
        {canPayNow(order, now) ? <PayNowButton orderId={order.id} /> : null}
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          {transfer ? (
            <TransferBox
              number={order.number}
              total={money(order.total)}
              note={transferNote(payments, locale)}
              until={order.payBefore ? formatDateTime(order.payBefore, locale) : null}
              whatsapp={contact.whatsapp}
            />
          ) : null}
          {checking ? (
            <section
              aria-labelledby="order-checking"
              className="border-border bg-card rounded-panel flex flex-col gap-2 border p-4 sm:p-6"
              data-testid="order-checking"
            >
              <h2 id="order-checking" className="text-heading font-semibold">
                {tg("checking.title")}
              </h2>
              <p className="text-muted-foreground">{tg("checking.body")}</p>
            </section>
          ) : null}
          {awaiting ? (
            <section
              aria-labelledby="order-pay-heading"
              className="border-border bg-card rounded-panel flex flex-col gap-2 border p-4 sm:p-6"
              data-testid="order-awaiting"
            >
              <h2 id="order-pay-heading" className="text-heading font-semibold">
                {t("awaitingTitle")}
              </h2>
              <p className="text-muted-foreground">
                {pay === "waiting" ? t("awaitingBody") : t("awaitingClosing")}
              </p>
            </section>
          ) : (
            <section
              aria-labelledby="order-progress"
              className="border-border bg-card rounded-panel flex flex-col gap-4 border p-4 sm:p-6"
            >
              <h2 id="order-progress" className="text-heading font-semibold">
                {t("timelineTitle")}
              </h2>
              <OrderTimeline
                items={timeline}
                stateLabels={{
                  done: t("stepDone"),
                  current: t("stepCurrent"),
                  upcoming: t("stepUpcoming"),
                  stopped: t("stepStopped"),
                }}
              />
              {hasTracking ? (
                <dl
                  className="border-border flex flex-col gap-1 border-t pt-4"
                  data-testid="order-tracking"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <dt className="text-muted-foreground">{t("trackingNumber")}</dt>
                    <dd className="font-semibold">
                      <bdi dir="ltr" translate="no" className="break-all">
                        {order.trackingNumber}
                      </bdi>
                    </dd>
                  </div>
                  {order.trackingCarrier ? (
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <dt className="text-muted-foreground">{t("trackingCarrier")}</dt>
                      <dd className="font-semibold">
                        <bdi>{order.trackingCarrier}</bdi>
                      </dd>
                    </div>
                  ) : null}
                </dl>
              ) : null}
            </section>
          )}

          <section
            aria-labelledby="order-items"
            className="border-border bg-card rounded-panel flex flex-col gap-3 border p-4 sm:p-6"
          >
            <h2 id="order-items" className="text-heading font-semibold">
              {t("itemsTitle")}
            </h2>
            <ul className="divide-border flex flex-col divide-y" data-testid="order-items">
              {order.items.map((item) => {
                const parts = item.type === "BUNDLE" ? item.components : [];
                return (
                  <li
                    key={item.id}
                    data-testid="order-item"
                    className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="font-medium break-words">
                          {pick(item.titleEn, item.titleAr)}
                        </span>
                        <span className="text-small text-muted-foreground">
                          {`× ${number.format(item.quantity)} · ${t("each", { price: money(item.unitPrice) })}`}
                        </span>
                        <span className="text-small text-muted-foreground" translate="no">
                          {t("sku", { sku: item.sku })}
                        </span>
                      </span>
                      <bdi className="font-semibold tabular-nums">{money(item.lineSubtotal)}</bdi>
                    </div>
                    {codes.has(item.id) ? (
                      <OrderCodes
                        title={pick(item.titleEn, item.titleAr)}
                        codes={codes.get(item.id)!.map((c) => ({
                          id: c.id,
                          viewedAt: c.viewedAt ? formatDateTime(c.viewedAt, locale) : null,
                          replacementFor: c.replacementFor,
                          problem: c.problem && {
                            number: c.problem.number,
                            reason: c.problem.reason,
                            status: c.problem.status,
                            reply: c.problem.reply,
                            refund:
                              c.problem.refundAmount === null
                                ? null
                                : money(c.problem.refundAmount),
                          },
                        }))}
                        redeemUrl={redeemPage(item.brandEn)}
                        ownTerms={ownCodeTerms(gifts, locale)}
                        mailbox={mailbox}
                      />
                    ) : null}
                    {item.type === "BUNDLE" ? null : (
                      <Warranty part={item.components[0]} until={until} t={t} />
                    )}
                    {parts.length > 0 ? (
                      <div className="text-small text-muted-foreground ps-4">
                        <p className="font-semibold">{t("includes")}</p>
                        <ul className="mt-1 flex flex-col gap-0.5" data-testid="order-item-parts">
                          {parts.map((part) => (
                            <li key={part.sku} className="break-words">
                              {`${pick(part.titleEn, part.titleAr)} × ${number.format(part.quantity)}`}
                              <Warranty part={part} until={until} t={t} />
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            {delivered && !order.digital ? (
              <Link
                href={`${routes.contact}?topic=RETURN&order=${order.number}`}
                className="text-link hover:text-link-hover inline-flex min-h-11 items-center self-start underline underline-offset-4"
                data-testid="warranty-help"
              >
                {t("warrantyHelp")}
              </Link>
            ) : null}
          </section>

          {order.digital ? null : <OrderReturns view={returns} locale={locale} />}
        </div>

        <aside className="flex flex-col gap-4 xl:sticky xl:top-[calc(var(--header-sticky-h)+1rem)]">
          <section
            aria-labelledby="order-totals"
            className="border-border bg-card rounded-panel flex flex-col gap-3 border p-4"
          >
            <h2 id="order-totals" className="sr-only">
              {tc("totalTitle")}
            </h2>
            <dl className="flex flex-col gap-2">
              <Row label={tc("subtotal")}>
                <bdi>{money(order.subtotal)}</bdi>
              </Row>
              {order.promoDiscount > 0 && order.promoCode ? (
                <Row label={tc("discount", { code: order.promoCode })}>
                  <bdi className="text-success">{`\u2212${money(order.promoDiscount)}`}</bdi>
                </Row>
              ) : null}
              {ship ? (
                <Row label={tc("delivery")}>
                  <bdi>{order.shippingWaived ? tc("deliveryFree") : money(order.shippingFee)}</bdi>
                </Row>
              ) : null}
            </dl>
            <dl className="border-border border-t pt-3">
              <Row label={tc("totalTitle")} strong>
                <bdi data-testid="order-total">{money(order.total)}</bdi>
              </Row>
            </dl>
          </section>

          {ship ? (
            <section className="border-border bg-card rounded-panel flex flex-col gap-1 border p-4">
              <h2 className="font-bold">{tc("deliveryTitle")}</h2>
              <p className="font-medium">{ship.name}</p>
              <p className="text-small text-muted-foreground" dir="ltr">
                {toLocalMobile(ship.phone)}
              </p>
              {addressLines.map((line) => (
                <p key={line} className="text-small text-muted-foreground">
                  {line}
                </p>
              ))}
              {showEta ? (
                <p className="text-small text-muted-foreground mt-2">
                  {tc("etaTitle")}:{" "}
                  {ship.etaMinDays === ship.etaMaxDays
                    ? tcart("deliveryEtaSame", { days: ship.etaMinDays })
                    : tcart("deliveryEta", {
                        min: number.format(ship.etaMinDays),
                        max: number.format(ship.etaMaxDays),
                      })}
                </p>
              ) : null}
            </section>
          ) : null}

          <section className="border-border bg-card rounded-panel flex flex-col gap-1 border p-4">
            <h2 className="font-bold">{tc("paymentTitle")}</h2>
            <p data-testid="order-payment-method">{tc(METHOD_TEXT[order.paymentMethod])}</p>
            {!cod ? (
              <p className="text-small text-muted-foreground" data-testid="order-payment-state">
                {pay === "paid" && !card ? t("paid") : t(`cardState.${pay}` as never)}
              </p>
            ) : order.paymentStatus === "PAID" ? (
              <p className="text-small text-muted-foreground">{t("paid")}</p>
            ) : open ? (
              <p className="text-small text-muted-foreground">{tc("payNote")}</p>
            ) : null}
          </section>

          {returns.ledger.deliveredAt ? (
            <section
              className="border-border bg-card rounded-panel flex flex-col items-start gap-2 border p-4"
              data-testid="order-documents"
            >
              <h2 className="font-bold">{ti("documentsTitle")}</h2>
              <Link
                href={accountRoutes.invoice(order.id)}
                className={buttonStyles({ variant: "secondary" })}
                data-testid="order-invoice-link"
              >
                <FileText aria-hidden="true" className="size-4" />
                {ti("view")}
              </Link>
              {returns.ledger.returns
                .filter((r) => r.status === "RECEIVED")
                .map((r) => (
                  <Link
                    key={r.id}
                    href={accountRoutes.creditNote(order.id, r.number)}
                    className="text-link hover:text-link-hover inline-flex min-h-11 min-w-11 items-center underline underline-offset-4"
                    data-testid="order-credit-link"
                  >
                    {ti("viewCredit", { number: r.number })}
                  </Link>
                ))}
            </section>
          ) : null}
        </aside>
      </div>
    </AccountShell>
  );
}

/** Until when a delivered part is covered, and the serial numbers a claim is checked against. */
function Warranty({
  part,
  until,
  t,
}: {
  part: { warrantyMonths: number; serials: readonly { serial: string }[] } | undefined;
  until: (months: number) => { over: boolean; date: string } | null;
  t: Awaited<ReturnType<typeof getTranslations<"Account.orderDetail">>>;
}) {
  const end = part ? until(part.warrantyMonths) : null;
  if (!part || (!end && part.serials.length === 0)) return null;
  return (
    <span className="text-small text-muted-foreground block" data-testid="warranty">
      {end ? t(end.over ? "warrantyOver" : "warrantyUntil", { date: end.date }) : null}
      {part.serials.length > 0 ? (
        <span className="block">
          {t("serialNumbers")}{" "}
          <bdi dir="ltr" translate="no" className="break-all">
            {part.serials.map((s) => s.serial).join(", ")}
          </bdi>
        </span>
      ) : null}
    </span>
  );
}

function Row({
  label,
  children,
  strong,
}: {
  label: string;
  children: React.ReactNode;
  strong?: boolean;
}) {
  return (
    <div
      className={`flex items-baseline justify-between gap-3 ${strong ? "text-heading font-semibold" : ""}`}
    >
      <dt className={strong ? "" : "text-muted-foreground"}>{label}</dt>
      <dd className="text-end font-semibold tabular-nums">{children}</dd>
    </div>
  );
}
