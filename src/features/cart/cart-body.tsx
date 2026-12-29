"use client";

import { useQueryClient } from "@tanstack/react-query";
import { CircleAlert, ImageOff, Info, ShoppingCart, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useId, useState } from "react";
import { buttonStyles } from "@/components/ui/button";
import { checkoutRoutes, routes } from "@/config/routes";
import type { CartLineView } from "@/domain/cart";
import { productHref } from "@/domain/catalog";
import { governorateName, sortedGovernorates } from "@/domain/egypt-governorates";
import { add, formatPrice } from "@/domain/money";
import type { Locale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import type { ActionError } from "@/server/actions/client";
import type { CartView, DeliveryView } from "@/server/services/cart.service";
import {
  acknowledgeCartLineAction,
  removeCartLineAction,
  setCartQuantityAction,
} from "./cart.actions";
import {
  cartKeys,
  useCartHydrated,
  useCartNotice,
  useCheckoutNotice,
  useCartView,
} from "./cart-client";
import { useDeliveryChoice } from "./delivery-store";
import { PromoBox } from "./promo-box";
import { useCartStore } from "./store";

type Announce = "announceQuantity" | "announceRemoved" | "announceAcknowledged";

/**
 * The cart page body (ADR 0031): lines with honest notes, an order summary with a delivery estimate per
 * governorate, and a polite live region that announces every change. Everything here is fetched fresh from
 * `/api/cart`; a guest's lines come from the browser, a signed-in person's from the server (their changes go through
 * Server Actions). No stock is reserved. Nothing about a note disappears until the shopper presses "Got it".
 */
export function CartBody() {
  const t = useTranslations("Cart");
  const hydrated = useCartHydrated();
  const { query, signedIn } = useCartView(hydrated);
  const queryClient = useQueryClient();
  const [announce, setAnnounce] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());
  const merge = useCartNotice((s) => s.merge);

  const view = query.data;

  const refreshAll = () => queryClient.invalidateQueries({ queryKey: cartKeys.all });

  /** One change to one line: server action for a signed-in cart, the browser's store for a guest's. */
  const change = async (
    productId: string,
    message: Announce,
    server: () => Promise<{ serverError?: ActionError } | undefined>,
    local: () => void,
  ) => {
    setError(null);
    setPending((p) => new Set(p).add(productId));
    try {
      if (signedIn) {
        const res = await server();
        if (res?.serverError) {
          setError(res.serverError.code === "RATE_LIMITED" ? t("actionLimited") : t("actionError"));
          await refreshAll();
          return;
        }
      } else local();
      setAnnounce(t(message));
      await refreshAll();
    } catch {
      setError(t("actionError"));
    } finally {
      setPending((p) => {
        const next = new Set(p);
        next.delete(productId);
        return next;
      });
    }
  };

  const setQuantity = (line: CartLineView, quantity: number) =>
    change(
      line.productId,
      "announceQuantity",
      () => setCartQuantityAction({ productId: line.productId, quantity }),
      () => useCartStore.getState().setQty(line.productId, quantity),
    );
  const remove = (line: CartLineView) =>
    change(
      line.productId,
      "announceRemoved",
      () => removeCartLineAction({ productId: line.productId }),
      () => useCartStore.getState().remove(line.productId),
    );
  const acknowledge = (line: CartLineView) =>
    change(
      line.productId,
      "announceAcknowledged",
      () => acknowledgeCartLineAction({ productId: line.productId }),
      () =>
        useCartStore
          .getState()
          .acknowledge(
            line.productId,
            line.unitPrice,
            line.maxQuantity > 0 ? Math.min(line.requestedQuantity, line.maxQuantity) : null,
          ),
    );

  let body: React.ReactNode;
  if (!hydrated || (query.isPending && !view)) body = <CartSkeleton label={t("loading")} />;
  else if (query.isError && !view)
    body = (
      <div
        role="alert"
        className="border-border bg-card rounded-card flex flex-col items-start gap-3 border p-6"
      >
        <p className="flex items-center gap-2 font-semibold">
          <CircleAlert aria-hidden="true" className="text-danger size-5" />
          {t("loadError")}
        </p>
        <button
          type="button"
          onClick={() => void query.refetch()}
          className={buttonStyles({ variant: "secondary" })}
        >
          {t("retry")}
        </button>
      </div>
    );
  else if (view && view.lines.length === 0) body = <EmptyCart />;
  else if (view)
    body = (
      <>
        {view.totals.hasNotes ? (
          <p className="border-border bg-card text-small rounded-control flex items-start gap-2 border px-3 py-2">
            <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>{t("notesSummary")}</span>
          </p>
        ) : null}
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <section aria-labelledby="cart-items-heading" aria-busy={query.isFetching}>
            <h2 id="cart-items-heading" className="sr-only">
              {t("itemsHeading")}
            </h2>
            <ul className="border-border divide-border rounded-card bg-card flex flex-col divide-y border">
              {view.lines.map((line) => (
                <CartLine
                  key={line.productId}
                  line={line}
                  busy={pending.has(line.productId)}
                  onQuantity={(q) => void setQuantity(line, q)}
                  onRemove={() => void remove(line)}
                  onAcknowledge={() => void acknowledge(line)}
                />
              ))}
            </ul>
          </section>
          <Summary
            view={view}
            busy={query.isFetching}
            signedIn={signedIn}
            onAnnounce={setAnnounce}
          />
        </div>
      </>
    );

  return (
    <div className="flex flex-col gap-4" data-testid="cart-body">
      <p role="status" aria-live="polite" className="sr-only" data-testid="cart-announce">
        {announce}
      </p>
      {merge ? <MergeNotice /> : null}
      <CheckoutNotice />
      {error ? (
        <p role="alert" className="text-danger text-small flex items-center gap-2 font-medium">
          <CircleAlert aria-hidden="true" className="size-4" />
          {error}
        </p>
      ) : null}
      {body}
    </div>
  );
}

