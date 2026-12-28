"use client";

import {
  useId,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  type InputHTMLAttributes,
} from "react";

const control =
  "border-input bg-background text-foreground placeholder:text-muted-foreground rounded-control min-h-11 w-full border px-3 py-2 aria-invalid:border-danger";

type Common = { label: string; error?: string; hint?: ReactNode; className?: string };

function Wrap({
  id,
  label,
  error,
  hint,
  className,
  children,
}: Common & { id: string; children: ReactNode }) {
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className ?? ""}`}>
      <label htmlFor={id} className="text-small font-semibold">
        {label}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="text-small text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-small text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
const describe = (id: string, p: Common) =>
  [p.hint ? `${id}-hint` : null, p.error ? `${id}-error` : null].filter(Boolean).join(" ") ||
  undefined;

export function Input({
  label,
  error,
  hint,
  className,
  ...props
}: Common & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Wrap {...{ id, label, error, hint, className }}>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describe(id, { label, error, hint })}
        className={control}
        {...props}
      />
    </Wrap>
  );
}

export function Textarea({
  label,
  error,
  hint,
  className,
  ...props
}: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <Wrap {...{ id, label, error, hint, className }}>
      <textarea
        id={id}
        rows={4}
        aria-invalid={error ? true : undefined}
        aria-describedby={describe(id, { label, error, hint })}
        className={control}
        {...props}
      />
    </Wrap>
  );
}

export function Select({
  label,
  error,
  hint,
  className,
  children,
  ...props
}: Common & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <Wrap {...{ id, label, error, hint, className }}>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describe(id, { label, error, hint })}
        className={control}
        {...props}
      >
        {children}
      </select>
    </Wrap>
  );
}

export function Check({
  label,
  hint,
  ...props
}: { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className="flex flex-col">
      <label htmlFor={id} className="flex min-h-11 cursor-pointer items-center gap-3 font-medium">
        <input
          id={id}
          type="checkbox"
          aria-describedby={hint ? `${id}-hint` : undefined}
          className="accent-primary size-5 shrink-0"
          {...props}
        />
        {label}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="text-small text-muted-foreground ps-8">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
