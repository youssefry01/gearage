"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ShoppingCart } from "lucide-react";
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
    <div className="relative z-10 flex flex-col gap-1 pt-2">
      <button
        type="button"
        onClick={() => void add()}
        aria-busy={busy} // not `disabled`: that would drop the keyboard focus
        data-testid="quick-add"
        className={`${buttonStyles({ variant: "secondary" })} max-sm:text-small w-full px-2 max-sm:whitespace-nowrap`}
      >
        <ShoppingCart aria-hidden className="size-4 shrink-0 max-[22rem]:hidden" />
        {t("addToCart")}
        <span className="sr-only">: {title}</span>
      </button>
      <p role="status" className={problem ? "text-small text-warning font-medium" : "sr-only"}>
        {problem ?? (outcome?.kind === "added" ? t("addedToCart", { count: outcome.count }) : "")}
      </p>
    </div>
  );
}
