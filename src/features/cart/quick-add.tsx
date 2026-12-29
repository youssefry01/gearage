"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Check, ShoppingBag } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { buttonStyles } from "@/components/ui/button";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { purchasableLimit } from "@/domain/stock";
import { addToCart, type AddOutcome } from "./add-to-cart";
import { useAddedPanel } from "./added-panel";
import { cartKeys } from "./cart-client";

/**
 * Quantity and "Add" on a product card, above the card's stretched link. On a narrow card the button goes under the quantity.
 * A sold-out product has neither.
 */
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
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<AddOutcome | null>(null);
  const limit = purchasableLimit(available);
  if (limit === 0) return null;

  const add = async () => {
    if (busy) return;
    setBusy(true);
    setOutcome(null);
    const result = await addToCart({ productId, quantity, price, limit });
    setOutcome(result);
    if (result.kind === "added") {
      useAddedPanel.getState().show({ title, image, price, quantity: result.count });
      setQuantity(1);
    }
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
    <div className="relative z-10 flex flex-wrap gap-2">
      <QuantityStepper
        value={Math.min(quantity, limit)}
        max={limit}
        onChange={setQuantity}
        title={title}
        label={t("quantityFor", { title })}
        className="flex-[1_1_7rem]"
      />
      <button
        type="button"
        onClick={() => void add()}
        aria-busy={busy} // not `disabled`: that would drop the keyboard focus
        aria-label={`${t("addToCart")}: ${title}`}
        data-testid="quick-add"
        className={`${buttonStyles()} text-small flex-[1_1_5rem] gap-1.5 px-2.5`}
      >
        {outcome?.kind === "added" && !busy ? (
          <Check aria-hidden className="size-4 shrink-0" />
        ) : (
          <ShoppingBag aria-hidden className="size-4 shrink-0" />
        )}
        {t("add")}
      </button>
      <p
        role="status"
        className={
          problem
            ? "border-border bg-popover text-popover-foreground rounded-control text-small absolute inset-x-0 bottom-full mb-2 border p-3 shadow-xl"
            : "sr-only"
        }
      >
        {problem ?? (outcome?.kind === "added" ? t("addedToCart", { count: outcome.count }) : "")}
      </p>
    </div>
  );
}
