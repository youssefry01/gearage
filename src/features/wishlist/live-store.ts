import { create } from "zustand";

/**
 * One polite live region for the wishlist page (M8a-2b). Removing a product re-renders the list without it, so the
 * announcement cannot live inside the button that was pressed; `focusTick` asks the page to move focus to the summary
 * line, so a keyboard user is not left on nothing.
 */
type LiveStore = {
  message: string;
  focusTick: number;
  announce: (message: string, moveFocus?: boolean) => void;
};

export const useLiveStore = create<LiveStore>()((set) => ({
  message: "",
  focusTick: 0,
  announce: (message, moveFocus = false) =>
    set((s) => ({ message, focusTick: moveFocus ? s.focusTick + 1 : s.focusTick })),
}));
