"use client";

import { useTranslations } from "next-intl";
import { createContext, use, useState, type ReactNode } from "react";
import { ConfirmButton, StatusLine } from "../ui/controls";
import { Check } from "../ui/fields";
import { useAdminAction } from "../ui/use-admin-action";
import { cancelFakeOrdersAction } from "./protection.actions";

const Selection = createContext<{
  selected: ReadonlySet<number>;
  toggle: (number: number) => void;
}>({ selected: new Set(), toggle: () => undefined });

/** Around the list of waiting orders: pick the fake ones and cancel them together (ADR 0063). */
export function BulkCancel({ numbers, children }: { numbers: number[]; children: ReactNode }) {
  const t = useTranslations("Admin.orders");
  const [picked, setPicked] = useState<ReadonlySet<number>>(new Set());
  const [block, setBlock] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const { run, pending, message } = useAdminAction(cancelFakeOrdersAction, {
    onSuccess: ({ done, kept }) => {
      setPicked(new Set());
      setResult(t("cancelledMany", { done, kept }));
    },
  });
  // An order that has left the list (another page, or cancelled meanwhile) is not selected any more.
  const selected = new Set(numbers.filter((n) => picked.has(n)));
  const toggle = (number: number) =>
    setPicked((before) => {
      const next = new Set(before);
      if (!next.delete(number)) next.add(number);
      return next;
    });
  return (
    <Selection value={{ selected, toggle }}>
      <div
        className="border-border bg-card rounded-panel flex flex-col gap-2 border p-4"
        data-testid="bulk-cancel"
      >
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Check
            label={t("selectAll")}
            checked={numbers.length > 0 && selected.size === numbers.length}
            onChange={(e) => setPicked(new Set(e.target.checked ? numbers : []))}
          />
          <Check
            label={t("blockToo")}
            checked={block}
            onChange={(e) => setBlock(e.target.checked)}
          />
          <p role="status" className="text-small text-muted-foreground">
            {t("selected", { count: selected.size })}
          </p>
          <ConfirmButton
            question={t("cancelSelectedConfirm", { count: selected.size })}
            confirm={t("cancelSelected")}
            disabled={pending || selected.size === 0}
            onConfirm={() => {
              setResult(null);
              run({ numbers: [...selected], block });
            }}
            testId="bulk-cancel-run"
          >
            {t("cancelSelected")}
          </ConfirmButton>
        </div>
        <p className="text-small text-muted-foreground">{t("cancelSelectedHint")}</p>
        <StatusLine message={message ?? (result ? { tone: "good", text: result } : null)} />
      </div>
      {children}
    </Selection>
  );
}

export function SelectOrder({ number }: { number: number }) {
  const t = useTranslations("Admin.orders");
  const { selected, toggle } = use(Selection);
  return (
    <label className="flex size-11 cursor-pointer items-center justify-center">
      <span className="sr-only">{t("select", { number })}</span>
      <input
        type="checkbox"
        className="accent-primary size-5"
        checked={selected.has(number)}
        onChange={() => toggle(number)}
      />
    </label>
  );
}
