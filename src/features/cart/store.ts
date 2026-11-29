import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { MAX_CART_LINES, isProductId, sanitizeLines, type CartLineInput } from "@/domain/cart";
import { MAX_LINE_QUANTITY } from "@/domain/stock";

/**
 * The GUEST cart (M6a-2, ADR 0031): product ids and wanted quantities, plus the price the shopper last saw per line
 * (display only, for the "Price changed" note; it never feeds a total). Titles, prices and stock are never stored here:
 * the cart page asks the server for them every time. A signed-in person's cart lives in the database; this store then
 * only holds what the browser has not merged yet, and is emptied by the merge. Persisted to localStorage; hydration is
 * manual (`persist.rehydrate()`) so server and client markup agree. localStorage is editable by anyone, so everything
 * read back is sanitized (ids, 1..10, at most 50 lines) and the server validates it again.
 */
export type CartState = {
  lines: Record<string, number>;
  /** The price (piastres) the shopper last saw for a line. */
  seen: Record<string, number>;
  /** Adds units (capped at 10 per line, 50 lines). Returns false when a NEW line would exceed the line limit. */
  add: (productId: string, qty?: number, seenPrice?: number | null) => boolean;
  setQty: (productId: string, qty: number) => void;
  remove: (productId: string) => void;
  /** The shopper pressed "Got it" on a note: remember today's price and the quantity that is available. */
  acknowledge: (productId: string, price: number, qty: number | null) => void;
  /** Drop ids the server does not know (never existed or were purged). */
  prune: (ids: readonly string[]) => void;
  clear: () => void;
};

const toQty = (n: number): number => (Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0);
const cap = (n: number): number => Math.min(n, MAX_LINE_QUANTITY);

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      lines: {},
      seen: {},
      add: (productId, qty = 1, seenPrice = null) => {
        const s = get();
        const have = s.lines[productId] ?? 0;
        if (have === 0 && Object.keys(s.lines).length >= MAX_CART_LINES) return false;
        const next = cap(have + toQty(qty));
        if (next === 0) return true;
        set({
          lines: { ...s.lines, [productId]: next },
          seen:
            seenPrice === null || !Number.isInteger(seenPrice) || seenPrice < 0
              ? s.seen
              : { ...s.seen, [productId]: seenPrice },
        });
        return true;
      },
      setQty: (productId, qty) =>
        set((s) => {
          const next = { ...s.lines };
          const seen = { ...s.seen };
          if (toQty(qty) === 0) {
            delete next[productId];
            delete seen[productId];
          } else if (productId in next) next[productId] = cap(toQty(qty));
          return { lines: next, seen };
        }),
      remove: (productId) =>
        set((s) => {
          const next = { ...s.lines };
          const seen = { ...s.seen };
          delete next[productId];
          delete seen[productId];
          return { lines: next, seen };
        }),
      acknowledge: (productId, price, qty) =>
        set((s) =>
          productId in s.lines
            ? {
                lines:
                  qty === null
                    ? s.lines
                    : { ...s.lines, [productId]: cap(Math.max(1, toQty(qty))) },
                seen: { ...s.seen, [productId]: price },
              }
            : s,
        ),
      prune: (ids) =>
        set((s) => {
          const next = { ...s.lines };
          const seen = { ...s.seen };
          for (const id of ids) {
            delete next[id];
            delete seen[id];
          }
          return { lines: next, seen };
        }),
      clear: () => set({ lines: {}, seen: {} }),
    }),
    {
      name: "cart",
      version: 2,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ lines: s.lines, seen: s.seen }),
      skipHydration: true,
      // v1 had no `seen`; both versions are sanitized on the way in because the stored text can be edited by hand.
      migrate: (persisted) => persisted as Pick<CartState, "lines" | "seen">,
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as { lines?: unknown; seen?: unknown };
        const rawLines =
          typeof p.lines === "object" && p.lines !== null
            ? (p.lines as Record<string, unknown>)
            : {};
        const rawSeen =
          typeof p.seen === "object" && p.seen !== null ? (p.seen as Record<string, unknown>) : {};
        const clean = sanitizeLines(
          Object.entries(rawLines).map(([productId, quantity]) => ({
            productId,
            quantity,
            seenPrice: rawSeen[productId],
          })),
        );
        return {
          ...current,
          lines: Object.fromEntries(clean.map((l) => [l.productId, l.quantity])),
          seen: Object.fromEntries(
            clean.flatMap((l) => (l.seenPrice === null ? [] : [[l.productId, l.seenPrice]])),
          ),
        };
      },
    },
  ),
);

/** Total units across all lines (as added: the badge for a guest). */
export const selectCartCount = (s: Pick<CartState, "lines">): number =>
  Object.values(s.lines).reduce((sum, q) => sum + q, 0);

/** The guest lines in the shape the server takes. */
export function guestLines(s: Pick<CartState, "lines" | "seen">): CartLineInput[] {
  return Object.entries(s.lines)
    .filter(([id]) => isProductId(id))
    .map(([productId, quantity]) => ({
      productId,
      quantity,
      seenPrice: s.seen[productId] ?? null,
    }));
}
