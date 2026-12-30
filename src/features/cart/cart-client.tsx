"use client";

import {
  QueryClient,
  QueryClientProvider,
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { create } from "zustand";
import { serializeLines, type MergeSummary } from "@/domain/cart";
import type { OrderKind } from "@/domain/order";
import { useAccountStateStore } from "@/features/account/account-state-store";
import type { CartView } from "@/server/services/cart.service";
import { mergeGuestCartAction } from "./cart.actions";
import { useDeliveryChoice } from "./delivery-store";
import { usePromoChoice, usePromoNotice } from "./promo-store";
import { guestLines, selectCartCount, useCartStore } from "./store";

/**
 * Client side of the cart (ADR 0031). TanStack Query holds the server's answers (the priced cart and the badge
 * count); the guest cart lives in the zustand store (`store.ts`); a signed-in person's cart lives on the server. Prices
 * and stock are never kept: the cart view is refetched on mount, on window focus and after every change.
 */

export const cartKeys = {
  all: ["cart"] as const,
  view: (
    mode: "user" | "guest",
    lines: string,
    gov: string | null,
    promo: string | null,
    only: OrderKind | null,
  ) => ["cart", "view", mode, lines, gov, promo, only] as const,
  count: ["cart", "count"] as const,
};

export function CartProviders({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: true, staleTime: 0 } },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <CartSync />
      {children}
    </QueryClientProvider>
  );
}

/**
 * Why checkout sent the shopper back to the cart: nothing was ordered, the figures changed. Not persisted: it
 * is about this visit, like the merge notice. `key` is a `Checkout.errors` message key.
 */
export const useCheckoutNotice = create<{
  key: string | null;
  set: (key: string | null) => void;
}>((set) => ({ key: null, set: (key) => set({ key }) }));

/** A one-time message after a merge, shown on the cart page (not persisted: it is about this visit). */
export const useCartNotice = create<{
  merge: MergeSummary | null;
  setMerge: (m: MergeSummary | null) => void;
}>((set) => ({ merge: null, setMerge: (merge) => set({ merge }) }));

let merging: Promise<void> | null = null;

/**
 * Whether the guest-cart merge of THIS sign-in has finished (it also counts as finished when there was nothing to merge
 * or the merge failed, which leaves the browser's list for the next page load). A signed-in person's priced cart and
 * badge count are not fetched before that: a request sent while the merge was still running came back with the
 * pre-merge (empty) cart, and the invalidation that followed the merge landed on that in-flight request without
 * starting a new one, so the page kept showing an empty cart until a reload (found by a test). Guests never wait.
 */
const useMergeSettled = create<{ settled: boolean; set: (settled: boolean) => void }>((set) => ({
  settled: false,
  set: (settled) => set({ settled }),
}));

/**
 * Merges the browser's cart into the account's as soon as the header learns a session exists (larger quantity per
 * product, capped by stock and 10; the server does the work and is safe to call twice). The browser's list is emptied
 * only after the server says it merged; on any failure it stays, and the next page load tries again.
 */
function CartSync() {
  const status = useAccountStateStore((s) => s.status);
  const queryClient = useQueryClient();
  const setSettled = useMergeSettled((s) => s.set);
  useEffect(() => {
    if (status !== "signed-in") {
      setSettled(false); // the next sign-in merges again, and its cart waits for that
      return;
    }
    if (merging) return;
    merging = (async () => {
      await Promise.resolve(useCartStore.persist.rehydrate());
      const lines = guestLines(useCartStore.getState());
      if (lines.length === 0) return;
      const sent = new Map(lines.map((l) => [l.productId, l.quantity]));
      const res = await mergeGuestCartAction({ lines });
      if (!res?.data) return;
      // Keep anything added in another tab while the request ran; drop only what was sent and merged.
      const now = useCartStore.getState();
      for (const [id, qty] of sent) if (now.lines[id] === qty) now.remove(id);
      const s = res.data.summary;
      if (s.added + s.raised + s.reduced + s.dropped > 0) useCartNotice.getState().setMerge(s);
      await queryClient.invalidateQueries({ queryKey: cartKeys.all });
    })()
      .catch(() => undefined)
      .finally(() => {
        merging = null;
        setSettled(true);
      });
  }, [status, queryClient, setSettled]);
  return null;
}

