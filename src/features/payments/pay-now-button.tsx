"use client";

import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { isSafeGatewayUrl, payOutcome, type PayErrorKey } from "@/domain/payment-view";
import { useAccountActionError } from "@/features/account/use-account-action-error";
import { FormAlert } from "@/features/auth/form-fields";
import { useRouter } from "@/i18n/navigation";
import { payNowAction } from "./payments.actions";

/**
 * "Pay now" for an order waiting for its card payment (M7a-2, ADR 0037). Asks the server to open a payment page and
 * then leaves for it. The address is checked once more here (HTTPS, or this site for the stand-in page) before the
 * browser follows it. A refusal that means the order's state changed (the time ran out, it was paid in another tab)
 * is one calm sentence and a refresh, never an error screen. The button stays disabled while we leave, so a double
 * click opens one page.
 */
export function PayNowButton({
  orderId,
  variant = "primary",
  className,
}: {
  orderId: string;
  variant?: "primary" | "secondary";
  className?: string;
}) {
  const t = useTranslations("Payment");
  const router = useRouter();
  const actionError = useAccountActionError();
  const [busy, setBusy] = useState(false);
  const [errorKey, setErrorKey] = useState<PayErrorKey | null>(null);
  const alertRef = useRef<HTMLDivElement>(null);

  async function pay() {
    setBusy(true);
    setErrorKey(null);
    const res = await payNowAction({ orderId });
    const url = res?.data?.redirectUrl;
    if (url && isSafeGatewayUrl(url, window.location.origin)) {
      // Keep `busy` on: the page is going away.
      window.location.assign(url);
      return;
    }
    const key = url ? "generic" : payOutcome(res?.serverError);
    if (key === "signedOut") {
      actionError(res?.serverError);
      return;
    }
    setErrorKey(key);
    setBusy(false);
    if (key === "closed" || key === "notPayable") router.refresh();
    queueMicrotask(() => alertRef.current?.focus());
  }

  return (
    <div className="flex flex-col gap-2" data-testid="pay-now">
      <div
        ref={alertRef}
        tabIndex={-1}
        className="rounded-control focus-visible:ring-ring empty:hidden focus-visible:ring-2"
      >
        {errorKey ? <FormAlert>{t(`errors.${errorKey}`)}</FormAlert> : null}
      </div>
      <Button
        variant={variant}
        className={className ?? "self-start"}
        disabled={busy}
        onClick={() => void pay()}
        data-testid="pay-now-button"
      >
        {busy ? t("opening") : t("payNow")}
      </Button>
    </div>
  );
}
