"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { StatusLine } from "../ui/controls";
import { Input } from "../ui/fields";
import { useAdminAction } from "../ui/use-admin-action";
import { RecoveryCodes } from "./recovery-codes";
import { SetupCode } from "./setup-code";
import { renewRecoveryCodesAction, replaceAuthenticatorAction } from "./two-step.actions";

/** The codes on screen until the person says they are saved; only then the page is read again. */
function useNewCodes() {
  const router = useRouter();
  const [codes, setCodes] = useState<string[] | null>(null);
  return {
    show: (d: { recoveryCodes: string[] }) => setCodes(d.recoveryCodes),
    shown: codes ? (
      <RecoveryCodes
        codes={codes}
        onDone={() => {
          setCodes(null);
          router.refresh();
        }}
      />
    ) : null,
  };
}

const read = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const form = new FormData(e.currentTarget);
  return (name: string) => String(form.get(name) ?? "");
};

export function RenewCodesForm() {
  const t = useTranslations("Admin.twoStep");
  const { show, shown } = useNewCodes();
  const { run, pending, message, fields } = useAdminAction(renewRecoveryCodesAction, {
    refresh: false,
    onSuccess: show,
  });
  if (shown) return shown;
  return (
    <form
      noValidate
      onSubmit={(e) => run({ code: read(e)("code") })}
      className="flex max-w-md flex-col gap-4"
      data-testid="renew-codes"
    >
      <Input
        label={t("currentCode")}
        hint={t("currentCodeHint")}
        name="code"
        dir="ltr"
        autoComplete="one-time-code"
        required
        maxLength={40}
        error={fields.code}
      />
      <Button type="submit" variant="secondary" disabled={pending} className="self-start">
        {pending ? t("checking") : t("renew")}
      </Button>
      {fields.code ? null : <StatusLine message={message} />}
    </form>
  );
}

export type PhoneOffer = { secret: string; qr: string; sealed: string };

export function NewPhoneForm({ offer }: { offer: PhoneOffer }) {
  const t = useTranslations("Admin.twoStep");
  // Every visit makes a new square; the one that was scanned has to stay.
  const [kept] = useState(offer);
  const [open, setOpen] = useState(false);
  const { show, shown } = useNewCodes();
  const { run, pending, message, fields } = useAdminAction(replaceAuthenticatorAction, {
    refresh: false,
    onSuccess: (d) => {
      setOpen(false);
      show(d);
    },
  });
  if (shown) return shown;
  if (!open)
    return (
      <Button variant="secondary" className="self-start" onClick={() => setOpen(true)}>
        {t("newPhone")}
      </Button>
    );
  return (
    <form
      noValidate
      onSubmit={(e) => {
        const text = read(e);
        run({ code: text("code"), newCode: text("newCode"), sealed: kept.sealed });
      }}
      className="flex max-w-md flex-col gap-4"
      data-testid="new-phone"
    >
      <ol className="text-small flex list-decimal flex-col gap-2 ps-5">
        <li>{t("step1")}</li>
        <li>{t("step2")}</li>
        <li>{t("newStep3")}</li>
      </ol>
      <SetupCode secret={kept.secret} qr={kept.qr} />
      <Input
        label={t("newCode")}
        name="newCode"
        dir="ltr"
        inputMode="numeric"
        autoComplete="off"
        required
        maxLength={6}
        error={fields.newCode}
      />
      <Input
        label={t("currentCode")}
        hint={t("currentCodeHint")}
        name="code"
        dir="ltr"
        autoComplete="off"
        required
        maxLength={40}
        error={fields.code}
      />
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? t("checking") : t("newPhoneConfirm")}
      </Button>
      {fields.code || fields.newCode ? null : <StatusLine message={message} />}
    </form>
  );
}
