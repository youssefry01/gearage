"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { GiftSettings } from "@/domain/gift-settings";
import { TRANSFER_HOURS, type PaymentSettings } from "@/domain/payment-settings";
import { parsePounds, poundsText } from "@/domain/admin-input";
import { StatusLine } from "../ui/controls";
import { Check, Input, Textarea } from "../ui/fields";
import { useAdminAction } from "../ui/use-admin-action";
import { reader } from "./record-list";
import { saveSettingAction } from "./store.actions";

const grid = "grid gap-4 sm:grid-cols-2";
type Reader = ReturnType<typeof reader>;
const perLanguage = (f: Reader, name: string) =>
  Object.fromEntries(
    (["en", "ar"] as const).flatMap((l) => {
      const text = f.text(`${name}.${l}`).trim();
      return text ? [[l, text]] : [];
    }),
  );

/** Each way to pay is one switch. Off means gone from the checkout at once; orders already placed go on. */
export function PaymentsForm({ value, cardReady }: { value: PaymentSettings; cardReady: boolean }) {
  const t = useTranslations("Admin.settings");
  const c = useTranslations("Admin.common");
  const [on, setOn] = useState({ cod: value.cod, card: value.card, transfer: value.transfer });
  const { run, pending, message, fields } = useAdminAction(saveSettingAction, {
    success: c("saved"),
  });
  const flip = (key: keyof typeof on) => (e: { target: { checked: boolean } }) =>
    setOn((s) => ({ ...s, [key]: e.target.checked }));
  const nothing = !on.cod && !(on.card && cardReady) && !on.transfer;
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      data-testid="settings-payments"
      onSubmit={(e) => {
        const f = reader(e);
        run({
          name: "payments",
          value: {
            ...on,
            transferNote: perLanguage(f, "note"),
            transferHours: f.text("hours") || 24,
          },
        });
      }}
    >
      <p className="text-small text-muted-foreground">{t("paymentsHint")}</p>
      <Check
        label={t("payCod")}
        hint={t("payCodHint")}
        checked={on.cod}
        onChange={flip("cod")}
        name="cod"
      />
      <Check
        label={t("payCard")}
        hint={t(cardReady ? "payCardHint" : "payCardOff")}
        checked={on.card}
        onChange={flip("card")}
        name="card"
      />
      <Check
        label={t("payTransfer")}
        hint={t("payTransferHint")}
        checked={on.transfer}
        onChange={flip("transfer")}
        name="transfer"
      />
      <div className={on.transfer ? "flex flex-col gap-4" : "hidden"}>
        <div className={grid}>
          <Textarea
            label={t("transferNoteEn")}
            hint={t("transferNoteHint")}
            name="note.en"
            dir="ltr"
            maxLength={800}
            defaultValue={value.transferNote.en ?? ""}
            error={fields.transferNote ? t("transferNoteMissing") : undefined}
          />
          <Textarea
            label={t("transferNoteAr")}
            name="note.ar"
            dir="rtl"
            lang="ar"
            maxLength={800}
            defaultValue={value.transferNote.ar ?? ""}
          />
        </div>
        <Input
          label={t("transferHours")}
          hint={t("transferHoursHint")}
          name="hours"
          type="number"
          min={TRANSFER_HOURS.min}
          max={TRANSFER_HOURS.max}
          defaultValue={value.transferHours}
          error={fields.transferHours}
          className="max-w-xs"
        />
      </div>
      {nothing ? (
        <p role="status" className="text-small text-warning font-medium">
          {t("payNothing")}
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="self-start">
        {c("save")}
      </Button>
      <StatusLine message={message} />
    </form>
  );
}

export function GiftCardsForm({ value }: { value: GiftSettings }) {
  const t = useTranslations("Admin.settings");
  const c = useTranslations("Admin.common");
  const { run, pending, message, fields } = useAdminAction(saveSettingAction, {
    success: c("saved"),
  });
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      data-testid="settings-giftcards"
      onSubmit={(e) => {
        const f = reader(e);
        const above = f.text("holdAbove").trim();
        run({
          name: "giftcards",
          value: {
            dailyLimit: f.text("dailyLimit"),
            // An amount that cannot be read is refused by the server, next to its field.
            holdAbove: above === "" ? null : (parsePounds(above) ?? -1),
            terms: perLanguage(f, "terms"),
          },
        });
      }}
    >
      <div className={grid}>
        <Input
          label={t("dailyLimit")}
          hint={t("dailyLimitHint")}
          name="dailyLimit"
          type="number"
          min={1}
          max={200}
          defaultValue={value.dailyLimit}
          error={fields.dailyLimit}
        />
        <Input
          label={t("holdAbove")}
          hint={t("holdAboveHint")}
          name="holdAbove"
          inputMode="decimal"
          dir="ltr"
          defaultValue={value.holdAbove === null ? "" : poundsText(value.holdAbove)}
          error={fields.holdAbove}
        />
      </div>
      <div className={grid}>
        <Textarea
          label={t("codeTermsEn")}
          hint={t("codeTermsHint")}
          name="terms.en"
          dir="ltr"
          rows={5}
          maxLength={2000}
          defaultValue={value.terms.en ?? ""}
        />
        <Textarea
          label={t("codeTermsAr")}
          name="terms.ar"
          dir="rtl"
          lang="ar"
          rows={5}
          maxLength={2000}
          defaultValue={value.terms.ar ?? ""}
        />
      </div>
      <Button type="submit" disabled={pending} className="self-start">
        {c("save")}
      </Button>
      <StatusLine message={message} />
    </form>
  );
}
