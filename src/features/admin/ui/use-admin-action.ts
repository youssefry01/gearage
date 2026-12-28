"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import type { ActionError } from "@/server/actions/client";

type Result<T> = {
  data?: T;
  serverError?: ActionError;
  validationErrors?: unknown;
};

/** `{ a: { b: { _errors: ["x"] } } }` becomes `{ "a.b": "x" }`. */
export function flattenErrors(tree: unknown, path = ""): Record<string, string> {
  if (!tree || typeof tree !== "object") return {};
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(tree)) {
    if (key === "_errors") {
      const first = Array.isArray(value) ? value[0] : undefined;
      if (typeof first === "string") out[path || "_form"] = first;
    } else Object.assign(out, flattenErrors(value, path ? `${path}.${key}` : key));
  }
  return out;
}

/**
 * Runs an admin Server Action and keeps what the form shows: pending, one message, and errors per field. On success the
 * page's data is read again. Error codes come from the server and are translated here (`Admin.errors.*`).
 */
export function useAdminAction<I, T>(
  action: (input: I) => Promise<Result<T>>,
  options: { success?: string; onSuccess?: (data: T) => void; refresh?: boolean } = {},
) {
  const t = useTranslations("Admin.errors");
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const text = (code: string | undefined) =>
    code && t.has(code as never) ? t(code as never) : t("generic");

  const run = (input: I) =>
    start(async () => {
      setMessage(null);
      setFields({});
      let res: Result<T>;
      try {
        res = await action(input);
      } catch {
        setMessage({ tone: "bad", text: t("network") });
        return;
      }
      if (res.data !== undefined && !res.serverError && !res.validationErrors) {
        if (options.success) setMessage({ tone: "good", text: options.success });
        options.onSuccess?.(res.data);
        if (options.refresh !== false) router.refresh();
        return;
      }
      if (res.validationErrors) {
        const flat = flattenErrors(res.validationErrors);
        setFields(
          Object.fromEntries(
            Object.entries(flat).map(([k, v]) => [
              k,
              t.has(v as never) ? t(v as never) : t("invalid"),
            ]),
          ),
        );
        setMessage({ tone: "bad", text: t("check_fields") });
        return;
      }
      const e = res.serverError;
      const shown = text(
        e?.issue ??
          (e?.code === "RATE_LIMITED"
            ? "rate_limited"
            : e?.code === "UNAUTHENTICATED"
              ? "signed_out"
              : undefined),
      );
      if (e?.field) setFields({ [e.field]: shown });
      setMessage({ tone: "bad", text: shown });
    });
  return { run, pending, message, fields, clear: () => setMessage(null) };
}
