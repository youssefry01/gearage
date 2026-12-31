"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { parsePounds, poundsText } from "@/domain/admin-input";
import type { ProtectionSettings } from "@/domain/protection";
import { reader } from "../store/record-list";
import { saveSettingAction } from "../store/store.actions";
import { StatusLine } from "../ui/controls";
import { Check, Input } from "../ui/fields";
import { useAdminAction } from "../ui/use-admin-action";

/** Limits against mass sign-ups and orders, and the switch for an attack (ADR 0063). */
export function ProtectionForm({ value }: { value: ProtectionSettings }) {
  const t = useTranslations("Admin.settings");
  const c = useTranslations("Admin.common");
  const { run, pending, message, fields } = useAdminAction(saveSettingAction, {
    success: c("saved"),
  });
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      data-testid="settings-protection"
      onSubmit={(e) => {
        const f = reader(e);
        const max = f.text("newCustomerMax").trim();
        run({
          name: "protection",
          value: {
            underAttack: f.on("underAttack"),
            openOrders: f.text("openOrders"),
            // An amount that cannot be read is refused by the server, next to its field.
            newCustomerMax: max === "" ? null : (parsePounds(max) ?? -1),
            newPerHour: f.text("newPerHour"),
          },
        });
      }}
    >
      <p className="text-small text-muted-foreground">{t("protectionHint")}</p>
      <Check
        label={t("underAttack")}
        hint={t("underAttackHint")}
        name="underAttack"
        defaultChecked={value.underAttack}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Input
          label={t("openOrders")}
          hint={t("openOrdersHint")}
          name="openOrders"
          type="number"
          min={1}
          defaultValue={value.openOrders}
          error={fields.openOrders}
        />
        <Input
          label={t("newCustomerMax")}
          hint={t("newCustomerMaxHint")}
          name="newCustomerMax"
          inputMode="decimal"
          dir="ltr"
          defaultValue={value.newCustomerMax === null ? "" : poundsText(value.newCustomerMax)}
          error={fields.newCustomerMax}
        />
        <Input
          label={t("newPerHour")}
          hint={t("newPerHourHint")}
          name="newPerHour"
          type="number"
          min={1}
          defaultValue={value.newPerHour}
          error={fields.newPerHour}
        />
      </div>
      <Button type="submit" disabled={pending} className="self-start">
        {c("save")}
      </Button>
      <StatusLine message={message} />
    </form>
  );
}
