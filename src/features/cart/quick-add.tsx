"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Check, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { buttonStyles } from "@/components/ui/button";
import { purchasableLimit } from "@/domain/stock";
import { addToCart, type AddOutcome } from "./add-to-cart";
import { useAddedPanel } from "./added-panel";
import { cartKeys } from "./cart-client";

/** Adds one unit from a product card. It sits above the card's stretched link; a sold-out product has no button. */
export function QuickAdd({
  productId,
  title,
  image,
  price,
  available,
}: {
  productId: string;
  title: string;
  image: string | null;
  price: number;
  available: number | null;
}) {
  const t = useTranslations("Product");
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<AddOutcome | null>(null);
  const limit = purchasableLimit(available);
  if (limit === 0) return null;

  const add = async () => {
    if (busy) return;
    setBusy(true);
    setOutcome(null);
    const result = await addToCart({ productId, quantity: 1, price, limit });
    setOutcome(result);
    if (result.kind === "added")
      useAddedPanel.getState().show({ title, image, price, quantity: 1 });
    await queryClient.invalidateQueries({ queryKey: cartKeys.all });
    setBusy(false);
  };
  const problem =
    outcome?.kind === "max"
      ? t("cartMax", { max: outcome.max })
      : outcome?.kind === "error"
        ? t(outcome.message)
        : null;
  return (
    <div className="relative z-10 shrink-0">
      <button
        type="button"
        onClick={() => void add()}
        aria-busy={busy} // not `disabled`: that would drop the keyboard focus
        aria-label={`${t("addToCart")}: ${title}`}
        title={t("addToCart")}
        data-testid="quick-add"
        className={`${buttonStyles({ variant: "secondary", size: "icon" })} hover:bg-primary hover:text-primary-foreground`}
      >
        {outcome?.kind === "added" && !busy ? (
          <Check aria-hidden className="size-5" strokeWidth={1.75} />
        ) : (
          <Plus aria-hidden className="size-5" strokeWidth={1.75} />
        )}
      </button>
      <p
        role="status"
        className={
          problem
            ? "border-border bg-popover text-popover-foreground rounded-control text-small absolute end-0 bottom-full mb-2 w-48 border p-3 shadow-xl"
            : "sr-only"
        }
      >
        {problem ?? (outcome?.kind === "added" ? t("addedToCart", { count: outcome.count }) : "")}
      </p>
    </div>
  );
}
