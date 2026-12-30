"use client";

import { textIn } from "@/i18n/text";
import { ImageOff, ShoppingBag, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { buttonStyles } from "@/components/ui/button";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { checkoutRoutes, routes } from "@/config/routes";
import { productHref } from "@/domain/catalog";
import { formatPrice } from "@/domain/money";
import type { Locale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import { useCartHydrated, useCartView } from "./cart-client";
import { useCartChanges } from "./use-cart-changes";

/** Lines shown before "+N more"; the cart page has them all. */
const MAX_LINES = 4;

/**
 * What is in the cart, under the cart icon, while a mouse rests on it. The figures are the server's, asked for when it
 * opens. Quantities can be changed and lines removed here. It only repeats the cart page, which the icon links to, so touch and keyboard users miss nothing.
 */
export function CartPreview() {
  const t = useTranslations("Cart");
  const locale = useLocale() as Locale;
  const { query, signedIn } = useCartView(useCartHydrated());
  const { announce, error, pending, setQuantity, remove } = useCartChanges(signedIn);
  const view = query.data;
  const money = (n: number) => formatPrice(n, locale);

  if (!view)
    return (
      <div aria-busy="true" className="flex flex-col gap-3 p-4">
        {[0, 1].map((i) => (
          <div key={i} className="flex gap-3">
            <span className="bg-secondary rounded-control size-14 motion-safe:animate-pulse" />
            <span className="bg-secondary mt-1 h-4 flex-1 rounded-full motion-safe:animate-pulse" />
          </div>
        ))}
        <p className="text-small text-muted-foreground">
          {t(query.isError ? "loadError" : "loading")}
        </p>
      </div>
    );

  if (view.lines.length === 0)
    return (
      <div className="flex flex-col items-center gap-2 px-6 py-8 text-center">
        <ShoppingBag aria-hidden className="text-muted-foreground size-7" strokeWidth={1.5} />
        <p className="font-medium">{t("emptyTitle")}</p>
        <p className="text-small text-muted-foreground">{t("emptyBody")}</p>
      </div>
    );

  const shown = view.lines.slice(0, MAX_LINES);
  const more = view.lines.length - shown.length;
  return (
    <>
      <p role="status" className="sr-only">
        {announce}
      </p>
      {error ? (
        <p role="alert" className="text-small text-danger px-4 pt-3 font-medium">
          {error}
        </p>
      ) : null}
      <ul className="flex max-h-[25rem] flex-col overflow-y-auto p-2">
        {shown.map((line) => {
          const gone = line.status === "unavailable" || line.status === "out_of_stock";
          const title = textIn(line.title, locale);
          return (
            <li key={line.productId} className="flex gap-3 p-2">
              <span className="bg-secondary rounded-control relative grid size-16 shrink-0 place-items-center overflow-hidden">
                {line.image ? (
                  <Image
                    src={line.image.url}
                    alt=""
                    fill
                    sizes="64px"
                    unoptimized={line.image.url.endsWith(".svg")}
                    className={`product-picture object-contain p-1 ${gone ? "opacity-60" : ""}`}
                  />
                ) : (
                  <ImageOff aria-hidden className="text-muted-foreground size-5" />
                )}
              </span>
              <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5">
                <div className="flex items-start gap-1">
                  {line.slug ? (
                    <Link
                      href={productHref(line.slug)}
                      className="text-small line-clamp-2 min-w-0 flex-1 font-medium underline-offset-4 hover:underline"
                    >
                      {title}
                    </Link>
                  ) : (
                    <span className="text-small line-clamp-2 min-w-0 flex-1 font-medium">
                      {title}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => void remove(line)}
                    aria-label={t("removeLabel", { title })}
                    aria-busy={pending.has(line.productId)}
                    className="text-muted-foreground hover:bg-accent hover:text-danger duration-fast -me-1 -mt-1 inline-flex size-8 shrink-0 items-center justify-center rounded-full transition-colors"
                    data-testid="cart-preview-remove"
                  >
                    <Trash2 aria-hidden className="size-4" />
                  </button>
                </div>
                {gone ? (
                  <p className="text-small text-muted-foreground">
                    {t(line.status === "unavailable" ? "noteUnavailable" : "noteOutOfStock")}
                  </p>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <QuantityStepper
                      value={line.quantity}
                      max={line.maxQuantity}
                      onChange={(quantity) => setQuantity(line, quantity)}
                      title={title}
                      label={t("quantityFor", { title })}
                      settleMs={350}
                      size="sm"
                      className="text-small"
                    />
                    <bdi className="text-small font-medium">{money(line.lineTotal)}</bdi>
                  </div>
                )}
              </div>
            </li>
          );
        })}
        {more > 0 ? (
          <li className="text-small text-muted-foreground px-2 py-1">
            {t("previewMore", { count: more })}
          </li>
        ) : null}
      </ul>
      <div className="border-border flex flex-col gap-3 border-t p-4">
        <p className="flex items-baseline justify-between gap-3">
          <span className="text-small text-muted-foreground">{t("goodsTotal")}</span>
          <bdi className="text-heading font-semibold">{money(view.totals.goodsTotal)}</bdi>
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Link href={routes.cart} className={buttonStyles({ variant: "secondary" })}>
            {t("previewCart")}
          </Link>
          <Link href={checkoutRoutes.checkout} className={buttonStyles()}>
            {t("panelCheckout")}
          </Link>
        </div>
      </div>
    </>
  );
}
