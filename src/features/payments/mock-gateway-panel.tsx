"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { checkoutRoutes } from "@/config/routes";
import { useAccountActionError } from "@/features/account/use-account-action-error";
import { FormAlert } from "@/features/auth/form-fields";
import { useRouter } from "@/i18n/navigation";
import { mockGatewayAction } from "./payments.actions";

/**
 * The two buttons of the stand-in gateway page (development and tests only, ADR 0037). Pressing one asks the SERVER to
 * answer the attempt as a gateway would (a signed message to the shared handler); the browser only navigates to the
 * payment-return page afterwards, which re-reads the order. A decline leaves the order waiting, like a real declined
 * card, so the buttons stay for another go.
 */
export function MockGatewayPanel({
  paymentId,
  orderId,
  open,
}: {
  paymentId: string;
  orderId: string;
  open: boolean;
}) {
  const t = useTranslations("Payment.mock");
  const router = useRouter();
  const actionError = useAccountActionError();
  const [busy, setBusy] = useState<"pay" | "decline" | null>(null);
  const [declined, setDeclined] = useState(false);
  const [failed, setFailed] = useState(false);

  async function answer(choice: "pay" | "decline") {
    setBusy(choice);
    setFailed(false);
    setDeclined(false);
    const res = await mockGatewayAction({ paymentId, answer: choice });
    if (res?.data) {
      if (choice === "pay") {
        router.replace(checkoutRoutes.paymentReturn(orderId));
        return;
      }
      setDeclined(true);
      setBusy(null);
      return;
    }
    if (res?.serverError?.code === "UNAUTHENTICATED") {
      actionError(res.serverError);
      return;
    }
    setFailed(true);
    setBusy(null);
  }

  return (
    <div className="flex flex-col gap-4" data-testid="mock-gateway">
      <p role="status" aria-live="polite" className="sr-only">
        {declined ? t("declined") : ""}
      </p>
      {declined ? (
        <p
          aria-hidden="true"
          className="text-small border-warning text-foreground rounded-control border px-3 py-2"
          data-testid="mock-declined"
        >
          {t("declined")}
        </p>
      ) : null}
      <FormAlert>{failed ? t("failed") : undefined}</FormAlert>
      {open ? (
        <div className="flex flex-wrap gap-3">
          <Button
            disabled={busy !== null}
            onClick={() => void answer("pay")}
            data-testid="mock-pay"
          >
            {busy === "pay" ? t("working") : t("pay")}
          </Button>
          <Button
            variant="secondary"
            disabled={busy !== null}
            onClick={() => void answer("decline")}
            data-testid="mock-decline"
          >
            {busy === "decline" ? t("working") : t("decline")}
          </Button>
        </div>
      ) : (
        <p className="text-muted-foreground" data-testid="mock-closed">
          {t("closed")}
        </p>
      )}
    </div>
  );
}
