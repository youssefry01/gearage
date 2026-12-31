"use client";

import { textIn } from "@/i18n/text";
import { useQueryClient } from "@tanstack/react-query";
import { CircleAlert, Info, ShoppingBag } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Button, buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { checkoutRoutes, accountRoutes, routes } from "@/config/routes";
import { checkoutOutcome } from "@/domain/checkout";
import type { PayLater } from "@/domain/protection";
import type { OrderKind } from "@/domain/order";
import type { PaymentMethod } from "@/domain/payment-settings";
import { PAYMOB_TEST_CARD } from "@/domain/paymob-mode";
import { isSafeGatewayUrl, PAYMENT_WINDOW_MINUTES } from "@/domain/payment-view";
import { formatPrice, add } from "@/domain/money";
import {
  AddressForm,
  emptyAddressValues,
  type AddressFormValues,
} from "@/features/account/address-form";
import {
  cartKeys,
  useCartHydrated,
  useCartView,
  useCheckoutNotice,
} from "@/features/cart/cart-client";
import { usePromoChoice } from "@/features/cart/promo-store";
import { Checkbox, FormAlert } from "@/features/auth/form-fields";
import { CodeTerms } from "@/features/gift-cards/code-terms";
import type { Locale } from "@/i18n/locales";
import { Link, useRouter } from "@/i18n/navigation";
import type { ActionError } from "@/server/actions/client";
import type { CartView } from "@/server/services/cart.service";
import { placeOrderAction } from "./checkout.actions";

/** An address as the checkout shows it: text already formatted for the page language on the server. */
export type CheckoutAddress = {
  id: string;
  isDefault: boolean;
  title: string;
  recipient: string | null;
  phone: string;
  lines: string[];
  /** The governorate code: delivery is priced from it. */
  governorate: string;
};

type Props = {
  addresses: CheckoutAddress[];
  max: number;
  defaults: Pick<AddressFormValues, "recipientName" | "phone">;
  /** The ways to pay that are switched on and possible, for goods and for gift cards (ADR 0059). */
  methods: Record<OrderKind, PaymentMethod[]>;
  /** Whether this person may pay later, known before they press the button (ADR 0063). */
  payLater: PayLater;
  /** How long an order waits for a transfer. */
  transferHours: number;
  /** The owner's own terms for codes in this language, or null for the built-in ones. */
  codeTerms: string | null;
  /** The part of the cart the shopper chose to pay for, when they chose. */
  only: OrderKind | null;
  /** The gateway runs with test keys: say so, and which card works, before anyone types a real one. */
  cardTestMode: boolean;
};

/**
 * The checkout page body (ADR 0034): address, payment, the items as the server priced
 * them, the terms, and "Place order". Nothing here decides money: the totals are the server's priced cart for the
 * ADDRESS picked, and the order is created by `placeOrderAction`, which reads the cart and every price again, so the
 * only figure the browser sends is the total it SAW (`expectedTotal`). A key generated once per page load makes a
 * double click or a retry one order. A refusal that changes the figures sends the shopper back to the cart with one
 * calm message (decision 31f); nothing is ever charged at a price they did not see.
 */
