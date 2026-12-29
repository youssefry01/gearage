"use client";

import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { StatusLine } from "../ui/controls";
import { DataTable } from "../ui/kit";
import { useAdminAction } from "../ui/use-admin-action";
import { bulkEditAction } from "./catalog.actions";

/** The list with a tick box per row; what is ticked can be changed together. */
export function ProductTable({
  rows,
  head,
  label,
}: {
  rows: { id: string; title: string; cells: ReactNode }[];
  head: { key: string; label: string; end?: boolean }[];
  label: string;
}) {
  const t = useTranslations("Admin.products");
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [percent, setPercent] = useState("");
  const { run, pending, message } = useAdminAction(bulkEditAction, {
    success: t("bulkDone"),
    onSuccess: () => setPicked(new Set()),
  });
  const ids = [...picked];
  const all = rows.length > 0 && rows.every((r) => picked.has(r.id));
  const box = "accent-primary size-5";
  return (
    <div className="flex flex-col gap-3">
      <DataTable
        label={label}
        head={[
          {
            key: "pick",
            label: (
              <label className="flex size-11 items-center justify-center">
                <span className="sr-only">{t("pickAll")}</span>
                <input
                  type="checkbox"
                  className={box}
                  checked={all}
                  onChange={() => setPicked(all ? new Set() : new Set(rows.map((r) => r.id)))}
                />
              </label>
            ),
          },
          ...head,
        ]}
      >
        {rows.map((r) => (
          <tr
            key={r.id}
            data-testid="product-row"
            className={picked.has(r.id) ? "bg-accent/60" : "hover:bg-accent/40"}
          >
            <td className="px-4">
              <label className="flex size-11 items-center justify-center">
                <span className="sr-only">{t("pick", { title: r.title })}</span>
                <input
                  type="checkbox"
                  className={box}
                  checked={picked.has(r.id)}
                  onChange={() =>
                    setPicked((s) => {
                      const n = new Set(s);
                      if (!n.delete(r.id)) n.add(r.id);
                      return n;
                    })
                  }
                />
              </label>
            </td>
            {r.cells}
          </tr>
        ))}
      </DataTable>
      {ids.length > 0 ? (
        <div
          role="group"
          aria-label={t("bulk")}
          className="border-primary bg-popover rounded-panel sticky bottom-3 z-20 flex flex-wrap items-center gap-2 border p-3 shadow-lg"
        >
          <p className="px-1 font-semibold">{t("picked", { count: ids.length })}</p>
          {(["ACTIVE", "DRAFT", "ARCHIVED"] as const).map((s) => (
            <Button
              key={s}
              variant="secondary"
              disabled={pending}
              onClick={() => run({ ids, change: { kind: "status", status: s } })}
            >
              {t(`make.${s}`)}
            </Button>
          ))}
          {([true, false] as const).map((paused) => (
            <Button
              key={String(paused)}
              variant="secondary"
              disabled={pending}
              onClick={() => run({ ids, change: { kind: "orders", paused } })}
            >
              {t(paused ? "pauseOrders" : "resumeOrders")}
            </Button>
          ))}
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              run({ ids, change: { kind: "price", percent: Number(percent) } });
            }}
          >
            <label className="text-small flex items-center gap-2 font-medium">
              {t("priceBy")}
              <input
                value={percent}
                onChange={(e) => setPercent(e.target.value)}
                type="number"
                step="1"
                min={-90}
                max={200}
                required
                dir="ltr"
                className="border-input bg-background rounded-control min-h-11 w-20 border px-2"
              />
              %
            </label>
            <Button type="submit" variant="secondary" disabled={pending}>
              {t("applyPrice")}
            </Button>
          </form>
        </div>
      ) : null}
      <StatusLine message={message} />
    </div>
  );
}
