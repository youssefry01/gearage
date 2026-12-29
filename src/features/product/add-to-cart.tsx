"use client";

import { ShoppingBag } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { useId, useRef, useState } from "react";
import { buttonStyles } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { formatPrice } from "@/domain/money";
import { purchasableLimit } from "@/domain/stock";
import { addToCart, type AddOutcome } from "@/features/cart/add-to-cart";
import { useAddedPanel } from "@/features/cart/added-panel";
import { cartKeys } from "@/features/cart/cart-client";
import type { Locale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import { BuyBar } from "./buy-bar";

/**
 * Quantity picker + add button. The picker offers at most min(stock, per-order cap); adding clamps against what is
 * already in the cart. A signed-in shopper's cart is the server's (the action re-checks stock and the 10-per-line cap
 * itself); a guest's is the browser's. `price` is what the page showed: it is remembered only so the cart can say
 * "Price changed" if it moves. Stock is re-validated at checkout; a client can never be trusted with it. The
 * outcome is announced in a polite live region.
 */
export function AddToCart({
  productId,
  title,
  image,
  available,
  price,
}: {
  productId: string;
  title: string;
  image: string | null;
  available: number | null;
  price: number;
}) {
  const t = useTranslations("Product");
  const locale = useLocale();
  const limit = purchasableLimit(available);
  const selectId = useId();
  const [qty, setQty] = useState(1);
  const [notice, setNotice] = useState<AddOutcome | null>(null);
  const [busy, setBusy] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const queryClient = useQueryClient();
  const number = new Intl.NumberFormat(locale, { numberingSystem: "latn" });

  if (limit === 0) {
    return (
      <button type="button" disabled className={`${buttonStyles({ variant: "secondary" })} w-full`}>
        {t("unavailable")}
      </button>
    );
  }

  const add = async () => {
    if (busy) return;
    setBusy(true);
    const outcome = await addToCart({ productId, quantity: qty, price, limit });
    setNotice(outcome);
    if (outcome.kind === "added")
      useAddedPanel.getState().show({ title, image, price, quantity: outcome.count });
    await queryClient.invalidateQueries({ queryKey: cartKeys.all });
    setBusy(false);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={selectId} className="text-muted-foreground text-xs">
            {t("quantity")}
          </label>
          <select
            id={selectId}
            value={qty}
            onChange={(e) => setQty(Number(e.target.value))}
            className="border-input bg-background text-foreground min-h-12 min-w-20 rounded-full border px-4"
          >
            {Array.from({ length: limit }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {number.format(n)}
              </option>
            ))}
          </select>
        </div>
        <button
          ref={button}
          type="button"
          onClick={() => void add()}
          aria-busy={busy} // not `disabled`: that would drop the keyboard focus
          className={`${buttonStyles({ size: "lg" })} min-w-48 flex-1`}
          data-testid="add-to-cart"
        >
          <ShoppingBag aria-hidden="true" className="size-5" strokeWidth={1.75} />
          {t("addToCart")}
        </button>
      </div>
      <p className="text-muted-foreground text-xs">
        {t("maxPerOrder", { max: number.format(limit) })}
      </p>
      <p role="status" className="text-small font-medium empty:hidden">
        {notice?.kind === "added" ? (
          <span className="text-success">
            {t("addedToCart", { count: notice.count })}{" "}
            <Link
              href={routes.cart}
              className="text-link hover:text-link-hover underline underline-offset-4"
            >
              {t("viewCart")}
            </Link>
          </span>
        ) : notice?.kind === "max" ? (
          <span className="text-warning">{t("cartMax", { max: notice.max })}</span>
        ) : notice?.kind === "error" ? (
          <span className="text-danger">{t(notice.message)}</span>
        ) : null}
      </p>
      <BuyBar
        watch={button}
        title={title}
        price={formatPrice(price, locale as Locale)}
        busy={busy}
        onAdd={() => void add()}
      />
    </div>
  );
}
