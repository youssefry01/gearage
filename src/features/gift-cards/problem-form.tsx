"use client";

import { useTranslations } from "next-intl";
import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { PROBLEM_REASONS, type ProblemReason } from "@/domain/gift-codes";
import { FormAlert, TextField } from "@/features/auth/form-fields";
import { reportProblemAction } from "./gift-cards.actions";
import { useCodeError } from "./order-codes";

const control =
  "border-input bg-background text-foreground rounded-control min-h-11 w-full border px-3 py-2 aria-invalid:border-danger";

/** "This code does not work." The recording comes as a link, or later by email with the number of the report. */
export function ProblemForm({
  codeId,
  onSent,
  onClose,
}: {
  codeId: string;
  onSent: () => void;
  onClose: () => void;
}) {
  const t = useTranslations("GiftCards");
  const errorText = useCodeError();
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<{ details?: string; videoUrl?: string }>({});

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    setFields({});
    const res = await reportProblemAction({
      codeId,
      reason: String(data.get("reason")) as ProblemReason,
      details: String(data.get("details") ?? ""),
      videoUrl: String(data.get("videoUrl") ?? ""),
    });
    setBusy(false);
    if (res.data) return onSent();
    if (res.validationErrors) {
      const v = res.validationErrors as Record<string, { _errors?: string[] } | undefined>;
      setFields({
        ...(v.details ? { details: t("errors.details") } : {}),
        ...(v.videoUrl ? { videoUrl: t("errors.link") } : {}),
      });
      return;
    }
    setError(errorText(res.serverError));
  }

  return (
    <form
      noValidate
      onSubmit={(e) => void send(e)}
      className="border-border flex flex-col gap-4 border-t pt-4"
      data-testid="problem-form"
    >
      <h4 className="font-semibold">{t("form.title")}</h4>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-reason`} className="text-small font-semibold">
          {t("form.reason")}
        </label>
        <select id={`${id}-reason`} name="reason" className={control} autoFocus>
          {PROBLEM_REASONS.map((r) => (
            <option key={r} value={r}>
              {t(`reasons.${r}`)}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-details`} className="text-small font-semibold">
          {t("form.details")}
        </label>
        <textarea
          id={`${id}-details`}
          name="details"
          rows={4}
          maxLength={2000}
          aria-invalid={fields.details ? true : undefined}
          aria-describedby={fields.details ? `${id}-details-error` : undefined}
          className={control}
        />
        {fields.details ? (
          <p id={`${id}-details-error`} role="alert" className="text-small text-danger">
            {fields.details}
          </p>
        ) : null}
      </div>
      <TextField
        label={t("form.video")}
        hint={t("form.videoHint")}
        name="videoUrl"
        type="url"
        inputMode="url"
        dir="ltr"
        maxLength={500}
        placeholder="https://"
        error={fields.videoUrl}
      />
      {error ? <FormAlert>{error}</FormAlert> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy} data-testid="problem-send">
          {t("form.send")}
        </Button>
        <Button variant="ghost" onClick={onClose}>
          {t("form.cancel")}
        </Button>
      </div>
    </form>
  );
}
