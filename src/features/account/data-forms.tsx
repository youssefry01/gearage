"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox, FormAlert, PasswordField, useErrorText } from "@/features/auth/form-fields";
import type { Locale } from "@/i18n/locales";
import type { ActionError } from "@/server/actions/client";
import { deleteAccountAction, exportDataAction } from "./account.actions";
import { useAccountActionError } from "./use-account-action-error";

/** Splits a failed result into the password field's message and the form alert. */
function useFailure() {
  const errorText = useErrorText();
  const actionError = useAccountActionError();
  return (error: ActionError | undefined) =>
    error?.field === "password"
      ? { field: errorText(error.issue), form: undefined }
      : { field: undefined, form: actionError(error) };
}

function download(fileName: string, json: string): void {
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  // Revoking at once can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function ExportForm() {
  const t = useTranslations("Account.data");
  const failure = useFailure();
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<{ field?: string; form?: string }>({});

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setDone(false);
    setError({});
    const res = await exportDataAction({ password });
    setPending(false);
    if (res.data) {
      download(res.data.fileName, res.data.json);
      setPassword("");
      setDone(true);
      return;
    }
    setError(failure(res.serverError));
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4" data-testid="export-form">
      <FormAlert>{error.form}</FormAlert>
      <p role="status" className={done ? "text-success text-small" : "sr-only"}>
        {done ? t("exportDone") : ""}
      </p>
      <PasswordField
        label={t("password")}
        name="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={error.field}
      />
      <Button
        type="submit"
        disabled={pending || !password}
        className="w-full sm:w-auto sm:self-start"
      >
        {pending ? t("exportWorking") : t("exportSubmit")}
      </Button>
    </form>
  );
}

export function DeleteAccountForm() {
  const t = useTranslations("Account.data");
  const locale = useLocale() as Locale;
  const failure = useFailure();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<{ field?: string; form?: string }>({});

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!confirm) {
      setError({ form: t("confirmRequired") });
      return;
    }
    setPending(true);
    setError({});
    const res = await deleteAccountAction({ password, confirm: true, locale });
    if (res.data) {
      // A full load, so no signed-in state survives in memory.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- the full load is the point
      window.location.assign(`/${locale}/login?deleted=1`);
      return;
    }
    setPending(false);
    setError(failure(res.serverError));
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4" data-testid="delete-form">
      <FormAlert>{error.form}</FormAlert>
      <PasswordField
        label={t("password")}
        name="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={error.field}
      />
      <Checkbox
        id="delete-confirm"
        name="confirm"
        checked={confirm}
        onChange={(e) => setConfirm(e.target.checked)}
      >
        {t("confirm")}
      </Checkbox>
      <Button
        type="submit"
        variant="secondary"
        disabled={pending || !password}
        className="border-danger text-danger w-full sm:w-auto sm:self-start"
      >
        {pending ? t("deleteWorking") : t("deleteSubmit")}
      </Button>
    </form>
  );
}
