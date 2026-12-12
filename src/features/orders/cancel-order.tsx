"use client";

import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cancelOutcome, type CancelOutcome } from "@/domain/order-view";
import { FormAlert } from "@/features/auth/form-fields";
import { useAccountActionError } from "@/features/account/use-account-action-error";
import { useRouter } from "@/i18n/navigation";
import { cancelOrderAction } from "./orders.actions";

/** The id of the page heading: focus goes there after a cancel, because the pressed button disappears. */
export const ORDER_HEADING_ID = "order-heading";

/**
 * Cancel button for a PENDING order, with an inline confirmation (M6b-2b, ADR 0035).
 *
 * The component stays mounted when the order stops being cancellable (the server re-renders the page with a new
 * `canCancel`), so its live region and its message survive the refresh: a screen reader still hears the result after
 * the button is gone. The safe choice ("Keep my order") gets focus when the question opens, so Enter by reflex keeps
 * the order. A race (the shop confirmed the order a moment ago, or it was cancelled in another tab) is one calm
 * sentence and a refresh, never an error screen.
 */
export function CancelOrder({
  orderId,
  canCancel,
  locked,
  unpaidCard = false,
  paidByCard = false,
}: {
  orderId: string;
  /** The order is PENDING: the button is offered. */
  canCancel: boolean;
  /** The order is being prepared (confirmed or packed): say why there is no button. */
  locked: boolean;
  /** A card order still waiting for its payment: nothing was charged, so the explanation says so. */
  unpaidCard?: boolean;
  /** A card order that is paid: it cannot be cancelled here (refunds arrive with M8b), so say who to ask. */
  paidByCard?: boolean;
}) {
  const t = useTranslations("Account.orderDetail.cancel");
  const router = useRouter();
  const actionError = useAccountActionError();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<CancelOutcome | null>(null);
  const openRef = useRef<HTMLButtonElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);

  function ask() {
    setOutcome(null);
    setConfirming(true);
    queueMicrotask(() => keepRef.current?.focus());
  }

  function keep() {
    setConfirming(false);
    queueMicrotask(() => openRef.current?.focus());
  }

  async function cancel() {
    setBusy(true);
    const res = await cancelOrderAction({ orderId });
    setBusy(false);
    const result = cancelOutcome({ data: res.data, error: res.serverError });
    if (result.messageKey === "signedOut") {
      // The session ended while the page was open: sign in again and come back here.
      actionError(res.serverError);
      return;
    }
    setConfirming(false);
    setOutcome(result);
    if (result.refresh) {
      router.refresh();
      queueMicrotask(() => document.getElementById(ORDER_HEADING_ID)?.focus());
    }
  }

  const message = outcome ? t(outcome.messageKey) : "";
  const isError = outcome !== null && !outcome.ok && outcome.messageKey !== "notCancellable";

  return (
    <div className="flex flex-col gap-3" data-testid="order-cancel">
      <p role="status" aria-live="polite" className="sr-only" data-testid="order-cancel-notice">
        {isError ? "" : message}
      </p>
      {outcome && !isError ? (
        <p
          aria-hidden="true"
          className={`text-small rounded-control border px-3 py-2 ${outcome.ok ? "border-success text-success" : "border-border text-foreground"}`}
        >
          {message}
        </p>
      ) : null}
      <FormAlert>{isError ? message : undefined}</FormAlert>

      {canCancel && !confirming ? (
        <Button
          ref={openRef}
          variant="secondary"
          className="self-start"
          onClick={ask}
          data-testid="order-cancel-open"
        >
          {t("button")}
        </Button>
      ) : null}

      {canCancel && confirming ? (
        <div role="group" aria-label={t("question")} className="flex flex-col gap-2">
          <p className="font-semibold">{t("question")}</p>
          <p className="text-small text-muted-foreground">
            {unpaidCard ? t("explainUnpaid") : t("explain")}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              ref={keepRef}
              onClick={keep}
              data-testid="order-cancel-keep"
            >
              {t("keep")}
            </Button>
            <Button
              disabled={busy}
              onClick={() => void cancel()}
              data-testid="order-cancel-confirm"
            >
              {busy ? t("working") : t("confirm")}
            </Button>
          </div>
        </div>
      ) : null}

      {paidByCard && !outcome ? (
        <p className="text-small text-muted-foreground" data-testid="order-cancel-paid">
          {t("paidByCardHint")}
        </p>
      ) : null}

      {locked && !outcome ? (
        <p className="text-small text-muted-foreground" data-testid="order-cancel-locked">
          {t("lockedHint")}
        </p>
      ) : null}
    </div>
  );
}