function MergeNotice() {
  const t = useTranslations("Cart");
  const merge = useCartNotice((s) => s.merge);
  const set = useCartNotice((s) => s.setMerge);
  if (!merge) return null;
  return (
    <div
      role="status"
      className="border-border bg-card text-small rounded-control flex flex-wrap items-center gap-x-3 gap-y-1 border px-3 py-2"
      data-testid="cart-merge-notice"
    >
      <span className="flex items-start gap-2">
        <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <span>
          {t("mergeNotice")}
          {merge.reduced > 0 ? ` ${t("mergeReduced", { count: merge.reduced })}` : ""}
          {merge.dropped > 0 ? ` ${t("mergeDropped", { count: merge.dropped })}` : ""}
        </span>
      </span>
      <button
        type="button"
        onClick={() => set(null)}
        className="text-link hover:text-link-hover min-h-11 min-w-11 px-2 font-medium underline underline-offset-4"
      >
        {t("gotIt")}
      </button>
    </div>
  );
}

/** Why checkout sent the shopper back here: nothing was ordered, so the figures below are the new ones. */
function CheckoutNotice() {
  const t = useTranslations("Checkout.errors");
  const tc = useTranslations("Cart");
  const key = useCheckoutNotice((s) => s.key);
  const set = useCheckoutNotice((s) => s.set);
  if (!key) return null;
  return (
    <div
      role="status"
      className="border-warning bg-card text-small rounded-control flex flex-wrap items-center gap-x-3 gap-y-1 border px-3 py-2"
      data-testid="cart-checkout-notice"
    >
      <span className="flex items-start gap-2">
        <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <span>{t(key as never)}</span>
      </span>
      <button
        type="button"
        onClick={() => set(null)}
        className="text-link hover:text-link-hover min-h-11 min-w-11 px-2 font-medium underline underline-offset-4"
      >
        {tc("gotIt")}
      </button>
    </div>
  );
}

function CartSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-busy="true" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <span className="sr-only">{label}</span>
      <div className="border-border bg-card rounded-card h-64 animate-pulse border motion-reduce:animate-none" />
      <div className="border-border bg-card rounded-card h-64 animate-pulse border motion-reduce:animate-none" />
    </div>
  );
}

