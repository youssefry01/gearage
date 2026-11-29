"use client";

import { ShoppingCart } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import { buttonStyles } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { clampQuantity, purchasableLimit } from "@/domain/stock";
import { useAccountStateStore } from "@/features/account/account-state-store";
import { addToCartAction } from "@/features/cart/cart.actions";
import { cartKeys } from "@/features/cart/cart-client";
import { useCartStore } from "@/features/cart/store";
import { Link } from "@/i18n/navigation";

type Notice =
  | { kind: "added"; count: number }
  | { kind: "max"; max: number }
  | { kind: "error"; message: "cartUnavailable" | "cartFull" | "cartError" };

/**
 * Quantity picker + add button. The picker offers at most min(stock, per-order cap); adding clamps against what is
 * already in the cart. A signed-in shopper's cart is the server's (the action re-checks stock and the 10-per-line cap
 * itself); a guest's is the browser's. `price` is what the page showed: it is remembered only so the cart can say
 * "Price changed" if it moves. Stock is re-validated at checkout (M6b); a client can never be trusted with it. The
 * outcome is announced in a polite live region.
 */
export function AddToCart({
  productId,
  available,
  price,
}: {
  productId: string;
  available: number | null;
  price: number;
}) {
  const t = useTranslations("Product");
  const locale = useLocale();
  const limit = purchasableLimit(available);
  const selectId = useId();
  const [qty, setQty] = useState(1);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);
  const queryClient = useQueryClient();
  const number = new Intl.NumberFormat(locale, { numberingSystem: "latn" });

  if (limit === 0) {
    return (
      <button type="button" disabled className={`${buttonStyles({ variant: "secondary" })} w-full`}>
        {t("unavailable")}
      </button>
    );
  }

  const addServer = async () => {
    const res = await addToCartAction({ productId, quantity: qty, seenPrice: price });
    if (res?.data) {
      setNotice(
        res.data.capped ? { kind: "max", max: res.data.max } : { kind: "added", count: qty },
      );
      await queryClient.invalidateQueries({ queryKey: cartKeys.all });
      return;
    }
    const issue = res?.serverError?.issue;
    if (res?.serverError?.code === "UNAUTHENTICATED")
      void useAccountStateStore.getState().refresh();
    setNotice({
      kind: "error",
      message:
        issue === "product_unavailable" || issue === "out_of_stock"
          ? "cartUnavailable"
          : issue === "cart_full"
            ? "cartFull"
            : "cartError",
    });
  };

  const addLocal = async () => {
    // The header's cart link rehydrates the persisted cart on mount; do it here too so a fast click never
    // overwrites what was already saved.
    await Promise.resolve(useCartStore.persist.rehydrate());
    const store = useCartStore.getState();
    const room = limit - (store.lines[productId] ?? 0);
    const toAdd = clampQuantity(qty, room);
    if (toAdd === 0) {
      setNotice({ kind: "max", max: limit });
      return;
    }
    if (!store.add(productId, toAdd, price)) {
      setNotice({ kind: "error", message: "cartFull" });
      return;
    }
    setNotice({ kind: "added", count: toAdd });
  };

  const add = async () => {
    setBusy(true);
    try {
      // The header may not have answered "who is signed in" yet; adding to the wrong cart would lose the add.
      if (useAccountStateStore.getState().status === "unknown")
        await useAccountStateStore.getState().refresh();
      if (useAccountStateStore.getState().status === "signed-in") await addServer();
      else await addLocal();
    } catch {
      setNotice({ kind: "error", message: "cartError" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={selectId} className="text-small text-muted-foreground">
            {t("quantity")}
          </label>
          <select
            id={selectId}
            value={qty}
            onChange={(e) => setQty(Number(e.target.value))}
            className="rounded-control border-input bg-background text-foreground min-h-11 min-w-20 border px-3"
          >
            {Array.from({ length: limit }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {number.format(n)}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() => void add()}
          disabled={busy}
          className={`${buttonStyles()} min-w-48 flex-1`}
          data-testid="add-to-cart"
        >
          <ShoppingCart aria-hidden="true" className="size-5" />
          {t("addToCart")}
        </button>
      </div>
      <p className="text-small text-muted-foreground">
        {t("maxPerOrder", { max: number.format(limit) })}
      </p>
      <p role="status" className="text-small min-h-6 font-medium">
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
    </div>
  );
}
