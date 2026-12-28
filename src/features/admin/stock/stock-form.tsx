"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { StatusLine } from "../ui/controls";
import { Input, Select } from "../ui/fields";
import { useAdminAction } from "../ui/use-admin-action";
import { adjustStockAction } from "./stock.actions";

export function StockForm({ productId }: { productId: string }) {
  const t = useTranslations("Admin.stock");
  const [key, setKey] = useState(0);
  const { run, pending, message, fields } = useAdminAction(adjustStockAction, {
    success: t("applied"),
    onSuccess: () => setKey((k) => k + 1),
  });
  return (
    <div className="flex flex-col gap-3">
      <form
        key={key}
        className="flex flex-col gap-3"
        data-testid="stock-form"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          run({
            productId,
            delta: Number(f.get("delta") || NaN),
            reason: f.get("reason") as "COUNT",
            note: String(f.get("note") ?? ""),
          });
        }}
      >
        <Input
          label={t("delta")}
          hint={t("deltaHint")}
          name="delta"
          type="number"
          step={1}
          dir="ltr"
          required
          error={fields.delta}
        />
        <Select label={t("reason")} name="reason" defaultValue="RECEIVED">
          {(["RECEIVED", "COUNT", "DAMAGED", "CORRECTION", "OTHER"] as const).map((r) => (
            <option key={r} value={r}>
              {t(`reasons.${r}`)}
            </option>
          ))}
        </Select>
        <Input label={t("note")} name="note" maxLength={300} error={fields.note} />
        <Button type="submit" disabled={pending} className="self-start">
          {t("apply")}
        </Button>
      </form>
      <StatusLine message={message} />
    </div>
  );
}