/** Rehydrates the persisted stores once, after mount (so server and client markup match). */
export function useCartHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    void Promise.all([
      Promise.resolve(useCartStore.persist.rehydrate()),
      Promise.resolve(useDeliveryChoice.persist.rehydrate()),
      Promise.resolve(usePromoChoice.persist.rehydrate()),
    ]).then(() => setHydrated(true));
    const onStorage = (e: StorageEvent) => {
      if (e.key === "cart") void useCartStore.persist.rehydrate();
      if (e.key === "cart.governorate") void useDeliveryChoice.persist.rehydrate();
      if (e.key === "cart.promo") void usePromoChoice.persist.rehydrate();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  return hydrated;
}

async function fetchJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const res = await fetch(url, { cache: "no-store", credentials: "same-origin", signal });
  const body = (await res.json().catch(() => null)) as { ok?: boolean; data?: T } | null;
  if (!res.ok || !body?.ok || body.data === undefined)
    throw new Error(`cart request failed: ${res.status}`);
  return body.data;
}

/** The priced cart for the cart page. Waits until the header knows whether a session exists. */
export function useCartView(
  hydrated: boolean,
  governorateOverride?: string | null,
  /** Only this kind of line, for one checkout. */
  only: OrderKind | null = null,
) {
  const status = useAccountStateStore((s) => s.status);
  const refresh = useAccountStateStore((s) => s.refresh);
  const lines = useCartStore((s) => s.lines);
  const seen = useCartStore((s) => s.seen);
  const savedGov = useDeliveryChoice((s) => s.governorate);
  // Checkout prices delivery for the ADDRESS the shopper picked, not for the cart page's saved estimate choice.
  const gov = governorateOverride === undefined ? savedGov : governorateOverride;
  const promo = usePromoChoice((s) => s.code);
  const clearPromo = usePromoChoice((s) => s.clear);
  const setPromoNotice = usePromoNotice((s) => s.set);
  const prune = useCartStore((s) => s.prune);
  const signedIn = status === "signed-in";
  const mergeSettled = useMergeSettled((s) => s.settled);
  const linesParam = signedIn ? "" : serializeLines(guestLines({ lines, seen }));

  useEffect(() => {
    if (status === "unknown") void refresh();
  }, [status, refresh]);

  const query = useQuery({
    queryKey: cartKeys.view(signedIn ? "user" : "guest", linesParam, gov, promo, only),
    enabled: hydrated && status !== "unknown" && (!signedIn || mergeSettled),
    placeholderData: keepPreviousData,
    queryFn: ({ signal }) => {
      const params = new URLSearchParams();
      if (linesParam) params.set("lines", linesParam);
      if (gov) params.set("gov", gov);
      if (promo) params.set("promo", promo);
      if (only) params.set("only", only);
      return fetchJson<CartView>(`/api/cart?${params.toString()}`, signal);
    },
  });

  const data = query.data;
  // The session ended while the page was open: the server priced a guest cart. Re-ask who is signed in.
  useEffect(() => {
    if (signedIn && data && data.mode === "guest") void refresh();
  }, [signedIn, data, refresh]);
  // Product ids the server has never heard of are removed from the browser's list (they would show nothing anyway).
  useEffect(() => {
    if (data?.mode === "guest" && data.unknownIds.length > 0) prune(data.unknownIds);
  }, [data, prune]);

  // A code the server does not accept is dropped from the browser (so it is not re-checked on every refresh, which
  // would spend the shopper's code-check budget) and the reason shown is ONE generic message (ADR 0032). Only a REAL
  // answer counts: while the new key shows the previous answer (placeholder data), that answer is about another code.
  useEffect(() => {
    if (!promo || !data || query.isPlaceholderData || query.isFetching) return;
    if (data.promo.status === "rejected" || data.promo.status === "rate_limited") {
      setPromoNotice(data.promo.status);
      clearPromo();
    }
  }, [promo, data, query.isPlaceholderData, query.isFetching, setPromoNotice, clearPromo]);

  return { query, signedIn, status };
}

/**
 * The number on the header badge: the account's units when signed in (the browser's own count until the server
 * answers, so a signed-in shopper is never shown a flash of zero), the browser's count for a guest.
 */
export function useCartBadgeCount(): number {
  const status = useAccountStateStore((s) => s.status);
  const local = useCartStore((s) => selectCartCount(s));
  const mergeSettled = useMergeSettled((s) => s.settled);
  const { data } = useQuery({
    queryKey: cartKeys.count,
    enabled: status === "signed-in" && mergeSettled,
    queryFn: ({ signal }) => fetchJson<{ units: number | null }>("/api/cart/count", signal),
  });
  if (status === "signed-in") return data?.units ?? local;
  return local;
}
