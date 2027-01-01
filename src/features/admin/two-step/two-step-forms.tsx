"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { adminRoutes } from "@/config/admin-routes";
import { useRouter } from "@/i18n/navigation";
import { StatusLine } from "../ui/controls";
import { Input } from "../ui/fields";
import { useAdminAction } from "../ui/use-admin-action";
import { RecoveryCodes } from "./recovery-codes";
import { SetupCode } from "./setup-code";
import { confirmAuthenticatorAction, verifyStaffCodeAction } from "./two-step.actions";

const codeOf = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  return { code: String(new FormData(e.currentTarget).get("code") ?? "") };
};

/** Asked at every staff sign-in, and again after a working day. */
export function VerifyForm({ next }: { next: string }) {
  const t = useTranslations("Admin.twoStep");
  const router = useRouter();
  const { run, pending, message, fields } = useAdminAction(verifyStaffCodeAction, {
    refresh: false,
    // Whoever needed a recovery code sees how many are left, and can set up a new phone.
    onSuccess: (d) => router.replace(d.usedRecovery ? adminRoutes.signIn : next),
  });
  return (
    <form
      onSubmit={(e) => run(codeOf(e))}
      className="flex flex-col gap-4"
      data-testid="staff-verify"
    >
      <Input
        label={t("code")}
        hint={t("codeHint")}
        name="code"
        dir="ltr"
        autoComplete="one-time-code"
        autoFocus
        required
        maxLength={40}
        error={fields.code}
      />
      <Button type="submit" disabled={pending}>
        {pending ? t("checking") : t("verify")}
      </Button>
      {fields.code ? null : <StatusLine message={message} />}
      <details className="text-small" data-testid="staff-no-code">
        <summary className="text-link hover:text-link-hover min-h-11 content-center font-semibold">
          {t("noCode")}
        </summary>
        <ul className="text-muted-foreground flex list-disc flex-col gap-2 ps-5">
          <li>{t("noCodeRecovery")}</li>
          <li>{t("noCodeReset")}</li>
          <li>{t("noCodeOwner")}</li>
        </ul>
      </details>
    </form>
  );
}

/** First visit: scan, type one code, then keep the recovery codes. */
export function EnrollForm({ secret, qr, next }: { secret: string; qr: string; next: string }) {
  const t = useTranslations("Admin.twoStep");
  const router = useRouter();
  const [codes, setCodes] = useState<string[] | null>(null);
  const { run, pending, message, fields } = useAdminAction(confirmAuthenticatorAction, {
    refresh: false,
    onSuccess: (d) => setCodes(d.recoveryCodes),
  });

  if (codes) return <RecoveryCodes codes={codes} onDone={() => router.replace(next)} />;

  return (
    <div className="flex flex-col gap-5">
      <ol className="text-small flex list-decimal flex-col gap-2 ps-5">
        <li>{t("step1")}</li>
        <li>{t("step2")}</li>
        <li>{t("step3")}</li>
      </ol>
      <SetupCode secret={secret} qr={qr} />
      <form
        onSubmit={(e) => run(codeOf(e))}
        className="flex flex-col gap-4"
        data-testid="staff-enroll"
      >
        <Input
          label={t("code")}
          name="code"
          dir="ltr"
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          maxLength={7}
          error={fields.code}
        />
        <Button type="submit" disabled={pending}>
          {pending ? t("checking") : t("confirm")}
        </Button>
        {fields.code ? null : <StatusLine message={message} />}
      </form>
    </div>
  );
}
