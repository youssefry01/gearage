"use client";

import { Eye, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Button, buttonStyles } from "@/components/ui/button";
import { UPLOAD_MAX } from "@/domain/gift-codes";
import { ConfirmButton, StatusLine } from "../ui/controls";
import { Input, Textarea } from "../ui/fields";
import { useAdminAction } from "../ui/use-admin-action";
import {
  answerProblemAction,
  refundProblemAction,
  showCodeAction,
  uploadCodesAction,
  withdrawCodeAction,
} from "./codes.actions";

type Problems = Extract<
  NonNullable<Awaited<ReturnType<typeof uploadCodesAction>>["data"]>,
  { ok: false }
>["problems"];

/** Paste codes, or choose a text or CSV file. All or nothing: one wrong line and nothing is stored. */
export function UploadForm({ productId, today }: { productId: string; today: string }) {
  const t = useTranslations("Admin.codes");
  const [text, setText] = useState("");
  const [batch, setBatch] = useState(today);
  const [problems, setProblems] = useState<Problems>([]);
  const [done, setDone] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const { run, pending, message, fields } = useAdminAction(uploadCodesAction, {
    onSuccess: (d) => {
      if (!d.ok) return setProblems(d.problems);
      setText("");
      setDone(t("added", { count: d.added }));
    },
  });
  const lines = text.split("\n").filter((l) => l.trim()).length;
  const change = (value: string) => {
    setText(value);
    setProblems([]);
    setDone(null);
  };
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      data-testid="codes-upload"
      onSubmit={(e) => {
        e.preventDefault();
        setProblems([]);
        setDone(null);
        run({ productId, batch, text });
      }}
    >
      <Textarea
        label={t("list")}
        hint={t("listHint", { max: UPLOAD_MAX })}
        rows={7}
        dir="ltr"
        spellCheck={false}
        autoComplete="off"
        style={{ fontFamily: "monospace" }}
        value={text}
        onChange={(e) => change(e.target.value)}
        error={fields.text}
      />
      <Input
        label={t("batch")}
        hint={t("batchHint", { example: `${batch || today}-1` })}
        value={batch}
        maxLength={60}
        onChange={(e) => setBatch(e.target.value)}
        error={fields.batch}
      />
      {problems.length > 0 ? (
        <div role="alert" className="border-danger rounded-control text-small border p-3">
          <p className="font-semibold">{t("nothingStored")}</p>
          <ul className="flex flex-col">
            {problems.slice(0, 20).map((p) => (
              <li key={`${p.line}${p.issue}`}>
                {t("line", { line: p.line })}: {t(`problems.${p.issue}`)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={pending || lines === 0} data-testid="codes-save">
          {t("save", { count: lines })}
        </Button>
        <Button variant="secondary" onClick={() => file.current?.click()}>
          <Upload aria-hidden className="size-4" />
          {t("file")}
        </Button>
        <input
          ref={file}
          type="file"
          accept=".txt,.csv,text/plain,text/csv"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            const chosen = e.target.files?.[0];
            e.target.value = "";
            if (chosen) void chosen.text().then(change);
          }}
        />
      </div>
      <StatusLine message={message ?? (done ? { tone: "good", text: done } : null)} />
    </form>
  );
}

/** One code in a list: look at it (written down), or take a free one out of sale. */
export function CodeActions({
  id,
  reference,
  free,
}: {
  id: string;
  reference: string;
  free: boolean;
}) {
  const t = useTranslations("Admin.codes");
  const [code, setCode] = useState<string | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);
  const show = useAdminAction(showCodeAction, {
    refresh: false,
    onSuccess: (d) => setCode(d.code),
  });
  const withdraw = useAdminAction(withdrawCodeAction, { onSuccess: () => setWithdrawing(false) });
  return (
    <div className="flex min-w-56 flex-col items-end gap-2">
      {code ? (
        <code
          dir="ltr"
          translate="no"
          className="bg-secondary rounded-control px-3 py-2 font-mono font-semibold break-all select-all"
        >
          {code}
        </code>
      ) : null}
      <div className="flex flex-wrap justify-end gap-1">
        <Button
          variant="ghost"
          disabled={show.pending}
          aria-label={t(code ? "hideLabel" : "showLabel", { reference })}
          onClick={() => (code ? setCode(null) : show.run({ codeId: id }))}
        >
          <Eye aria-hidden className="size-4" />
          {t(code ? "hide" : "show")}
        </Button>
        {free && !withdrawing ? (
          <Button
            variant="ghost"
            aria-label={t("withdrawLabel", { reference })}
            onClick={() => setWithdrawing(true)}
          >
            {t("withdraw")}
          </Button>
        ) : null}
      </div>
      {withdrawing ? (
        <form
          noValidate
          className="flex w-full flex-col gap-2 text-start"
          onSubmit={(e) => {
            e.preventDefault();
            const reason = String(new FormData(e.currentTarget).get("reason") ?? "");
            withdraw.run({ codeId: id, reason });
          }}
        >
          <Input
            label={t("withdrawReason")}
            name="reason"
            maxLength={200}
            autoFocus
            error={withdraw.fields.reason}
          />
          <div className="flex gap-2">
            <button type="submit" disabled={withdraw.pending} className={buttonStyles()}>
              {t("withdraw")}
            </button>
            <Button variant="ghost" onClick={() => setWithdrawing(false)}>
              {t("keep")}
            </Button>
          </div>
        </form>
      ) : null}
      {show.message || withdraw.message ? (
        <StatusLine message={show.message ?? withdraw.message} />
      ) : null}
    </div>
  );
}

/** What to do with a report. One text for the buyer, and the four ways it can go on. */
export function ProblemActions({
  number,
  freeCodes,
  refund,
  canRefund,
}: {
  number: number;
  freeCodes: number;
  /** What would be sent back, ready to show. */
  refund: string;
  canRefund: boolean;
}) {
  const t = useTranslations("Admin.problems");
  const [reply, setReply] = useState("");
  const options = { success: t("saved") };
  const answer = useAdminAction(answerProblemAction, options);
  const money = useAdminAction(refundProblemAction, options);
  const busy = answer.pending || money.pending;
  return (
    <div className="flex flex-col gap-4" data-testid="problem-actions">
      <Textarea
        label={t("reply")}
        hint={t("replyHint")}
        value={reply}
        maxLength={1000}
        dir="auto"
        onChange={(e) => setReply(e.target.value)}
        error={answer.fields.reply}
      />
      <div className="flex flex-col items-stretch gap-2">
        <Button
          disabled={busy}
          onClick={() => answer.run({ number, action: "ask_video", reply })}
          data-testid="problem-ask"
        >
          {t("askVideo")}
        </Button>
        <ConfirmButton
          disabled={busy || freeCodes === 0}
          question={t("replaceQuestion")}
          confirm={t("replace")}
          onConfirm={() => answer.run({ number, action: "replace", reply })}
          testId="problem-replace"
        >
          {t("replaceWith", { count: freeCodes })}
        </ConfirmButton>
        {canRefund ? (
          <ConfirmButton
            disabled={busy}
            question={t("refundQuestion", { amount: refund })}
            confirm={t("refund")}
            onConfirm={() => money.run({ number, reply })}
            testId="problem-refund"
          >
            {t("refundAmount", { amount: refund })}
          </ConfirmButton>
        ) : null}
        <ConfirmButton
          disabled={busy}
          question={t("rejectQuestion")}
          confirm={t("reject")}
          onConfirm={() => answer.run({ number, action: "reject", reply })}
          variant="ghost"
          testId="problem-reject"
        >
          {t("reject")}
        </ConfirmButton>
      </div>
      <StatusLine message={answer.message ?? money.message} />
    </div>
  );
}
