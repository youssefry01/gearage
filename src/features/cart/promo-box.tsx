"use client";

import { Tag } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { buttonStyles } from "@/components/ui/button";
import type { PromoView } from "@/server/services/promo.service";
import { usePromoChoice, usePromoNotice } from "./promo-store";

/**
 * The promo code box of the cart summary (M6a-3, ADR 0032). The stored code is re-checked by the server on every view;
 * what is shown comes ONLY from that answer. Every failure shows the same sentence (the server never says why), so the
 * box cannot be used to find out which codes exist. Applied: the code, the discount row is in the summary, and Remove.
 */
export function PromoBox({
  promo,
  busy,
  onAnnounce,
}: {
  promo: PromoView;
  busy: boolean;
  onAnnounce: (message: string) => void;
}) {
  const t = useTranslations("Cart");
  const inputId = useId();
  const messageId = useId();
  const code = usePromoChoice((s) => s.code);
  const apply = usePromoChoice((s) => s.apply);
  const clear = usePromoChoice((s) => s.clear);
  const notice = usePromoNotice((s) => s.notice);
  const setNotice = usePromoNotice((s) => s.set);
  const [draft, setDraft] = useState("");

  const applied = code !== null && promo.status === "applied" ? promo : null;
  const checking = code !== null && promo.status === "none";
  const failed = notice !== null;
  const unavailable = code !== null && promo.status === "error";

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (draft.trim() === "") return;
    setNotice(null);
    // A typed value that cannot be a code gets the same sentence as a code that does not work.
    if (!apply(draft)) setNotice("rejected");
    else onAnnounce(t("announceCodeChecking"));
  };

  const remove = () => {
    clear();
    setNotice(null);
    setDraft("");
    onAnnounce(t("announceCodeRemoved"));
  };

  return (
    <div className="border-border flex flex-col gap-2 border-t pt-4" data-testid="cart-promo">
      {applied ? (
        <div
          className="border-border bg-muted rounded-control flex items-center justify-between gap-3 border p-3"
          data-testid="cart-promo-applied"
        >
          <p className="text-small flex min-w-0 items-center gap-2 font-medium">
            <Tag aria-hidden="true" className="text-success size-4 shrink-0" />
            <span className="min-w-0 break-words">
              {t.rich("promoApplied", {
                code: applied.code,
                strong: (chunks) => (
                  <bdi dir="ltr" className="font-bold">
                    {chunks}
                  </bdi>
                ),
              })}
            </span>
          </p>
          <button
            type="button"
            onClick={remove}
            aria-label={t("promoRemoveLabel", { code: applied.code })}
            className="text-link hover:text-link-hover min-h-11 min-w-11 shrink-0 px-2 font-semibold underline underline-offset-4"
            data-testid="cart-promo-remove"
          >
            {t("promoRemove")}
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-2" noValidate>
          <label htmlFor={inputId} className="text-small font-medium">
            {t("promoLabel")}
          </label>
          <div className="flex gap-2">
            <input
              id={inputId}
              type="text"
              dir="ltr"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                if (notice) setNotice(null);
              }}
              maxLength={64}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              enterKeyHint="done"
              aria-invalid={failed}
              aria-describedby={messageId}
              className="rounded-control border-input bg-background text-foreground placeholder:text-muted-foreground min-h-11 w-0 min-w-0 flex-1 border px-3 uppercase placeholder:normal-case"
              data-testid="cart-promo-input"
            />
            <button
              type="submit"
              disabled={busy && checking}
              className={`${buttonStyles({ variant: "secondary" })} shrink-0`}
              data-testid="cart-promo-apply"
            >
              {t("promoApply")}
            </button>
          </div>
        </form>
      )}
      <div id={messageId} aria-live="polite" data-testid="cart-promo-message">
        {failed ? (
          <p className="text-small text-danger font-medium">
            {notice === "rate_limited" ? t("promoRateLimited") : t("promoRejected")}
          </p>
        ) : unavailable ? (
          <p className="text-small text-warning font-medium">{t("promoError")}</p>
        ) : applied ? (
          <p className="sr-only">{t("announceCodeApplied")}</p>
        ) : checking ? (
          <p className="text-small text-muted-foreground">{t("promoChecking")}</p>
        ) : null}
      </div>
      <p className="text-small text-muted-foreground">{t("promoNote")}</p>
    </div>
  );
}
