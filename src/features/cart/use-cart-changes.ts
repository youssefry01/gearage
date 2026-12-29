"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { CartLineView } from "@/domain/cart";
import type { ActionError } from "@/server/actions/client";
import {
  acknowledgeCartLineAction,
  removeCartLineAction,
  setCartQuantityAction,
} from "./cart.actions";
import { cartKeys } from "./cart-client";
import { useCartStore } from "./store";

type Announce = "announceQuantity" | "announceRemoved" | "announceAcknowledged";

/**
 * Changes to cart lines, for the cart page and the preview under the cart icon: Server Actions for a signed-in cart, the
 * browser's store for a guest's. `announce` is for a polite live region; every change resolves to whether it was saved.
 */
export function useCartChanges(signedIn: boolean) {
  const t = useTranslations("Cart");
  const queryClient = useQueryClient();
  const [announce, setAnnounce] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());

  const refreshAll = () => queryClient.invalidateQueries({ queryKey: cartKeys.all });

  /** One change to one line: server action for a signed-in cart, the browser's store for a guest's. */
  const change = async (
    productId: string,
    message: Announce,
    server: () => Promise<{ serverError?: ActionError } | undefined>,
    local: () => void,
  ): Promise<boolean> => {
    setError(null);
    setPending((p) => new Set(p).add(productId));
    try {
      if (signedIn) {
        const res = await server();
        if (res?.serverError) {
          setError(res.serverError.code === "RATE_LIMITED" ? t("actionLimited") : t("actionError"));
          await refreshAll();
          return false;
        }
      } else local();
      setAnnounce(t(message));
      await refreshAll();
      return true;
    } catch {
      setError(t("actionError"));
      return false;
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

  return { announce, setAnnounce, error, pending, setQuantity, remove, acknowledge };
}
