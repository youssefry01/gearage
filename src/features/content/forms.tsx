"use client";

import { TRAP_FIELD } from "@/config/forms";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { CONTACT_TOPICS } from "@/domain/store-content";
import { useAccountStateStore } from "@/features/account/account-state-store";
import { useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import {
  acceptTermsAction,
  newsletterTokenAction,
  sendContactAction,
  subscribeAction,
} from "./content.actions";

const control =
  "border-input bg-background text-foreground placeholder:text-muted-foreground rounded-control min-h-11 w-full border px-3 py-2 aria-invalid:border-danger";

function useErrorText() {
  const t = useTranslations("Contact.errors");
  return (code: string | undefined) =>
    code ? (t.has(code as never) ? t(code as never) : t("generic")) : undefined;
}
const firstError = (tree: unknown, field: string): string | undefined =>
  (tree as Record<string, { _errors?: string[] }> | undefined)?.[field]?._errors?.[0];

/** Name, address, subject and message. The hidden field is a trap for robots. */
export function ContactForm({
  initial,
}: {
  initial: { name: string; email: string; topic: string; order: string };
}) {
  const t = useTranslations("Contact");
  const locale = useLocale() as Locale;
  const errorText = useErrorText();
  const id = useId();
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [sent, setSent] = useState<number | null | undefined>(undefined);
  const done = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (sent !== undefined) done.current?.focus();
  }, [sent]);

  if (sent !== undefined)
    return (
      <div
        ref={done}
        tabIndex={-1}
        role="status"
        className="border-success rounded-panel flex flex-col gap-2 border p-6 outline-none"
        data-testid="contact-sent"
      >
        <h2 className="text-heading font-semibold">{t("sentTitle")}</h2>
        <p>{sent ? t("sentBody", { number: sent }) : t("sentPlain")}</p>
      </div>
    );

  const field = (name: string) => ({
    id: `${id}-${name}`,
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${id}-${name}-error` : undefined,
    className: control,
  });
  const error = (name: string) =>
    errors[name] ? (
      <p id={`${id}-${name}-error`} role="alert" className="text-small text-danger">
        {errors[name]}
      </p>
    ) : null;
  const label = (name: string, text: string) => (
    <label htmlFor={`${id}-${name}`} className="text-small font-semibold">
      {text}
    </label>
  );
  return (
    <form
      ref={form}
      noValidate
      className="flex flex-col gap-5"
      data-testid="contact-form"
      onSubmit={(e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        const x = (n: string) => String(d.get(n) ?? "");
        start(async () => {
          const res = await sendContactAction({
            name: x("name"),
            email: x("email"),
            topic: x("topic") as "ORDER",
            orderNumber: x("orderNumber"),
            body: x("body"),
            locale,
            website: x(TRAP_FIELD),
          }).catch(() => undefined);
          if (res?.data) return setSent(res.data.number);
          const v = res?.validationErrors;
          const found = Object.fromEntries(
            ["name", "email", "topic", "orderNumber", "body"].map((f) => [
              f,
              errorText(f === "topic" && firstError(v, f) ? "topic" : firstError(v, f)),
            ]),
          );
          setErrors(
            v
              ? found
              : {
                  form: errorText(
                    res?.serverError?.code === "RATE_LIMITED" ? "rate_limited" : "generic",
                  ),
                },
          );
          const first = Object.keys(found).find((f) => found[f]);
          if (first) form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
        });
      }}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          {label("name", t("name"))}
          <input
            {...field("name")}
            autoComplete="name"
            maxLength={120}
            defaultValue={initial.name}
          />
          {error("name")}
        </div>
        <div className="flex flex-col gap-1.5">
          {label("email", t("email"))}
          <input
            {...field("email")}
            type="email"
            autoComplete="email"
            dir="ltr"
            maxLength={254}
            defaultValue={initial.email}
          />
          {error("email")}
        </div>
        <div className="flex flex-col gap-1.5">
          {label("topic", t("topic"))}
          <select {...field("topic")} defaultValue={initial.topic}>
            <option value="">{t("choose")}</option>
            {CONTACT_TOPICS.map((o) => (
              <option key={o} value={o}>
                {t(`topics.${o}`)}
              </option>
            ))}
          </select>
          {error("topic")}
        </div>
        <div className="flex flex-col gap-1.5">
          {label("orderNumber", t("order"))}
          <input
            {...field("orderNumber")}
            inputMode="numeric"
            dir="ltr"
            maxLength={10}
            defaultValue={initial.order}
          />
          {error("orderNumber")}
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        {label("body", t("message"))}
        <textarea {...field("body")} rows={7} maxLength={4000} />
        {error("body")}
      </div>
      <div aria-hidden className="absolute -start-[9999px]">
        <label>
          Leave this empty
          <input
            name={TRAP_FIELD}
            tabIndex={-1}
            autoComplete="off"
            data-1p-ignore
            data-lpignore="true"
            className="size-px"
          />
        </label>
      </div>
      <p className="text-small text-muted-foreground">{t("privacy")}</p>
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? t("sending") : t("send")}
      </Button>
      <p role="alert" className="text-small text-danger min-h-5">
        {errors.form ?? ""}
      </p>
    </form>
  );
}

export function NewsletterForm() {
  const t = useTranslations("Newsletter");
  const locale = useLocale() as Locale;
  const id = useId();
  const [pending, start] = useTransition();
  const [state, setState] = useState<"idle" | "sent" | "email" | "error">("idle");
  return (
    <form
      noValidate
      className="flex flex-col gap-2"
      data-testid="newsletter-form"
      onSubmit={(e) => {
        e.preventDefault();
        const email = String(new FormData(e.currentTarget).get("email") ?? "");
        start(async () => {
          const res = await subscribeAction({ email, locale }).catch(() => undefined);
          setState(res?.data ? "sent" : res?.validationErrors ? "email" : "error");
        });
      }}
    >
      <label htmlFor={id} className="font-semibold">
        {t("title")}
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id={id}
          name="email"
          type="email"
          autoComplete="email"
          dir="ltr"
          placeholder="name@example.com"
          aria-invalid={state === "email" ? true : undefined}
          aria-describedby={`${id}-s`}
          className={`${control} flex-1 basis-48`}
        />
        <Button type="submit" variant="secondary" disabled={pending}>
          {t("join")}
        </Button>
      </div>
      <p
        id={`${id}-s`}
        role="status"
        className={`text-small ${state === "email" || state === "error" ? "text-danger" : state === "sent" ? "text-success" : "text-muted-foreground"}`}
      >
        {t(state === "idle" ? "hint" : state)}
      </p>
    </form>
  );
}

/** The page the emailed link opens. The token is in the fragment, which never reaches a log, and is used only on a press. */
export function NewsletterLink() {
  const t = useTranslations("Newsletter");
  const [pending, start] = useTransition();
  const [state, setState] = useState<"ask" | "confirmed" | "stopped" | "unknown">("ask");
  const run = (action: "confirm" | "unsubscribe") =>
    start(async () => {
      const token = new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
      const res = await newsletterTokenAction({ token, action }).catch(() => undefined);
      setState(res?.data ? (action === "confirm" ? "confirmed" : "stopped") : "unknown");
    });
  return (
    <div className="flex flex-col gap-4">
      <p role="status" className={state === "unknown" ? "text-danger" : ""}>
        {t(state === "ask" ? "askBody" : state)}
      </p>
      <div className="flex flex-wrap gap-3">
        {state === "ask" ? (
          <Button
            disabled={pending}
            onClick={() => run("confirm")}
            data-testid="newsletter-confirm"
          >
            {t("confirm")}
          </Button>
        ) : null}
        {state === "ask" || state === "confirmed" ? (
          <Button variant="secondary" disabled={pending} onClick={() => run("unsubscribe")}>
            {t("stop")}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export function AcceptTermsForm({ next }: { next: string }) {
  const t = useTranslations("Legal");
  const router = useRouter();
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <Button
        className="self-start"
        disabled={pending}
        data-testid="accept-terms"
        onClick={() =>
          start(async () => {
            const res = await acceptTermsAction({ accepted: true }).catch(() => undefined);
            if (res?.data) {
              void useAccountStateStore.getState().refresh();
              router.replace(next);
            } else setFailed(true);
          })
        }
      >
        {t("accept")}
      </Button>
      <p role="alert" className="text-small text-danger">
        {failed ? t("failed") : ""}
      </p>
    </div>
  );
}
