"use client";

import { BellRing } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { buttonStyles } from "@/components/ui/button";
import { useAccountStateStore } from "@/features/account/account-state-store";
import type { AlertLocale } from "@/domain/wishlist";
import { ensureSaved, patchSaved, useSaved } from "./saved-client";
import { setStockAlertAction } from "./wishlist.actions";
import { useSignInRedirect } from "./use-sign-in-redirect";

type Message =
  "alertAdded" | "alertRemoved" | "alertLimit" | "alertInStock" | "alertUnavailable" | "alertError";

/**
 * "Email me when it's back in stock" on the product page of a sold-out product (M8a-2b, ADR 0042). One email, once;
 * the button says so, and while an alert waits it turns into a plain note with a button to cancel it. A visitor who is
 * not signed in is sent to sign in and brought back. The outcome is announced in a polite live region.
 */
export function StockAlertButton({ productId }: { productId: string }) {
  const t = useTranslations("Wishlist");
  const locale = useLocale() as AlertLocale;
  const queryClient = useQueryClient();
  const { alerts } = useSaved();
  const goToSignIn = useSignInRedirect();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const waiting = alerts.has(productId);
  // The button that was pressed is replaced by the other one, so focus is moved on purpose after a change the person made
  // (never on first render): to the note when an alert is set, to the ask button when it was cancelled.
  const touched = useRef(false);
  const noteRef = useRef<HTMLParagraphElement>(null);
  const askRef = useRef<HTMLButtonElement>(null);
  // Runs once the request has finished (a disabled button cannot take focus).
  useEffect(() => {
    if (!touched.current || busy) return;
    (waiting ? noteRef.current : askRef.current)?.focus();
  }, [waiting, busy]);

  const toggle = async (wanted: boolean) => {
    if (busy) return;
    touched.current = true;
    setBusy(true);
    setMessage(null);
    try {
      const store = useAccountStateStore.getState();
      if (store.status === "unknown") await store.refresh();
      if (useAccountStateStore.getState().status !== "signed-in") {
        goToSignIn();
        return;
      }
      const current = (await ensureSaved(queryClient)).alerts.includes(productId);
      patchSaved(queryClient, "alerts", productId, wanted);
      const res = await setStockAlertAction({ productId, on: wanted, locale });
      if (res?.data) {
        setMessage(wanted ? "alertAdded" : "alertRemoved");
        return;
      }
      patchSaved(queryClient, "alerts", productId, current);
      const err = res?.serverError;
      if (err?.code === "UNAUTHENTICATED") {
        void useAccountStateStore.getState().refresh();
        goToSignIn();
        return;
      }
      setMessage(
        err?.issue === "alert_limit"
          ? "alertLimit"
          : err?.issue === "in_stock"
            ? "alertInStock"
            : err?.issue === "alert_unavailable"
              ? "alertUnavailable"
              : "alertError",
      );
    } catch {
      patchSaved(queryClient, "alerts", productId, waiting);
      setMessage("alertError");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-2" data-testid="stock-alert">
      {waiting ? (
        <div className="flex flex-wrap items-center gap-3">
          <p
            ref={noteRef}
            tabIndex={-1}
            className="text-small rounded-control focus-visible:outline-ring flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2"
            data-testid="stock-alert-set"
          >
            <BellRing aria-hidden="true" className="text-link size-5 shrink-0" />
            {t("alertSet")}
          </p>
          <button
            type="button"
            onClick={() => void toggle(false)}
            disabled={busy}
            data-testid="stock-alert-cancel"
            className={buttonStyles({ variant: "link" })}
          >
            {t("alertCancel")}
          </button>
        </div>
      ) : (
        <button
          type="button"
          ref={askRef}
          onClick={() => void toggle(true)}
          disabled={busy}
          data-testid="stock-alert-ask"
          className={`${buttonStyles({ variant: "secondary" })} w-full`}
        >
          <BellRing aria-hidden="true" className="size-5" />
          {t("alertAsk")}
        </button>
      )}
      <span role="status" className="text-small text-muted-foreground">
        {message ? t(message, { max: 50 }) : ""}
      </span>
    </div>
  );
}
