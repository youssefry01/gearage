"use client";

import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { Button, type ButtonVariant } from "@/components/ui/button";

export function StatusLine({
  message,
}: {
  message: { tone: "good" | "bad"; text: string } | null;
}) {
  // The region stays in the page, so a screen reader hears what appears in it.
  return (
    <p
      role="status"
      className={`text-small min-h-5 ${message?.tone === "bad" ? "text-danger" : "text-success"}`}
    >
      {message?.text ?? ""}
    </p>
  );
}

/** A button that asks once before doing something that is hard to take back. */
export function ConfirmButton({
  children,
  question,
  confirm,
  onConfirm,
  disabled,
  variant = "secondary",
  testId,
}: {
  children: ReactNode;
  question: string;
  confirm: string;
  onConfirm: () => void;
  disabled?: boolean;
  variant?: ButtonVariant;
  testId?: string;
}) {
  const t = useTranslations("Admin.common");
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <Button
        variant={variant}
        disabled={disabled}
        onClick={() => setAsking(true)}
        data-testid={testId}
      >
        {children}
      </Button>
    );
  return (
    <div
      role="group"
      aria-label={question}
      className="border-input rounded-control flex flex-wrap items-center gap-2 border p-2"
    >
      <p className="text-small min-w-40 flex-1 px-1">{question}</p>
      <Button
        autoFocus
        disabled={disabled}
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
        data-testid={testId ? `${testId}-confirm` : undefined}
      >
        {confirm}
      </Button>
      <Button variant="ghost" onClick={() => setAsking(false)}>
        {t("keep")}
      </Button>
    </div>
  );
}
