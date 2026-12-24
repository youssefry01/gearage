"use client";

import { useEffect } from "react";
import { useLiveStore } from "./live-store";

/** The wishlist page's one polite live region; moves focus to the summary line when a removal asks for it. */
export function WishlistLive() {
  const message = useLiveStore((s) => s.message);
  const focusTick = useLiveStore((s) => s.focusTick);
  useEffect(() => {
    if (focusTick > 0) document.getElementById("wishlist-summary")?.focus();
  }, [focusTick]);
  return (
    <p role="status" className="sr-only" data-testid="wishlist-live">
      {message}
    </p>
  );
}
