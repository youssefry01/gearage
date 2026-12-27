"use client";

import { useTranslations } from "next-intl";
import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/domain/money";
import {
  planReturn,
  remainingBundles,
  remainingUnits,
  RETURN_NOTE_MAX,
  type ReturnableLine,
  type ReturnReason,
  type Selection,
} from "@/domain/returns";
import { FormAlert } from "@/features/auth/form-fields";
import { useAccountActionError } from "@/features/account/use-account-action-error";
import { useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import { requestReturnAction } from "./orders.actions";

export type ReturnFormLine = ReturnableLine & {
  title: string;
  partTitles: Record<string, string>;
};

const ERRORS = [
  "nothing_selected",
  "quantity_unavailable",
  "whole_bundle_required",
  "window_closed",
  "not_delivered",
] as const;
const control =
  "border-input bg-background rounded-control focus-visible:outline-ring min-h-11 border px-3 focus-visible:outline-2 focus-visible:outline-offset-2 hover:border-foreground";

/**
 * Reason, then units (M8b-2). A change of mind takes whole bundles, so a bundle shows one number; for a fault each part
 * can be chosen alone. The estimate uses the same pure rule as the server, which decides the real amounts.
 */
export function ReturnForm({
  orderId,
  locale,
  reasons,
  lines,
  shippingFee,
}: {
  orderId: string;
  locale: Locale;
  reasons: ReturnReason[];
  lines: ReturnFormLine[];
  shippingFee: number;
}) {
  const t = useTranslations("Account.returns");
  const router = useRouter();
  const actionError = useAccountActionError();
  const id = useId();
  const [reason, setReason] = useState<ReturnReason>(reasons[0] ?? "DEFECTIVE");
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const itemsRef = useRef<HTMLFieldSetElement>(null);
  // One key per form, so a double click or a retry is one request.
  const [key] = useState(() => crypto.randomUUID());

  const whole = reason === "CHANGE_OF_MIND";
  const selection: Selection[] = lines.flatMap((line) =>
    line.parts.map((part) => ({
      componentId: part.componentId,
      quantity:
        line.isBundle && whole
          ? (counts[line.itemId] ?? 0) * (part.quantity / line.quantity)
          : (counts[part.componentId] ?? 0),
    })),
  );
  const plan = planReturn({ reason, lines, selection, shippingFee });
  const money = (n: number) => formatPrice(n, locale);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!plan.ok) {
      setError(t(`errors.${plan.issue}`));
      itemsRef.current?.focus();
      return;
    }
    setError(undefined);
    setBusy(true);
    const res = await requestReturnAction({
      orderId,
      reason,
      note: note.trim() || null,
      selection: selection.filter((s) => s.quantity > 0),
      idempotencyKey: key,
      locale,
    });
    if (res.data) {
      router.push(`/account/orders/${orderId}?return=requested`);
      return;
    }
    setBusy(false);
    const problem = res.serverError;
    if (problem?.code === "UNAUTHENTICATED") return actionError(problem);
    const issue = ERRORS.find((e) => e === problem?.issue);
    setError(
      t(
        issue
          ? `errors.${issue}`
          : problem?.code === "RATE_LIMITED"
            ? "errors.rateLimited"
            : "errors.generic",
      ),
    );
  }

  const quantity = (name: string, label: string, max: number) => (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {max > 0 ? (
        <>
          <label htmlFor={`${id}-${name}`} className="min-w-0 flex-1 basis-48 break-words">
            {label}
          </label>
          <select
            id={`${id}-${name}`}
            name={name}
            className={`${control} text-foreground min-w-20 tabular-nums`}
            value={Math.min(counts[name] ?? 0, max)}
            onChange={(e) => setCounts((c) => ({ ...c, [name]: Number(e.target.value) }))}
            data-testid="return-quantity"
          >
            {Array.from({ length: max + 1 }, (_, n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </>
      ) : (
        <p className="text-small text-muted-foreground break-words">
          {label}: {t("noneLeft")}
        </p>
      )}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6" data-testid="return-form">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-semibold">{t("reasonLegend")}</legend>
        {reasons.map((r) => (
          <label
            key={r}
            className="border-border rounded-control has-checked:border-primary hover:border-foreground flex min-h-11 items-start gap-3 border p-3"
          >
            <input
              type="radio"
              name="reason"
              className="accent-primary mt-1 size-4"
              checked={reason === r}
              onChange={() => {
                setReason(r);
                setError(undefined);
              }}
            />
            <span className="flex flex-col">
              <span className="font-medium">{t(`reasons.${r}`)}</span>
              <span className="text-small text-muted-foreground">{t(`reasonHints.${r}`)}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <fieldset ref={itemsRef} tabIndex={-1} className="flex flex-col gap-4">
        <legend className="mb-2 font-semibold">{t("itemsLegend")}</legend>
        {lines.map((line) => (
          <div key={line.itemId} className="border-border flex flex-col gap-3 border-b pb-4">
            {line.isBundle && whole ? (
              quantity(
                line.itemId,
                t("bundleQuantityFor", { title: line.title }),
                remainingBundles(line),
              )
            ) : (
              <>
                {line.isBundle ? <p className="font-medium break-words">{line.title}</p> : null}
                {line.parts.map((part) => (
                  <div key={part.componentId} className={line.isBundle ? "ps-4" : ""}>
                    {quantity(
                      part.componentId,
                      t("quantityFor", { title: line.partTitles[part.componentId] ?? "" }),
                      remainingUnits(part),
                    )}
                  </div>
                ))}
              </>
            )}
          </div>
        ))}
      </fieldset>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-note`} className="font-semibold">
          {t("noteLabel")}
        </label>
        <textarea
          id={`${id}-note`}
          name="note"
          autoComplete="off"
          rows={3}
          maxLength={RETURN_NOTE_MAX}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          aria-describedby={`${id}-note-hint`}
          className={`${control} py-2`}
        />
        <p id={`${id}-note-hint`} className="text-small text-muted-foreground">
          {t("noteHint", { max: RETURN_NOTE_MAX })}
        </p>
      </div>

      <section
        aria-labelledby={`${id}-estimate`}
        className="border-border rounded-control flex flex-col gap-2 border p-4"
      >
        <h2 id={`${id}-estimate`} className="font-bold">
          {t("estimateTitle")}
        </h2>
        <dl className="flex flex-col gap-1 tabular-nums" aria-live="polite">
          {[
            ["items", plan.ok ? plan.itemsRefund : 0],
            ["delivery", plan.ok ? plan.shippingRefund : 0],
            ["total", plan.ok ? plan.itemsRefund + plan.shippingRefund : 0],
          ].map(([name, value]) => (
            <div key={name} className="flex justify-between gap-3">
              <dt>{t(name as "items" | "delivery" | "total")}</dt>
              <dd className="font-semibold">
                <bdi data-testid={`return-estimate-${name}`}>{money(Number(value))}</bdi>
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-small text-muted-foreground">{t("estimateNote")}</p>
      </section>

      <FormAlert>{error}</FormAlert>
      <Button type="submit" disabled={busy} className="self-start" data-testid="return-submit">
        {busy ? t("working") : t("submit")}
      </Button>
    </form>
  );
}
