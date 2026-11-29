import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { isGovernorateCode } from "@/domain/egypt-governorates";

/**
 * The governorate the shopper picked for the cart's delivery estimate. Device-only (localStorage `cart.governorate`),
 * a code from the fixed list of 27, never sent anywhere except as the `gov` query of the estimate. Anything else in
 * storage is ignored. Needs a line in the cookie policy with the other device lists (HANDOFF launch blocker 8).
 */
export type DeliveryChoice = {
  governorate: string | null;
  set: (code: string | null) => void;
};

export const useDeliveryChoice = create<DeliveryChoice>()(
  persist(
    (set) => ({
      governorate: null,
      set: (code) => set({ governorate: code && isGovernorateCode(code) ? code : null }),
    }),
    {
      name: "cart.governorate",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ governorate: s.governorate }),
      skipHydration: true,
      merge: (persisted, current) => {
        const g = (persisted as { governorate?: unknown } | null)?.governorate;
        return {
          ...current,
          governorate: typeof g === "string" && isGovernorateCode(g) ? g : null,
        };
      },
    },
  ),
);