function EmptyCart() {
  const t = useTranslations("Cart");
  return (
    <div
      className="border-border bg-card rounded-card flex flex-col items-start gap-3 border p-6"
      data-testid="cart-empty"
    >
      <ShoppingCart aria-hidden="true" className="text-muted-foreground size-8" />
      <h2 className="text-heading font-bold">{t("emptyTitle")}</h2>
      <p className="text-muted-foreground">{t("emptyBody")}</p>
      <Link href={routes.home} className={buttonStyles()}>
        {t("continueShopping")}
      </Link>
    </div>
  );
}

function CartLine({
  line,
  busy,
  onQuantity,
  onRemove,
  onAcknowledge,
}: {
  line: CartLineView;
  busy: boolean;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
  onAcknowledge: () => void;
}) {
  const t = useTranslations("Cart");
  const locale = useLocale() as Locale;
  const selectId = useId();
  const number = new Intl.NumberFormat(locale, { numberingSystem: "latn" });
  const title = line.title[locale];
  const money = (n: number) => formatPrice(n, locale);
  const gone = line.status === "unavailable" || line.status === "out_of_stock";
  const note =
    line.status === "unavailable"
      ? t("noteUnavailable")
      : line.status === "out_of_stock"
        ? t("noteOutOfStock")
        : line.status === "reduced"
          ? t("noteReduced", {
              available: line.maxQuantity,
              requested: line.requestedQuantity,
              quantity: line.quantity,
            })
          : null;

  return (
    <li
      className="flex flex-col gap-3 p-4"
      data-testid="cart-line"
      data-product-id={line.productId}
      data-status={line.status}
    >
      <div className="grid grid-cols-[5rem_minmax(0,1fr)] gap-x-4 gap-y-3 sm:grid-cols-[6rem_minmax(0,1fr)_auto]">
        <div className="bg-background rounded-control relative row-span-1 size-20 overflow-hidden sm:size-24">
          {line.image ? (
            <Image
              src={line.image.url}
              alt={line.image.alt[locale]}
              fill
              sizes="96px"
              unoptimized={line.image.url.endsWith(".svg")}
              className={`product-picture object-contain p-2 ${gone ? "opacity-60" : ""}`}
            />
          ) : (
            <div className="text-muted-foreground grid size-full place-items-center">
              <ImageOff aria-hidden="true" className="size-6" />
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          {line.brand ? (
            <p className="text-small text-muted-foreground">{line.brand[locale]}</p>
          ) : null}
          <h3 className="font-semibold break-words">
            {line.slug ? (
              <Link
                href={productHref(line.slug)}
                className="hover:text-link-hover inline-flex min-h-11 items-center underline-offset-4 hover:underline"
              >
                {title}
              </Link>
            ) : (
              title
            )}
          </h3>
          {line.type === "BUNDLE" ? (
            <p className="text-small text-muted-foreground">{t("bundle")}</p>
          ) : null}
          {!gone ? (
            <p className="text-small">
              <bdi className="font-medium">{t("each", { price: money(line.unitPrice) })}</bdi>
              {line.wasPrice !== null ? (
                <>
                  {" "}
                  <bdi className="text-muted-foreground line-through">
                    {t("was", { price: money(line.wasPrice) })}
                  </bdi>
                </>
              ) : null}
            </p>
          ) : null}
          {!gone && line.stockLevel === "low" && line.available !== null ? (
            <p className="text-small text-warning font-medium">
              {t("lowStock", { count: line.available })}
            </p>
          ) : null}
        </div>
        <div className="col-span-2 flex flex-wrap items-end justify-between gap-3 sm:col-span-1 sm:flex-col sm:items-end sm:justify-between">
          {line.maxQuantity > 0 ? (
            <div className="flex flex-col gap-1">
              <label htmlFor={selectId} className="text-small text-muted-foreground">
                {t("quantity")}
              </label>
              <select
                id={selectId}
                aria-label={t("quantityFor", { title })}
                value={line.quantity}
                disabled={busy}
                onChange={(e) => onQuantity(Number(e.target.value))}
                className="rounded-control border-input bg-background text-foreground min-h-11 min-w-20 border px-3"
              >
                {Array.from({ length: line.maxQuantity }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {number.format(n)}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-3">
            {!gone ? (
              <p className="text-end">
                <span className="sr-only">{t("lineTotal")}: </span>
                <bdi className="font-bold" data-testid="cart-line-total">
                  {money(line.lineTotal)}
                </bdi>
              </p>
            ) : null}
            <button
              type="button"
              onClick={onRemove}
              disabled={busy}
              aria-label={t("removeLabel", { title })}
              className="text-muted-foreground hover:text-danger rounded-control inline-flex min-h-11 min-w-11 items-center justify-center gap-1 px-2"
              data-testid="cart-remove"
            >
              <Trash2 aria-hidden="true" className="size-5" />
              <span className="text-small hidden sm:inline">{t("remove")}</span>
            </button>
          </div>
        </div>
      </div>
      {note || line.priceChange ? (
        <div
          className="bg-background rounded-control text-small flex flex-col gap-2 px-3 py-2"
          data-testid="cart-line-notes"
        >
          {note ? (
            <p className="flex items-start gap-2" data-testid="cart-note-stock">
              <CircleAlert aria-hidden="true" className="text-warning mt-0.5 size-4 shrink-0" />
              <span>{note}</span>
            </p>
          ) : null}
          {line.priceChange ? (
            <p className="flex items-start gap-2" data-testid="cart-note-price">
              <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span>
                {t("notePrice", {
                  from: money(line.priceChange.from),
                  to: money(line.priceChange.to),
                })}
              </span>
            </p>
          ) : null}
          {line.status === "unavailable" ? null : (
            <button
              type="button"
              onClick={onAcknowledge}
              disabled={busy}
              aria-label={t("gotItLabel", { title })}
              className="text-link hover:text-link-hover min-h-11 min-w-11 self-start px-1 font-medium underline underline-offset-4"
              data-testid="cart-ack"
            >
              {t("gotIt")}
            </button>
          )}
        </div>
      ) : null}
    </li>
  );
}

function Summary({
  view,
  busy,
  signedIn,
  onAnnounce,
}: {
  view: CartView;
  busy: boolean;
  signedIn: boolean;
  onAnnounce: (message: string) => void;
}) {
  const t = useTranslations("Cart");
  const locale = useLocale() as Locale;
  const selectId = useId();
  const governorate = useDeliveryChoice((s) => s.governorate);
  const setGovernorate = useDeliveryChoice((s) => s.set);
  const money = (n: number) => formatPrice(n, locale);
  const number = new Intl.NumberFormat(locale, { numberingSystem: "latn" });
  const { totals, delivery } = view;
  const total = delivery.status === "ok" ? add(totals.goodsTotal, delivery.fee) : totals.goodsTotal;

  return (
    <aside
      aria-labelledby="cart-summary-heading"
      aria-busy={busy}
      className="border-border bg-card rounded-card flex flex-col gap-4 border p-4 lg:sticky lg:top-[calc(var(--header-sticky-h)+1rem)]"
      data-testid="cart-summary"
    >
      <h2 id="cart-summary-heading" className="text-heading font-bold">
        {t("summaryTitle")}
      </h2>
      <dl className="flex flex-col gap-2">
        <Row label={`${t("goodsTotal")} (${t("itemCount", { count: totals.itemCount })})`}>
          <bdi data-testid="cart-goods-total">{money(totals.subtotal)}</bdi>
        </Row>
        {totals.promoDiscount > 0 ? (
          <Row label={t("promoDiscountRow")}>
            <bdi className="text-success" data-testid="cart-promo-discount">
              {`\u2212${money(totals.promoDiscount)}`}
            </bdi>
          </Row>
        ) : null}
        {totals.savings > 0 ? (
          <Row label={t("savings")}>
            <bdi className="text-success">{money(totals.savings)}</bdi>
          </Row>
        ) : null}
      </dl>

      <PromoBox promo={view.promo} busy={busy} onAnnounce={onAnnounce} />

      <div className="border-border flex flex-col gap-2 border-t pt-4">
        <label htmlFor={selectId} className="text-small font-medium">
          {t("governorate")}
        </label>
        <select
          id={selectId}
          value={governorate ?? ""}
          onChange={(e) => setGovernorate(e.target.value || null)}
          className="rounded-control border-input bg-background text-foreground min-h-11 w-full border px-3"
          data-testid="cart-governorate"
        >
          <option value="">{t("governoratePlaceholder")}</option>
          {sortedGovernorates(locale).map((g) => (
            <option key={g.code} value={g.code}>
              {g.name}
            </option>
          ))}
        </select>
        <DeliveryBlock
          delivery={delivery}
          estimateOnly={view.estimateOnly}
          number={number}
          money={money}
          locale={locale}
          picked={governorate !== null}
        />
      </div>

      <dl className="border-border border-t pt-4">
        <Row
          label={
            delivery.status === "ok"
              ? view.estimateOnly
                ? t("totalEstimate")
                : t("totalFinal")
              : t("totalBeforeDelivery")
          }
          strong
        >
          <bdi data-testid="cart-total">{money(total)}</bdi>
        </Row>
      </dl>

      {view.estimateOnly ? (
        <p className="text-small text-muted-foreground flex items-start gap-2">
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{t("estimateNote")}</span>
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        {totals.purchasableLines > 0 ? (
          <Link
            href={
              signedIn
                ? checkoutRoutes.checkout
                : `${routes.login}?next=${encodeURIComponent(checkoutRoutes.checkout)}`
            }
            className={`${buttonStyles()} w-full`}
            data-testid="cart-checkout"
          >
            {t("checkout")}
          </Link>
        ) : (
          <button
            type="button"
            disabled
            className={`${buttonStyles()} w-full`}
            data-testid="cart-checkout"
          >
            {t("checkout")}
          </button>
        )}
        <p className="text-small text-muted-foreground">
          {signedIn ? t("checkoutNote") : t("checkoutGuestNote")}
        </p>
      </div>
      {!signedIn ? (
        <p className="text-small text-muted-foreground">
          {t.rich("signInHint", {
            link: (chunks) => (
              <Link
                href={routes.login}
                className="inline-link text-link hover:text-link-hover underline underline-offset-4"
              >
                {chunks}
              </Link>
            ),
          })}
        </p>
      ) : null}
    </aside>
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
      className={`flex items-baseline justify-between gap-3 ${strong ? "text-heading font-bold" : ""}`}
    >
      <dt className={strong ? "" : "text-muted-foreground"}>{label}</dt>
      <dd className="text-end font-semibold">{children}</dd>
    </div>
  );
}

function DeliveryBlock({
  delivery,
  estimateOnly,
  number,
  money,
  locale,
  picked,
}: {
  delivery: DeliveryView;
  estimateOnly: boolean;
  number: Intl.NumberFormat;
  money: (n: number) => string;
  locale: Locale;
  picked: boolean;
}) {
  const t = useTranslations("Cart");
  if (delivery.status === "none")
    return picked ? null : <p className="text-small text-muted-foreground">{t("deliveryPick")}</p>;
  if (delivery.status === "error")
    return (
      <p
        role="alert"
        className="text-small text-danger font-medium"
        data-testid="cart-delivery-error"
      >
        {t("deliveryError")}
      </p>
    );
  if (delivery.status === "unavailable")
    return delivery.reason === "no_zone" ? (
      <p className="text-small text-warning font-medium" data-testid="cart-delivery-nozone">
        {t("noZone", { name: governorateName(delivery.governorate, locale) })}
      </p>
    ) : (
      <p className="text-small text-muted-foreground">{t("deliveryPick")}</p>
    );
  return (
    <div className="flex flex-col gap-1" data-testid="cart-delivery">
      <dl>
        <Row label={estimateOnly ? t("deliveryFee") : t("deliveryFeeFinal")}>
          <bdi data-testid="cart-delivery-fee">{money(delivery.fee)}</bdi>
        </Row>
      </dl>
      {delivery.waived ? (
        <p className="text-small text-success font-medium">{t("deliveryWaived")}</p>
      ) : null}
      <p className="text-small text-muted-foreground">
        {delivery.etaMinDays === delivery.etaMaxDays
          ? t("deliveryEtaSame", { days: delivery.etaMinDays })
          : t("deliveryEta", {
              min: number.format(delivery.etaMinDays),
              max: number.format(delivery.etaMaxDays),
            })}
      </p>
      {delivery.amountToFreeShipping !== null ? (
        <p className="text-small" data-testid="cart-amount-to-waive">
          {t("amountToWaive", { amount: money(delivery.amountToFreeShipping) })}
        </p>
      ) : null}
    </div>
  );
}
