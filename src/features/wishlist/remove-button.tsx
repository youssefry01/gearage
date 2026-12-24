"use client";

import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { buttonStyles } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { useLiveStore } from "./live-store";
import { patchSaved } from "./saved-client";
import { setWishlistAction } from "./wishlist.actions";

/** "Remove" under a product on the wishlist page. Removing twice is harmless; the page is re-read afterwards. */
export function RemoveFromWishlist({ productId, title }: { productId: string; title: string }) {
  const t = useTranslations("Wishlist");
  const router = useRouter();
  const queryClient = useQueryClient();
  const announce = useLiveStore((s) => s.announce);
  const [busy, setBusy] = useState(false);

  const onClick = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await setWishlistAction({ productId, on: false });
      if (res?.data) {
        patchSaved(queryClient, "wishlist", productId, false);
        announce(t("removed"), true);
        router.refresh();
        return;
      }
      announce(t("error"));
    } catch {
      announce(t("error"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void onClick()}
      disabled={busy}
      aria-label={t("removeLabel", { title })}
      data-testid="wishlist-remove"
      className={`${buttonStyles({ variant: "secondary" })} w-full`}
    >
      {t("remove")}
    </button>
  );
}
