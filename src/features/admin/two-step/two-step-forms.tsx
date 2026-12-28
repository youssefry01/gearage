"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { StatusLine } from "../ui/controls";
import { Input } from "../ui/fields";
import { useAdminAction } from "../ui/use-admin-action";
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
    onSuccess: () => router.replace(next),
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

  if (codes)
    return (
      <div className="flex flex-col gap-4" data-testid="staff-recovery">
        <h2 className="text-lg font-bold">{t("recoveryTitle")}</h2>
        <p className="text-small text-muted-foreground">{t("recoveryBody")}</p>
        <ul
          dir="ltr"
          translate="no"
          className="bg-muted rounded-control grid gap-1 p-4 font-mono sm:grid-cols-2"
        >
          {codes.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <Button onClick={() => router.replace(next)}>{t("recoveryDone")}</Button>
      </div>
    );

  return (
    <div className="flex flex-col gap-5">
      <ol className="text-small flex list-decimal flex-col gap-2 ps-5">
        <li>{t("step1")}</li>
        <li>{t("step2")}</li>
        <li>{t("step3")}</li>
      </ol>
      {/* A generated data: image of the setup address; it never leaves this page. White behind it so every phone can read it. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={qr}
        alt={t("qrAlt")}
        width={208}
        height={208}
        className="rounded-control self-center bg-white p-2"
      />
      <details className="text-small">
        <summary className="text-link hover:text-link-hover min-h-11 content-center font-semibold">
          {t("manual")}
        </summary>
        <p
          dir="ltr"
          translate="no"
          className="bg-muted rounded-control p-3 font-mono break-all"
          data-testid="staff-secret"
        >
          {secret}
        </p>
      </details>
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
