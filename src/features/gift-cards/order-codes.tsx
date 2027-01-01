"use client";

import { Check, Copy, ExternalLink, Eye, EyeOff, Flag, Video, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Dialog } from "radix-ui";
import { useId, useRef, useState } from "react";
import { Button, buttonStyles } from "@/components/ui/button";
import type { ProblemReason, ProblemStatus } from "@/domain/gift-codes";
import { Checkbox, FormAlert } from "@/features/auth/form-fields";
import { useRouter } from "@/i18n/navigation";
import type { ActionError } from "@/server/actions/client";
import { CodeTerms } from "./code-terms";
import { revealCodeAction } from "./gift-cards.actions";
import { ProblemForm } from "./problem-form";

export type OrderCode = {
  id: string;
  /** When the buyer first opened it, ready to show. */
  viewedAt: string | null;
  replacementFor: number | null;
  problem: {
    number: number;
    reason: ProblemReason;
    status: ProblemStatus;
    reply: string | null;
    /** The promised refund, ready to show. */
    refund: string | null;
  } | null;
};

export function useCodeError() {
  const t = useTranslations("GiftCards.errors");
  return (e: ActionError | undefined): string => {
    const key =
      e?.issue ??
      (e?.code === "RATE_LIMITED"
        ? "rate_limited"
        : e?.code === "UNAUTHENTICATED"
          ? "signed_out"
          : "generic");
    return t.has(key as never) ? t(key as never) : t("generic");
  };
}

/** The codes bought with one line of an order. A code is asked from the server only when its buyer presses "Show". */
export function OrderCodes({
  codes,
  title,
  redeemUrl,
  ownTerms,
  mailbox,
}: {
  codes: OrderCode[];
  title: string;
  redeemUrl: string | null;
  ownTerms: string | null;
  mailbox: string | null;
}) {
  const t = useTranslations("GiftCards");
  return (
    <section aria-label={t("codesOf", { title })} className="flex flex-col gap-3">
      <ul className="flex flex-col gap-3">
        {codes.map((c, i) => (
          <CodeRow
            key={c.id}
            code={c}
            label={codes.length > 1 ? t("codeNumber", { number: i + 1 }) : t("yourCode")}
            redeemUrl={redeemUrl}
            ownTerms={ownTerms}
            mailbox={mailbox}
          />
        ))}
      </ul>
    </section>
  );
}