export function CheckoutBody({
  addresses,
  max,
  defaults,
  methods,
  payLater,
  transferHours,
  codeTerms,
  only,
  cardTestMode,
}: Props) {
  const t = useTranslations("Checkout");
  const tc = useTranslations("Cart");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const queryClient = useQueryClient();
  const hydrated = useCartHydrated();
  const [selectedId, setSelectedId] = useState<string | null>(
    () => (addresses.find((a) => a.isDefault) ?? addresses[0])?.id ?? null,
  );
  const selected = addresses.find((a) => a.id === selectedId) ?? null;
  const [kind, setKind] = useState<OrderKind>(only ?? "goods");
  const digital = kind === "codes";
  const { query, signedIn } = useCartView(
    hydrated,
    digital ? null : (selected?.governorate ?? null),
    kind,
  );
  const clearPromo = usePromoChoice((s) => s.clear);
  const setCartNotice = useCheckoutNotice((s) => s.set);
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [acceptedCodes, setAcceptedCodes] = useState(false);
  const [picked, setMethod] = useState<PaymentMethod | null>(null);
  const offered = methods[kind];
  const [errorKey, setErrorKey] = useState<string | null>(null);
  // One key per page load: a retry or a double click with the same key is ONE order (ADR 0033 item 9).
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const errorRef = useRef<HTMLDivElement>(null);

  // After "Add a new address" the page refreshes and the new card arrives: select it.
  const knownIds = useRef(new Set(addresses.map((a) => a.id)));
  useEffect(() => {
    const fresh = addresses.find((a) => !knownIds.current.has(a.id));
    knownIds.current = new Set(addresses.map((a) => a.id));
    if (fresh) setSelectedId(fresh.id);
    else if (selectedId && !addresses.some((a) => a.id === selectedId))
      setSelectedId((addresses.find((a) => a.isDefault) ?? addresses[0])?.id ?? null);
  }, [addresses, selectedId]);

  useEffect(() => {
    if (errorKey) errorRef.current?.focus();
  }, [errorKey]);

  const view = query.data;
  // `/checkout` without a choice: a cart with only gift cards is about those.
  if (!only && kind === "goods" && view && !query.isPlaceholderData)
    if (view.kinds.goods === 0 && view.kinds.codes > 0) setKind("codes");
  const money = (n: number) => formatPrice(n, locale);

  let body: React.ReactNode;
  if (!hydrated || (query.isPending && !view)) {
    body = <CheckoutSkeleton label={t("loading")} />;
  } else if (query.isError && !view) {
    body = (
      <p role="alert" className="text-danger">
        {t("errors.generic")}
      </p>
    );
  } else if (view && view.lines.length === 0) {
    body = <EmptyCheckout />;
  } else if (view) {
    const problems =
      view.lines.some((l) => l.status !== "ok") || view.totals.purchasableLines === 0;
    const promoOk = view.promo.status === "none" || view.promo.status === "applied";
    const delivery = view.delivery;
    const total = digital
      ? view.totals.goodsTotal
      : delivery.status === "ok"
        ? add(view.totals.goodsTotal, delivery.fee)
        : null;
    // Why this order cannot be paid later, in words, or null. The server decides again when the order is placed.
    const tooLarge = payLater.max !== null && total !== null && total > payLater.max;
    const later =
      payLater.issue !== null
        ? t(`errors.${checkoutOutcome({ issue: payLater.issue }).messageKey}`)
        : tooLarge
          ? t("payLaterMax", { max: money(payLater.max!) })
          : null;
    const whyNot = (m: PaymentMethod) =>
      m === "CARD" && payLater.issue !== "orders_blocked" ? null : later;
    const usable = offered.filter((m) => whyNot(m) === null);
    const method = picked && usable.includes(picked) ? picked : (usable[0] ?? null);
    const ready =
      signedIn &&
      view.mode === "user" &&
      !problems &&
      promoOk &&
      (digital || (selected !== null && delivery.status === "ok")) &&
      total !== null &&
      method !== null &&
      accepted &&
      (!digital || acceptedCodes) &&
      !placing &&
      !query.isFetching;

    const place = async () => {
      if (!ready || total === null || method === null) return;
      setPlacing(true);
      setErrorKey(null);
      const res = await placeOrderAction({
        kind,
        addressId: digital ? null : (selected?.id ?? null),
        acceptedCodeTerms: digital && acceptedCodes,
        promoCode: view.promo.status === "applied" ? view.promo.code : null,
        expectedTotal: total,
        idempotencyKey,
        acceptedTerms: true,
        locale,
        paymentMethod: method,
      });
      if (res?.data) {
        // The code is used up with the order (gift cards never take one). Keep `placing` on while we leave.
        if (!digital) clearPromo();
        await queryClient.invalidateQueries({ queryKey: cartKeys.all });
        const { orderId, redirectUrl } = res.data;
        if (res.data.method === "CARD") {
          // The order exists and its stock is held. Leave for the gateway's page; if it could not be opened, the
          // payment page offers "Pay now" (the order is never lost to a slow gateway).
          if (redirectUrl && isSafeGatewayUrl(redirectUrl, window.location.origin)) {
            window.location.assign(redirectUrl);
            return;
          }
          router.push(checkoutRoutes.paymentReturn(orderId));
          return;
        }
        router.push(checkoutRoutes.confirmation(orderId));
        return;
      }
      const err: ActionError | undefined = res?.serverError;
      const outcome = checkoutOutcome(res?.validationErrors ? { code: "VALIDATION_FAILED" } : err);
      if (outcome.clearPromo) clearPromo();
      if (outcome.toCart) {
        // Nothing was ordered: show the new figures where the shopper can read them, with the reason.
        setCartNotice(outcome.messageKey);
        await queryClient.invalidateQueries({ queryKey: cartKeys.all });
        router.push(routes.cart);
        return;
      }
      if (outcome.messageKey === "signedOut") {
        router.replace(`${routes.login}?next=${encodeURIComponent(checkoutRoutes.checkout)}`);
        return;
      }
      if (outcome.messageKey === "addressUnavailable") router.refresh();
      setErrorKey(outcome.messageKey);
      setPlacing(false);
    };

    body = (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          {problems ? (
            <div
              role="alert"
              className="border-warning bg-card rounded-panel flex flex-col items-start gap-2 border p-4"
              data-testid="checkout-problem"
            >
              <h2 className="text-heading flex items-center gap-2 font-bold">
                <CircleAlert aria-hidden="true" className="size-5 shrink-0" />
                {t("problemTitle")}
              </h2>
              <p className="text-muted-foreground">{t("problemBody")}</p>
              <Link href={routes.cart} className={buttonStyles()}>
                {t("backToCart")}
              </Link>
            </div>
          ) : null}

          {view.kinds[digital ? "goods" : "codes"] > 0 ? (
            <p
              className="border-border bg-card rounded-control text-small flex flex-wrap items-center gap-x-3 gap-y-1 border px-4 py-2"
              data-testid="checkout-other-kind"
            >
              <span>{t(digital ? "otherGoods" : "otherCodes")}</span>
              <Link
                href={routes.cart}
                className="text-link hover:text-link-hover inline-flex min-h-11 items-center underline underline-offset-4"
              >
                {t("backToCart")}
              </Link>
            </p>
          ) : null}

          {digital ? (
            <section
              aria-labelledby="checkout-codes-heading"
              className="border-border bg-card rounded-panel flex flex-col gap-1 border p-4 sm:p-6"
              data-testid="checkout-codes"
            >
              <h2 id="checkout-codes-heading" className="text-heading font-semibold">
                {t("codesTitle")}
              </h2>
              <p className="text-muted-foreground">{t("codesBody")}</p>
            </section>
          ) : (
            <section
              aria-labelledby="checkout-address-heading"
              className="border-border bg-card rounded-panel flex flex-col gap-4 border p-4 sm:p-6"
              data-testid="checkout-address"
            >
              <div className="flex flex-col gap-1">
                <h2 id="checkout-address-heading" className="text-heading font-semibold">
                  {t("stepAddress")}
                </h2>
                <p className="text-small text-muted-foreground">{t("addressIntro")}</p>
              </div>
              {addresses.length === 0 && !adding ? (
                <p className="text-muted-foreground" data-testid="checkout-no-address">
                  {t("addressNone")}
                </p>
              ) : null}
              {addresses.length > 0 ? (
                <fieldset className="flex flex-col gap-3">
                  <legend className="sr-only">{t("addressLegend")}</legend>
                  {addresses.map((a) => (
                    <label
                      key={a.id}
                      className={`rounded-control flex min-h-11 cursor-pointer items-start gap-3 border p-3 ${
                        a.id === selectedId
                          ? "border-primary bg-accent"
                          : "border-border hover:border-primary"
                      }`}
                    >
                      <span className="relative -ms-2 -mt-2 size-11 shrink-0">
                        <input
                          type="radio"
                          name="address"
                          value={a.id}
                          checked={a.id === selectedId}
                          onChange={() => setSelectedId(a.id)}
                          className="peer absolute inset-0 size-full cursor-pointer opacity-0"
                          data-testid="checkout-address-option"
                        />
                        <span
                          aria-hidden
                          className="border-input bg-background peer-checked:border-primary peer-focus-visible:ring-ring pointer-events-none absolute start-3 top-3 flex size-5 items-center justify-center rounded-full border peer-focus-visible:ring-2 [&>span]:hidden peer-checked:[&>span]:block"
                        >
                          <span className="bg-primary size-2.5 rounded-full" />
                        </span>
                      </span>
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="font-semibold">
                          {a.title}
                          {a.isDefault ? (
                            <span className="text-small text-muted-foreground ms-2 font-normal">
                              {t("addressDefault")}
                            </span>
                          ) : null}
                        </span>
                        {a.recipient ? <span className="text-small">{a.recipient}</span> : null}
                        <span className="text-small text-muted-foreground" dir="ltr">
                          {a.phone}
                        </span>
                        {a.lines.map((line) => (
                          <span key={line} className="text-small text-muted-foreground">
                            {line}
                          </span>
                        ))}
                      </span>
                    </label>
                  ))}
                </fieldset>
              ) : null}

              {adding ? (
                <AddressForm
                  locale={locale}
                  mode="add"
                  initial={emptyAddressValues(defaults)}
                  showMakeDefault={addresses.length > 0}
                  onSaved={() => {
                    setAdding(false);
                    setNotice(t("addressAdded"));
                    router.refresh();
                  }}
                  onCancel={() => setAdding(false)}
                />
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  {addresses.length < max ? (
                    <Button
                      variant="secondary"
                      onClick={() => setAdding(true)}
                      data-testid="checkout-add-address"
                    >
                      {t("addAddress")}
                    </Button>
                  ) : null}
                  <Link
                    href={accountRoutes.addresses}
                    className="text-link hover:text-link-hover inline-flex min-h-11 items-center underline underline-offset-4"
                  >
                    {t("manageAddresses")}
                  </Link>
                </div>
              )}
              <p role="status" className="text-small text-muted-foreground empty:hidden">
                {notice}
              </p>
            </section>
          )}

          <section
            aria-labelledby="checkout-payment-heading"
            className="border-border bg-card rounded-panel flex flex-col gap-2 border p-4 sm:p-6"
            data-testid="checkout-payment"
          >
            <h2 id="checkout-payment-heading" className="text-heading font-semibold">
              {t("stepPayment")}
            </h2>
            {offered.length === 0 ? (
              <p role="alert" className="text-warning font-medium" data-testid="checkout-no-method">
                {t("paymentNone")}
              </p>
            ) : offered.length > 1 || offered[0] !== "COD" ? (
              <fieldset className="flex flex-col gap-3">
                <legend className="sr-only">{t("paymentLegend")}</legend>
                {offered.map((m) => (
                  <PaymentChoice
                    key={m}
                    value={m}
                    checked={method === m}
                    disabled={whyNot(m) !== null}
                    onSelect={() => setMethod(m)}
                    title={t(`payment${NAME[m]}`)}
                    body={
                      whyNot(m) ??
                      t(`payment${NAME[m]}Body`, {
                        minutes: PAYMENT_WINDOW_MINUTES,
                        hours: transferHours,
                      })
                    }
                  />
                ))}
                {cardTestMode && offered.includes("CARD") ? (
                  <p
                    className="border-warning rounded-control text-small border p-3"
                    data-testid="checkout-card-test-mode"
                  >
                    {t.rich("paymentTest", {
                      ...PAYMOB_TEST_CARD,
                      v: (chunks) => (
                        <bdi dir="ltr" className="font-semibold whitespace-nowrap">
                          {chunks}
                        </bdi>
                      ),
                    })}
                  </p>
                ) : null}
              </fieldset>
            ) : (
              <>
                <p className="font-semibold">{t("paymentCod")}</p>
                <p className="text-small text-muted-foreground">
                  {whyNot("COD") ?? t("paymentCodBody")}
                </p>
              </>
            )}
          </section>

          <section
            aria-labelledby="checkout-items-heading"
            className="border-border bg-card rounded-panel flex flex-col gap-3 border p-4 sm:p-6"
            data-testid="checkout-items"
          >
            <h2 id="checkout-items-heading" className="text-heading font-semibold">
              {t("stepReview")}
            </h2>
            <ul className="divide-border flex flex-col divide-y">
              {view.lines.map((l) => (
                <li
                  key={l.productId}
                  className="flex items-baseline justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-medium break-words">{textIn(l.title, locale)}</span>
                    <span className="text-small text-muted-foreground">
                      {t("itemQty", { count: l.quantity })}
                      {l.type === "BUNDLE" ? ` · ${t("bundleTag")}` : ""}
                    </span>
                  </span>
                  <bdi className="font-semibold tabular-nums">{money(l.lineTotal)}</bdi>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside
          aria-labelledby="checkout-summary-heading"
          aria-busy={query.isFetching}
          className="border-border bg-card rounded-panel flex flex-col gap-4 border p-4 lg:sticky lg:top-[calc(var(--header-sticky-h)+1rem)]"
          data-testid="checkout-summary"
        >
          <h2 id="checkout-summary-heading" className="text-heading font-semibold">
            {t("summaryTitle")}
          </h2>
          <dl className="flex flex-col gap-2">
            <SummaryRow label={t("itemsRow", { count: view.totals.itemCount })}>
              <bdi data-testid="checkout-goods-total">{money(view.totals.subtotal)}</bdi>
            </SummaryRow>
            {view.totals.promoDiscount > 0 && view.promo.status === "applied" ? (
              <SummaryRow label={t("discountRow", { code: view.promo.code })}>
                <bdi className="text-success" data-testid="checkout-promo-discount">
                  {`\u2212${money(view.totals.promoDiscount)}`}
                </bdi>
              </SummaryRow>
            ) : null}
            {digital ? null : (
              <DeliveryRow view={view} hasAddress={selected !== null} money={money} />
            )}
          </dl>
          {digital ? null : (
            <DeliveryNote view={view} hasAddress={selected !== null} locale={locale} />
          )}
          <dl className="border-border border-t pt-4">
            <SummaryRow
              label={view.estimateOnly && total !== null ? tc("totalEstimate") : tc("totalFinal")}
              strong
            >
              <bdi data-testid="checkout-total">{money(total ?? view.totals.goodsTotal)}</bdi>
            </SummaryRow>
          </dl>
          {view.estimateOnly ? (
            <p className="text-small text-muted-foreground flex items-start gap-2">
              <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span>{tc("estimateNote")}</span>
            </p>
          ) : null}

          {digital ? (
            <>
              <CodeTerms own={codeTerms} />
              <Checkbox
                id="checkout-code-terms"
                checked={acceptedCodes}
                onChange={(e) => setAcceptedCodes(e.target.checked)}
                data-testid="checkout-code-terms"
              >
                {t("codeTermsLabel")}
              </Checkbox>
            </>
          ) : null}
          <Checkbox
            id="checkout-terms"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
            data-testid="checkout-terms"
          >
            {t.rich("termsLabel", {
              terms: (chunks) => (
                <Link
                  href={routes.terms}
                  target="_blank"
                  rel="noopener"
                  className="inline-link text-link hover:text-link-hover underline underline-offset-4"
                >
                  {chunks}
                </Link>
              ),
              privacy: (chunks) => (
                <Link
                  href={routes.privacy}
                  target="_blank"
                  rel="noopener"
                  className="inline-link text-link hover:text-link-hover underline underline-offset-4"
                >
                  {chunks}
                </Link>
              ),
            })}
          </Checkbox>

          <div
            ref={errorRef}
            tabIndex={-1}
            className="rounded-control focus-visible:ring-ring empty:hidden focus-visible:ring-2"
          >
            {errorKey ? <FormAlert>{t(`errors.${errorKey}` as never)}</FormAlert> : null}
          </div>

          <div className="flex flex-col gap-2">
            <Button
              onClick={() => void place()}
              disabled={!ready}
              className="w-full"
              data-testid="checkout-place-order"
            >
              {placing
                ? method === "CARD"
                  ? t("placingCard")
                  : t("placing")
                : method === "CARD"
                  ? t("placeOrderCard")
                  : t("placeOrder")}
            </Button>
            <p className="text-small text-muted-foreground">
              {!accepted || (digital && !acceptedCodes)
                ? t("termsHint")
                : method === "CARD"
                  ? t("placeOrderNoteCard")
                  : method === "TRANSFER"
                    ? t("placeOrderNoteTransfer")
                    : t("placeOrderNote")}
            </p>
          </div>
        </aside>
      </div>
    );
  }

  return <div data-testid="checkout-body">{body}</div>;
}

const NAME = { COD: "Cod", CARD: "Card", TRANSFER: "Transfer" } as const;

/** One payment method as a large radio row (44px+ target, the real input covers the row's marker). */
function PaymentChoice({
  value,
  checked,
  disabled,
  onSelect,
  title,
  body,
}: {
  value: PaymentMethod;
  checked: boolean;
  /** Cannot be chosen for this order; `body` says why. */
  disabled: boolean;
  onSelect: () => void;
  title: string;
  body: string;
}) {
  return (
    <label
      className={`rounded-control flex min-h-11 items-start gap-3 border p-3 ${
        disabled
          ? "border-border cursor-not-allowed"
          : checked
            ? "border-primary bg-accent cursor-pointer"
            : "border-border hover:border-primary cursor-pointer"
      }`}
    >
      <span className="relative -ms-2 -mt-2 size-11 shrink-0">
        <input
          type="radio"
          name="payment-method"
          disabled={disabled}
          value={value}
          checked={checked}
          onChange={onSelect}
          className="peer absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
          data-testid={`checkout-method-${value.toLowerCase()}`}
        />
        <span
          aria-hidden
          className="border-input bg-background peer-checked:border-primary peer-focus-visible:ring-ring pointer-events-none absolute start-3 top-3 flex size-5 items-center justify-center rounded-full border peer-focus-visible:ring-2 peer-disabled:opacity-40 [&>span]:hidden peer-checked:[&>span]:block"
        >
          <span className="bg-primary size-2.5 rounded-full" />
        </span>
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className={`font-semibold ${disabled ? "text-muted-foreground" : ""}`}>{title}</span>
        <span className="text-small text-muted-foreground">{body}</span>
      </span>
    </label>
  );
}

/** The delivery fee row (inside the summary's list). Nothing is drawn until the address has a priced zone. */
function DeliveryRow({
  view,
  hasAddress,
  money,
}: {
  view: CartView;
  hasAddress: boolean;
  money: (n: number) => string;
}) {
  const t = useTranslations("Checkout");
  const d = view.delivery;
  if (!hasAddress || d.status !== "ok") return null;
  return (
    <SummaryRow label={t("deliveryRow")}>
      <bdi data-testid="checkout-delivery-fee">{d.waived ? t("deliveryFree") : money(d.fee)}</bdi>
    </SummaryRow>
  );
}

/** What to say about delivery below the list: the estimate, or why there is no fee yet. */
function DeliveryNote({
  view,
  hasAddress,
  locale,
}: {
  view: CartView;
  hasAddress: boolean;
  locale: Locale;
}) {
  const t = useTranslations("Checkout");
  const tc = useTranslations("Cart");
  const number = new Intl.NumberFormat(locale, { numberingSystem: "latn" });
  const d = view.delivery;
  if (!hasAddress || d.status === "none")
    return <p className="text-small text-muted-foreground">{t("deliveryPick")}</p>;
  if (d.status === "error")
    return (
      <p role="alert" className="text-small text-danger font-medium">
        {t("deliveryError")}
      </p>
    );
  if (d.status === "unavailable")
    return (
      <p className="text-small text-warning font-medium" data-testid="checkout-delivery-nozone">
        {t("deliveryNoZone")}
      </p>
    );
  return (
    <p className="text-small text-muted-foreground" data-testid="checkout-delivery-eta">
      {d.etaMinDays === d.etaMaxDays
        ? tc("deliveryEtaSame", { days: d.etaMinDays })
        : tc("deliveryEta", { min: number.format(d.etaMinDays), max: number.format(d.etaMaxDays) })}
    </p>
  );
}

function SummaryRow({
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

function CheckoutSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-busy="true" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <span className="sr-only">{label}</span>
      <div className="border-border bg-card rounded-panel h-64 animate-pulse border motion-reduce:animate-none" />
      <div className="border-border bg-card rounded-panel h-64 animate-pulse border motion-reduce:animate-none" />
    </div>
  );
}

function EmptyCheckout() {
  const t = useTranslations("Checkout");
  return (
    <EmptyState
      icon={ShoppingBag}
      title={t("emptyTitle")}
      body={t("emptyBody")}
      testId="checkout-empty"
    >
      <Link href={routes.home} className={buttonStyles()}>
        {t("continueShopping")}
      </Link>
    </EmptyState>
  );
}
