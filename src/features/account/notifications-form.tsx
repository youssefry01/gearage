"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox, FormAlert } from "@/features/auth/form-fields";
import { useRouter } from "@/i18n/navigation";
import { setMarketingConsentAction } from "./account.actions";
import { useAccountActionError } from "./use-account-action-error";

/**
 * The one choice a person can make about email (M8a-2a, ADR 0041): news and offers, on or off, with one Save. The saved
 * result is announced in a status region and the history list below re-reads on refresh. Order and security email is
 * not a choice and is not a field here (the page says so in words).
 */
export function NotificationsForm({ initialMarketing }: { initialMarketing: boolean }) {
  const t = useTranslations("Account.notifications");
  const router = useRouter();
  const actionError = useAccountActionError();
  const [saved, setSaved] = useState<boolean | null>(initialMarketing);
  const [checked, setChecked] = useState(initialMarketing);
  const [pending, setPending] = useState(false);
  const [announce, setAnnounce] = useState<"on" | "off" | null>(null);
  const [formError, setFormError] = useState<string>();
  const dirty = checked !== saved;

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(undefined);
    setAnnounce(null);
    setPending(true);
    const res = await setMarketingConsentAction({ marketing: checked });
    setPending(false);
    if (res.data) {
      setSaved(res.data.marketing);
      setAnnounce(res.data.marketing ? "on" : "off");
      router.refresh();
      return;
    }
    setFormError(actionError(res.serverError));
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-4"
      data-testid="notifications-form"
    >
      <FormAlert>{formError}</FormAlert>
      <p
        role="status"
        className={
          announce
            ? "border-success text-success text-small rounded-control border px-3 py-2"
            : "sr-only"
        }
        data-testid="notifications-saved"
      >
        {announce ? t(announce === "on" ? "savedOn" : "savedOff") : ""}
      </p>
      <Checkbox
        id="marketing"
        name="marketing"
        checked={checked}
        onChange={(e) => {
          setChecked(e.target.checked);
          setAnnounce(null);
        }}
        aria-describedby="marketing-hint"
      >
        {t("marketingLabel")}
      </Checkbox>
      <p id="marketing-hint" className="text-muted-foreground text-small -mt-2 ps-12">
        {t("marketingHint")}
      </p>
      <Button
        type="submit"
        disabled={pending || !dirty}
        className="w-full sm:w-auto sm:self-start"
        data-testid="notifications-save"
      >
        {pending ? t("submitting") : t("submit")}
      </Button>
    </form>
  );
}
