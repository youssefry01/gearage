"use client";

import { clampQuantity } from "@/domain/stock";
import { useAccountStateStore } from "@/features/account/account-state-store";
import { addToCartAction } from "./cart.actions";
import { useCartStore } from "./store";

export type AddOutcome =
  | { kind: "added"; count: number }
  | { kind: "max"; max: number }
  | { kind: "error"; message: "cartUnavailable" | "cartFull" | "cartError" };

type Line = { productId: string; quantity: number; price: number; limit: number };

async function addServer({ productId, quantity, price }: Line): Promise<AddOutcome> {
  const res = await addToCartAction({ productId, quantity, seenPrice: price });
  if (res?.data)
    return res.data.capped
      ? { kind: "max", max: res.data.max }
      : { kind: "added", count: quantity };
  if (res?.serverError?.code === "UNAUTHENTICATED") void useAccountStateStore.getState().refresh();
  const issue = res?.serverError?.issue;
  return {
    kind: "error",
    message:
      issue === "product_unavailable" || issue === "out_of_stock"
        ? "cartUnavailable"
        : issue === "cart_full"
          ? "cartFull"
          : "cartError",
  };
}

async function addLocal({ productId, quantity, price, limit }: Line): Promise<AddOutcome> {
  // The header's cart link rehydrates the persisted cart on mount; do it here too so a fast click never overwrites
  // what was already saved.
  await Promise.resolve(useCartStore.persist.rehydrate());
  const store = useCartStore.getState();
  const toAdd = clampQuantity(quantity, limit - (store.lines[productId] ?? 0));
  if (toAdd === 0) return { kind: "max", max: limit };
  return store.add(productId, toAdd, price)
    ? { kind: "added", count: toAdd }
    : { kind: "error", message: "cartFull" };
}

/**
 * Puts a product in the right cart: the account's for a signed-in person (the server re-checks stock and the 10 per line
 * cap itself), the browser's for a guest. Refresh the cart queries afterwards.
 */
export async function addToCart(line: Line): Promise<AddOutcome> {
  try {
    // The header may not have answered "who is signed in" yet; adding to the wrong cart would lose the add.
    if (useAccountStateStore.getState().status === "unknown")
      await useAccountStateStore.getState().refresh();
    return await (useAccountStateStore.getState().status === "signed-in"
      ? addServer(line)
      : addLocal(line));
  } catch {
    return { kind: "error", message: "cartError" };
  }
}
