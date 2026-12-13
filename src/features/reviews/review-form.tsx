"use client";

import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { REVIEW_LIMITS, reviewFieldsSchema } from "@/domain/review";
import { FormAlert, TextField } from "@/features/auth/form-fields";
import { zodResolver } from "@/features/auth/zod-resolver";
import { useAccountActionError } from "@/features/account/use-account-action-error";
import { saveReviewAction } from "./reviews.actions";

type Values = { rating: string; title: string; body: string };

/**
 * Write or edit a review. The stars are a native radio group (arrow keys work, one tab stop, a screen reader hears
 * "N stars, 3 of 5"); each star is a 44px target. Every field has a visible label and a translated error; a server
 * refusal shows in the form alert. After a save the parent shows the result and focus moves to its heading.
 */
export function ReviewForm({
  productId,
  mode,
  initial,
  onSaved,
  onCancel,
}: {
  productId: string;
  mode: "create" | "edit";
  initial?: { rating: number; title: string | null; body: string };
  onSaved: (kind: "posted" | "saved") => void;
  onCancel?: () => void;
}) {
  const t = useTranslations("Reviews");
  const errT = useTranslations("Reviews.errors");
  const actionError = useAccountActionError();
  const [formError, setFormError] = useState<string>();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const uid = useId();
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(reviewFieldsSchema) as never,
    defaultValues: {
      rating: initial ? String(initial.rating) : "",
      title: initial?.title ?? "",
      body: initial?.body ?? "",
    },
    mode: "onTouched",
  });
  const bodyLength = [...(useWatch({ control, name: "body" }) ?? "")].length;
  const rating = useWatch({ control, name: "rating" });

  useEffect(() => {
    if (mode === "edit") headingRef.current?.focus();
  }, [mode]);

  const translate = errT as unknown as (key: string, values?: Record<string, number>) => string;
  const text = (code: string | undefined) =>
    code
      ? errT.has(code as never)
        ? translate(code, { min: REVIEW_LIMITS.bodyMin, max: REVIEW_LIMITS.bodyMax })
        : errT("generic")
      : undefined;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(undefined);
    const res = await saveReviewAction({
      productId,
      rating: Number(values.rating),
      title: values.title,
      body: values.body,
    });
    if (res.data) {
      onSaved(res.data.created ? "posted" : "saved");
      return;
    }
    if (res.validationErrors) {
      setFormError(errT("generic"));
      return;
    }
    const e = res.serverError;
    if (e?.code === "UNAUTHENTICATED") {
      actionError(e);
      return;
    }
    const key =
      e?.issue ??
      (e?.code === "RATE_LIMITED"
        ? "rateLimited"
        : e?.code === "UNAVAILABLE"
          ? "unavailable"
          : "generic");
    setFormError(text(key));
  });

  const ratingError = text(errors.rating?.message);
  const bodyError = text(errors.body?.message);
  const bodyId = `${uid}-body`;
  const bodyHintId = `${bodyId}-hint`;
  const bodyErrorId = `${bodyId}-error`;

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      aria-labelledby={`${uid}-title`}
      className="border-border bg-background rounded-panel flex flex-col gap-5 border p-4 sm:p-6"
      data-testid="review-form"
    >
      <h3
        id={`${uid}-title`}
        ref={headingRef}
        tabIndex={-1}
        className="text-heading font-semibold outline-none"
      >
        {mode === "edit" ? t("yourReviewTitle") : t("writeTitle")}
      </h3>
      <FormAlert>{formError}</FormAlert>

      <fieldset
        className="flex flex-col gap-1.5"
        aria-describedby={ratingError ? `${uid}-rating-error` : undefined}
      >
        <legend className="text-small mb-1.5 font-semibold">{t("ratingLegend")}</legend>
        <div className="flex">
          {[1, 2, 3, 4, 5].map((n) => {
            const filled = Number(rating) >= n;
            return (
              <label
                key={n}
                className="relative flex size-11 cursor-pointer items-center justify-center"
              >
                <input
                  type="radio"
                  value={String(n)}
                  aria-label={t("ratingOption", { count: n })}
                  className="peer absolute inset-0 size-full cursor-pointer opacity-0"
                  {...register("rating")}
                />
                <Star
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className={`peer-focus-visible:outline-ring size-7 rounded-sm peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 ${
                    filled ? "text-primary fill-current" : "text-input"
                  }`}
                />
              </label>
            );
          })}
        </div>
        {ratingError ? (
          <p id={`${uid}-rating-error`} role="alert" className="text-small text-danger">
            {ratingError}
          </p>
        ) : null}
      </fieldset>

      <TextField
        label={t("titleLabel")}
        autoComplete="off"
        maxLength={REVIEW_LIMITS.titleMax}
        error={text(errors.title?.message)}
        {...register("title")}
      />

      <div className="flex flex-col gap-1.5">
        <label htmlFor={bodyId} className="text-small font-semibold">
          {t("bodyLabel")}
        </label>
        <textarea
          id={bodyId}
          rows={6}
          dir="auto"
          aria-invalid={bodyError ? true : undefined}
          aria-describedby={[bodyHintId, bodyError ? bodyErrorId : null].filter(Boolean).join(" ")}
          className="border-input bg-background text-foreground rounded-control aria-invalid:border-danger min-h-32 w-full border px-3 py-2"
          {...register("body")}
        />
        <p id={bodyHintId} className="text-small text-muted-foreground">
          {t("bodyHint", { min: REVIEW_LIMITS.bodyMin, max: REVIEW_LIMITS.bodyMax })}{" "}
          <span data-testid="review-counter">
            {t("counter", { count: bodyLength, max: REVIEW_LIMITS.bodyMax })}
          </span>
        </p>
        {bodyError ? (
          <p id={bodyErrorId} role="alert" className="text-small text-danger">
            {bodyError}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={isSubmitting} data-testid="review-submit">
          {mode === "edit" ? t("saveChanges") : t("post")}
        </Button>
        {onCancel ? (
          <Button type="button" variant="secondary" onClick={onCancel}>
            {t("cancelEdit")}
          </Button>
        ) : null}
      </div>
    </form>
  );
}
