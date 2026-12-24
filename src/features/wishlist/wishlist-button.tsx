"use client";

import { Heart } from "lucide-react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { buttonStyles } from "@/components/ui/button";
import { useAccountStateStore } from "@/features/account/account-state-store";
import { ensureSaved, patchSaved, useSaved } from "./saved-client";
import { setWishlistAction } from "./wishlist.actions";
import { useSignInRedirect } from "./use-sign-in-redirect";

type Message = "added" | "removed" | "full" | "unavailable" | "error";

/**
 * Save / remove a product on the wishlist (M8a-2b, ADR 0042). Two looks, one behaviour:
 *  - `icon` on product cards: a 44px heart that is a toggle button (constant name "Save <product> to your wishlist",
 *    state in `aria-pressed`, filled heart when saved, so the state never depends on colour);
 *  - `full` on the product page: a text button whose visible words say what pressing does.
 * A visitor who is not signed in is sent to sign in and brought back. The change is shown at once and undone if the
 * server refuses; the answer is announced in a polite live region. Pressing twice quickly is safe: the action is
 * idempotent and the button ignores presses while one is running.
 */
export function WishlistButton({
  productId,
  title,
  variant = "icon",
}: {
  productId: string;
  title: string;
  variant?: "icon" | "full";
}) {
  const t = useTranslations("Wishlist");
  const queryClient = useQueryClient();
  const { wishlist } = useSaved();
  const goToSignIn = useSignInRedirect();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const saved = wishlist.has(productId);

  const onClick = async () => {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const store = useAccountStateStore.getState();
      if (store.status === "unknown") await store.refresh();
      if (useAccountStateStore.getState().status !== "signed-in") {
        goToSignIn();
        return;
      }
      // Decide from the server's list, not from a guess made before it had loaded.
      const current = (await ensureSaved(queryClient)).wishlist.includes(productId);
      const on = !current;
      patchSaved(queryClient, "wishlist", productId, on);
      const res = await setWishlistAction({ productId, on });
      if (res?.data) {
        setMessage(on ? "added" : "removed");
        return;
      }
      patchSaved(queryClient, "wishlist", productId, current);
      const err = res?.serverError;
      if (err?.code === "UNAUTHENTICATED") {
        void useAccountStateStore.getState().refresh();
        goToSignIn();
        return;
      }
      setMessage(
        err?.issue === "wishlist_full"
          ? "full"
          : err?.issue === "product_unavailable"
            ? "unavailable"
            : "error",
      );
    } catch {
      patchSaved(queryClient, "wishlist", productId, saved);
      setMessage("error");
    } finally {
      setBusy(false);
    }
  };

  const status = (
    <span
      role="status"
      className={variant === "icon" ? "sr-only" : "text-small text-muted-foreground"}
    >
      {message ? t(message, { max: 200 }) : ""}
    </span>
  );

  if (variant === "icon") {
    return (
      <>
        <button
          type="button"
          onClick={() => void onClick()}
          aria-pressed={saved}
          aria-label={t("saveLabel", { title })}
          data-testid="wishlist-toggle"
          className="rounded-control border-input bg-background/90 text-foreground hover:bg-accent focus-visible:outline-ring duration-fast absolute end-2 bottom-2 z-10 flex size-11 items-center justify-center border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <Heart aria-hidden="true" className={`size-5 ${saved ? "text-link fill-current" : ""}`} />
        </button>
        {status}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={() => void onClick()}
        data-testid="wishlist-toggle-full"
        className={`${buttonStyles({ variant: "secondary" })} w-full`}
      >
        <Heart aria-hidden="true" className={`size-5 ${saved ? "text-link fill-current" : ""}`} />
        {saved ? t("savedText") : t("saveText")}
      </button>
      {status}
    </div>
  );
}
