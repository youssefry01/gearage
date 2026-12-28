"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { StatusLine } from "../ui/controls";
import { useAdminAction } from "../ui/use-admin-action";
import { importProductsAction } from "./catalog.actions";

/** Check first, then apply: nothing changes until the person has seen what would. */
export function ImportForm() {
  const t = useTranslations("Admin.import");
  const e = useTranslations("Admin.errors");
  const [file, setFile] = useState<{ name: string; text: string } | null>(null);
  const check = useAdminAction(importProductsAction, { refresh: false, onSuccess: setPlan });
  const [plan, setPlanState] = useState<{
    creates: number;
    updates: number;
    unchanged: number;
    errors: { line: number; sku: string; column: string; issue: string }[];
  } | null>(null);
  const [applied, setApplied] = useState(false);
  function setPlan(p: NonNullable<typeof plan>) {
    setPlanState(p);
  }
  const run = (apply: boolean) => {
    if (file) {
      setApplied(apply);
      check.run({ text: file.text, apply });
    }
  };
  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-small font-semibold">{t("file")}</span>
        <input
          type="file"
          accept=".csv,text/csv"
          data-testid="csv-input"
          className="border-input rounded-control file:bg-secondary file:text-secondary-foreground file:rounded-control min-h-11 border p-1.5 file:me-3 file:border-0 file:px-4 file:py-1.5 file:font-semibold"
          onChange={async (x) => {
            const f = x.target.files?.[0];
            setPlanState(null);
            setFile(f ? { name: f.name, text: await f.text() } : null);
          }}
        />
      </label>
      <Button
        className="self-start"
        variant={plan ? "secondary" : "primary"}
        disabled={!file || check.pending}
        onClick={() => run(false)}
      >
        {t("check")}
      </Button>
      {plan && !check.pending ? (
        <div className="flex flex-col gap-3" data-testid="csv-plan" role="status">
          <p className="font-semibold">
            {t(applied && plan.errors.length === 0 ? "done" : "plan", {
              creates: plan.creates,
              updates: plan.updates,
              unchanged: plan.unchanged,
            })}
          </p>
          {plan.errors.length > 0 ? (
            <>
              <p className="text-danger">{t("errors", { count: plan.errors.length })}</p>
              <ul className="text-small flex max-h-72 flex-col gap-1 overflow-y-auto">
                {plan.errors.slice(0, 100).map((x) => (
                  <li key={`${x.line}-${x.column}`}>
                    <span className="font-semibold">{t("line", { line: x.line })}</span>{" "}
                    <bdi dir="ltr">{x.sku}</bdi> · <bdi dir="ltr">{x.column}</bdi>:{" "}
                    {e.has(x.issue as never) ? e(x.issue as never) : e("invalid")}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {!applied && plan.errors.length === 0 && plan.creates + plan.updates > 0 ? (
            <Button className="self-start" onClick={() => run(true)} data-testid="csv-apply">
              {t("apply")}
            </Button>
          ) : null}
        </div>
      ) : null}
      <StatusLine message={check.message} />
    </div>
  );
}
