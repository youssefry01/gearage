"use client";

import { useLocale, useTranslations } from "next-intl";
import { useId, useRef, useState, type FormEvent } from "react";
import { Button, buttonStyles } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { QUESTION_LENGTH } from "@/domain/questions";
import { useAccountStateStore } from "@/features/account/account-state-store";
import { FormAlert } from "@/features/auth/form-fields";
import type { Locale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import { askQuestionAction } from "./questions.actions";

/** One field and one button. The answer comes by email, and then stands on the page for everyone. */
export function AskForm({ productId, loginHref }: { productId: string; loginHref: string }) {
  const t = useTranslations("Questions");
  const id = useId();
  const locale = useLocale() as Locale;
  const signedOut = useAccountStateStore((s) => s.status) === "signed-out";
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const done = useRef<HTMLParagraphElement>(null);

  async function send(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldError(null);
    const length = text.replace(/\s+/g, " ").trim().length;
    if (length < QUESTION_LENGTH.min) return setFieldError(t("errors.too_short"));
    setBusy(true);
    const res = await askQuestionAction({ productId, question: text, locale });
    setBusy(false);
    if (res.data) {
      setText("");
      setSent(true);
      requestAnimationFrame(() => done.current?.focus());
      return;
    }
    if (res.validationErrors) return setFieldError(t("errors.too_short"));
    const key =
      res.serverError?.issue ??
      (res.serverError?.code === "RATE_LIMITED"
        ? "rate_limited"
        : res.serverError?.code === "UNAUTHENTICATED"
          ? "signed_out"
          : "generic");
    setError(t.has(`errors.${key}` as never) ? t(`errors.${key}` as never) : t("errors.generic"));
  }

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="bg-card rounded-panel flex flex-col items-start gap-4 p-5 sm:p-6"
      data-testid="ask"
    >
      <div className="flex flex-col gap-1">
        <h3 id={`${id}-title`} className="text-heading font-semibold">
          {t("askTitle")}
        </h3>
        <p className="text-small text-muted-foreground">{t("askBody")}</p>
      </div>
      {signedOut ? (
        <Link href={loginHref} className={buttonStyles({ variant: "secondary" })}>
          {t("signIn")}
        </Link>
      ) : (
        <>
          <form noValidate onSubmit={(e) => void send(e)} className="flex w-full flex-col gap-3">
            <label htmlFor={`${id}-question`} className="text-small font-semibold">
              {t("label")}
            </label>
            <textarea
              id={`${id}-question`}
              rows={3}
              maxLength={QUESTION_LENGTH.max}
              dir="auto"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setSent(false);
              }}
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={fieldError ? `${id}-error` : undefined}
              className="border-input bg-background text-foreground rounded-control aria-invalid:border-danger w-full border px-3 py-2"
              data-testid="ask-text"
            />
            {fieldError ? (
              <p id={`${id}-error`} role="alert" className="text-small text-danger">
                {fieldError}
              </p>
            ) : null}
            {error ? <FormAlert>{error}</FormAlert> : null}
            <Button type="submit" disabled={busy} className="self-start" data-testid="ask-send">
              {t("send")}
            </Button>
          </form>
          <p
            ref={done}
            tabIndex={-1}
            role="status"
            className="text-small text-success outline-none"
          >
            {sent ? t("sent") : ""}
          </p>
          <p className="text-small text-muted-foreground">
            {t.rich("orders", {
              link: (chunks) => (
                <Link
                  href={routes.contact}
                  className="inline-link text-link hover:text-link-hover underline underline-offset-4"
                >
                  {chunks}
                </Link>
              ),
            })}
          </p>
        </>
      )}
    </section>
  );
}
