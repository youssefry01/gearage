import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { normalizePromoCode } from "@/domain/promo";

/**
 * The promo code the shopper applied to the cart. Device-only (localStorage `cart.promo`), the code in its stored
 * (upper-case) form and nothing else; it is sent only as the `promo` query of the priced cart, which re-checks it on
 * every view (a code is never trusted from the browser). Anything in storage that is not a possible code is ignored.
 * Needs a line in the cookie policy with the other device lists (HANDOFF launch blocker 8).
 */
export type PromoChoice = {
  code: string | null;
  /** Stores a typed code in normalized form; returns false (and stores nothing) when it cannot be a code. */
  apply: (typed: string) => boolean;
  clear: () => void;
};

export const usePromoChoice = create<PromoChoice>()(
  persist(
    (set) => ({
      code: null,
      apply: (typed) => {
        const code = normalizePromoCode(typed);
        if (code === null) return false;
        set({ code });
        return true;
      },
      clear: () => set({ code: null }),
    }),
    {
      name: "cart.promo",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ code: s.code }),
      skipHydration: true,
      merge: (persisted, current) => {
        const c = (persisted as { code?: unknown } | null)?.code;
        return { ...current, code: typeof c === "string" ? normalizePromoCode(c) : null };
      },
    },
  ),
);

/** Why the last code did not stick. Not persisted: it is about this visit, like the merge notice. */
export type PromoNotice = "rejected" | "rate_limited" | null;

export const usePromoNotice = create<{
  notice: PromoNotice;
  set: (n: PromoNotice) => void;
}>((set) => ({ notice: null, set: (notice) => set({ notice }) }));
