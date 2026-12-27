"use client";

import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/features/auth/form-fields";
import { useAccountActionError } from "@/features/account/use-account-action-error";
import { useRouter } from "@/i18n/navigation";
import { cancelReturnAction } from "./orders.actions";

/**
 * Cancel one open return, with an inline question. Stays mounted after the return closes, so the live region that
 * announces the result survives the refresh.
 */
export function CancelReturn({
  returnId,
  number,
  open,
}: {
  returnId: string;
  number: number;
  open: boolean;
}) {
  const t = useTranslations("Account.returns");
  const router = useRouter();
  const actionError = useAccountActionError();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string>();
  const openRef = useRef<HTMLButtonElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  const doneRef = useRef<HTMLParagraphElement>(null);

  async function cancel() {
    setBusy(true);
    setError(undefined);
    const res = await cancelReturnAction({ returnId });
    setBusy(false);
    if (res.serverError?.code === "UNAUTHENTICATED") return actionError(res.serverError);
    setConfirming(false);
    if (res.data) {
      setDone(true);
      queueMicrotask(() => doneRef.current?.focus());
    } else {
      setError(
        t(
          res.serverError?.issue === "not_cancellable"
            ? "errors.not_cancellable"
            : "errors.generic",
        ),
      );
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-2">
      <p
        ref={doneRef}
        tabIndex={-1}
        role="status"
        className={done ? "text-success text-small" : "sr-only"}
      >
        {done ? t("cancelled") : ""}
      </p>
      <FormAlert>{error}</FormAlert>
      {open && !done && !confirming ? (
        <Button
          ref={openRef}
          variant="secondary"
          className="self-start"
          onClick={() => {
            setConfirming(true);
            queueMicrotask(() => keepRef.current?.focus());
          }}
          data-testid="return-cancel-open"
        >
          {t("cancel", { number })}
        </Button>
      ) : null}
      {open && !done && confirming ? (
        <div role="group" aria-label={t("cancelQuestion")} className="flex flex-col gap-2">
          <p className="font-semibold">{t("cancelQuestion")}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              ref={keepRef}
              variant="secondary"
              onClick={() => {
                setConfirming(false);
                queueMicrotask(() => openRef.current?.focus());
              }}
            >
              {t("keep")}
            </Button>
            <Button
              disabled={busy}
              onClick={() => void cancel()}
              data-testid="return-cancel-confirm"
            >
              {t("confirm")}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
