"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmButton, StatusLine } from "../ui/controls";
import { Badge } from "../ui/kit";

export type RecordRow = {
  id: string;
  title: string;
  detail: string;
  badge?: { tone: "good" | "warn" | "neutral" | "bad"; text: string };
};

/** A list where one row at a time opens its form in place. `form` draws the fields for a row, or for a new one (null). */
export function RecordList({
  rows,
  addLabel,
  form,
  empty,
}: {
  rows: RecordRow[];
  addLabel: string;
  form: (id: string | null, close: () => void) => ReactNode;
  empty: string;
}) {
  const c = useTranslations("Admin.common");
  const [open, setOpen] = useState<string | null>(null);
  const close = () => setOpen(null);
  return (
    <div className="flex flex-col gap-4">
      <Button className="self-start" onClick={() => setOpen("new")} data-testid="record-add">
        {addLabel}
      </Button>
      {open === "new" ? (
        <div className="border-primary bg-card rounded-panel border p-4 sm:p-5">
          {form(null, close)}
        </div>
      ) : null}
      {rows.length === 0 ? (
        <p className="text-muted-foreground">{empty}</p>
      ) : (
        <ul className="border-border bg-card rounded-panel divide-border divide-y border">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-col gap-4 px-4 py-3" data-testid="record-row">
              <div className="flex flex-wrap items-center gap-3">
                <span className="min-w-0 flex-1 basis-56">
                  <bdi className="font-semibold">{r.title}</bdi>
                  <span className="text-small text-muted-foreground block">{r.detail}</span>
                </span>
                {r.badge ? <Badge tone={r.badge.tone}>{r.badge.text}</Badge> : null}
                <Button
                  variant="secondary"
                  aria-expanded={open === r.id}
                  aria-label={`${c("edit")}: ${r.title}`}
                  onClick={() => setOpen(open === r.id ? null : r.id)}
                >
                  {c("edit")}
                </Button>
              </div>
              {open === r.id ? form(r.id, close) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export const reader = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const d = new FormData(e.currentTarget);
  return {
    text: (n: string) => String(d.get(n) ?? ""),
    on: (n: string) => d.get(n) === "on",
    all: (n: string) => d.getAll(n).map(String),
  };
};

export function FormFooter({
  pending,
  onCancel,
  message,
  remove,
}: {
  pending: boolean;
  onCancel: () => void;
  message: { tone: "good" | "bad"; text: string } | null;
  remove?: { question: string; run: () => void; pending: boolean };
}) {
  const c = useTranslations("Admin.common");
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? c("saving") : c("save")}
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          {c("cancel")}
        </Button>
        {remove ? (
          <span className="ms-auto">
            <ConfirmButton
              question={remove.question}
              confirm={c("delete")}
              disabled={remove.pending}
              onConfirm={remove.run}
            >
              {c("delete")}
            </ConfirmButton>
          </span>
        ) : null}
      </div>
      <StatusLine message={message} />
    </>
  );
}