function CodeRow({
  code: c,
  label,
  redeemUrl,
  ownTerms,
  mailbox,
}: {
  code: OrderCode;
  label: string;
  redeemUrl: string | null;
  ownTerms: string | null;
  mailbox: string | null;
}) {
  const t = useTranslations("GiftCards");
  const errorText = useCodeError();
  const router = useRouter();
  const [value, setValue] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shown = useRef<HTMLElement>(null);
  const show = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  const opened = c.viewedAt !== null || value !== null;

  async function reveal() {
    setBusy(true);
    setError(null);
    const res = await revealCodeAction({ codeId: c.id });
    setBusy(false);
    setAsking(false);
    if (!res.data) return setError(errorText(res.serverError));
    setValue(res.data.code);
    requestAnimationFrame(placeFocus);
  }

  /** The keyboard goes to the code when it is on the page, otherwise to the button that shows it. */
  function placeFocus() {
    (shown.current ?? show.current)?.focus();
  }

  function hide() {
    setValue(null);
    requestAnimationFrame(placeFocus);
  }

  async function copy() {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setError(t("copyFailed"));
    }
  }

  return (
    <li
      aria-labelledby={headingId}
      className="bg-background border-border rounded-panel flex flex-col gap-3 border p-4"
      data-testid="gift-code"
      data-opened={opened || undefined}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h3 id={headingId} className="font-semibold">
          {label}
          {c.replacementFor ? (
            <span className="text-small text-muted-foreground font-normal">
              {" "}
              · {t("replacementFor", { number: c.replacementFor })}
            </span>
          ) : null}
        </h3>
        <p className="text-small text-muted-foreground">
          {c.viewedAt
            ? t("openedAt", { date: c.viewedAt })
            : opened
              ? t("openedNow")
              : t("notOpened")}
        </p>
      </div>

      {value ? (
        <>
          <code
            ref={shown}
            tabIndex={-1}
            dir="ltr"
            translate="no"
            className="bg-secondary rounded-control block px-4 py-3 text-center font-mono text-lg font-semibold break-all select-all"
            data-testid="gift-code-value"
          >
            {value}
          </code>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => void copy()} data-testid="gift-code-copy">
              {copied ? (
                <Check aria-hidden className="size-4" />
              ) : (
                <Copy aria-hidden className="size-4" />
              )}
              {copied ? t("copied") : t("copy")}
            </Button>
            {redeemUrl ? (
              <a
                href={redeemUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonStyles({ variant: "secondary" })}
              >
                {t("redeem")}
                <ExternalLink aria-hidden className="size-4" />
              </a>
            ) : null}
            <Button variant="ghost" onClick={hide}>
              <EyeOff aria-hidden className="size-4" />
              {t("hide")}
            </Button>
          </div>
          <p role="status" className="sr-only">
            {copied ? t("copied") : ""}
          </p>
        </>
      ) : (
        <Button
          ref={show}
          className="self-start"
          disabled={busy}
          // Opened before: the recording was made then, so there is nothing to agree to again.
          onClick={() => (opened ? void reveal() : setAsking(true))}
          data-testid="gift-code-show"
        >
          <Eye aria-hidden className="size-4" />
          {t("show")}
        </Button>
      )}
      {error ? <FormAlert>{error}</FormAlert> : null}

      {c.problem ? <ProblemState problem={c.problem} mailbox={mailbox} /> : null}
      {opened && !reporting && (!c.problem || c.problem.status === "REJECTED") ? (
        <Button
          variant="ghost"
          className="text-small -ms-3 self-start px-3"
          onClick={() => setReporting(true)}
          data-testid="gift-code-report"
        >
          <Flag aria-hidden className="size-4" />
          {t("report")}
        </Button>
      ) : null}
      {reporting ? (
        <ProblemForm
          codeId={c.id}
          onClose={() => setReporting(false)}
          onSent={() => {
            setReporting(false);
            router.refresh();
          }}
        />
      ) : null}

      <Dialog.Root open={asking} onOpenChange={setAsking}>
        <Dialog.Portal>
          <Dialog.Overlay className="data-[state=open]:animate-fade-in fixed inset-0 z-50 bg-black/60" />
          <Dialog.Content
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              placeFocus();
            }}
            className="bg-background text-foreground rounded-panel fixed start-1/2 top-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto p-5 shadow-xl focus:outline-none sm:p-6 rtl:translate-x-1/2"
            data-testid="gift-code-dialog"
          >
            <div className="flex items-start justify-between gap-3">
              <Dialog.Title className="text-heading flex items-center gap-2 font-semibold">
                <Video aria-hidden className="text-warning size-6 shrink-0" />
                {t("before.title")}
              </Dialog.Title>
              <Dialog.Close
                aria-label={t("before.close")}
                className="rounded-control hover:bg-accent hover:text-accent-foreground -me-2 -mt-2 inline-flex size-11 shrink-0 items-center justify-center"
              >
                <X aria-hidden className="size-5" />
              </Dialog.Close>
            </div>
            <Dialog.Description className="text-muted-foreground">
              {t("before.body")}
            </Dialog.Description>
            <CodeTerms own={ownTerms} bare />
            <Checkbox
              id={`${c.id}-recording`}
              checked={recording}
              onChange={(e) => setRecording(e.target.checked)}
              data-testid="gift-code-recording"
            >
              {t("before.recording")}
            </Checkbox>
            <Button
              disabled={!recording || busy}
              onClick={() => void reveal()}
              data-testid="gift-code-open"
            >
              {t("show")}
            </Button>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </li>
  );
}

function ProblemState({
  problem: p,
  mailbox,
}: {
  problem: NonNullable<OrderCode["problem"]>;
  mailbox: string | null;
}) {
  const t = useTranslations("GiftCards");
  const waiting = p.status === "OPEN" || p.status === "WAITING";
  return (
    <div
      className="bg-secondary rounded-control text-small flex flex-col gap-1.5 p-3"
      data-testid="gift-code-problem"
      data-status={p.status}
    >
      <p className="font-semibold">
        {t("problem.number", { number: p.number })} · {t(`problem.status.${p.status}`)}
      </p>
      <p>{t(`problem.body.${p.status}`, { amount: p.refund ?? "" })}</p>
      {p.reply ? (
        <p>
          <span className="font-medium">{t("problem.reply")}</span>{" "}
          <bdi className="whitespace-pre-line">{p.reply}</bdi>
        </p>
      ) : null}
      {waiting && mailbox ? (
        <p>
          {t("problem.sendVideo", { number: p.number })}{" "}
          <a
            href={`mailto:${mailbox}?subject=${encodeURIComponent(t("problem.mailSubject", { number: p.number }))}`}
            className="inline-link text-link hover:text-link-hover underline underline-offset-4"
          >
            <bdi dir="ltr">{mailbox}</bdi>
          </a>
        </p>
      ) : null}
    </div>
  );
}
