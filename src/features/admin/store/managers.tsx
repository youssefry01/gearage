"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DAYS, FAQ_TOPICS } from "@/domain/store-content";
import { slugify } from "@/domain/catalog";
import { StatusLine } from "../ui/controls";
import { Check, Input, Select, Textarea } from "../ui/fields";
import { useAdminAction } from "../ui/use-admin-action";
import { FormFooter, reader, RecordList, type RecordRow } from "./record-list";
import {
  adoptFaqAction,
  deleteContentAction,
  saveBranchAction,
  saveFaqAction,
  savePromoAction,
  saveThresholdAction,
  saveZoneAction,
} from "./store.actions";

const grid = "grid gap-4 sm:grid-cols-2";
type Close = () => void;

// --- Promo codes ---------------------------------------------------------------------------------------------------
export type PromoValues = {
  id: string;
  code: string;
  description: string;
  kind: "PERCENT" | "FIXED";
  percent: string;
  amount: string;
  minOrder: string;
  maxDiscount: string;
  startsAt: string;
  expiresAt: string;
  usageLimit: string;
  perUserLimit: string;
  isActive: boolean;
  categoryIds: string[];
  used: boolean;
};
export function PromoManager({
  rows,
  values,
  categories,
  now,
}: {
  rows: RecordRow[];
  values: PromoValues[];
  categories: { id: string; label: string }[];
  now: string;
}) {
  const t = useTranslations("Admin.promo");
  return (
    <RecordList
      rows={rows}
      addLabel={t("add")}
      empty={t("empty")}
      form={(id, close) => (
        <PromoForm
          key={id ?? "new"}
          v={values.find((x) => x.id === id) ?? null}
          categories={categories}
          now={now}
          close={close}
        />
      )}
    />
  );
}
function PromoForm({
  v,
  categories,
  now,
  close,
}: {
  v: PromoValues | null;
  categories: { id: string; label: string }[];
  now: string;
  close: Close;
}) {
  const t = useTranslations("Admin.promo");
  const [kind, setKind] = useState(v?.kind ?? "PERCENT");
  const { run, pending, message, fields } = useAdminAction(savePromoAction, { onSuccess: close });
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      data-testid="promo-form"
      onSubmit={(e) => {
        const f = reader(e);
        run({
          id: v?.id ?? null,
          code: f.text("code"),
          description: f.text("description"),
          kind,
          percent: kind === "PERCENT" ? f.text("percent") : null,
          amount: f.text("amount"),
          minOrder: f.text("minOrder"),
          maxDiscount: f.text("maxDiscount"),
          startsAt: f.text("startsAt"),
          expiresAt: f.text("expiresAt"),
          usageLimit: f.text("usageLimit"),
          perUserLimit: f.text("perUserLimit"),
          isActive: f.on("isActive"),
          categoryIds: f.all("categoryIds"),
        });
      }}
    >
      {v?.used ? <p className="text-small text-muted-foreground">{t("usedNote")}</p> : null}
      <div className={grid}>
        <Input
          label={t("code")}
          name="code"
          dir="ltr"
          maxLength={32}
          defaultValue={v?.code}
          readOnly={v?.used}
          error={fields.code}
        />
        <Input
          label={t("description")}
          hint={t("descriptionHint")}
          name="description"
          maxLength={200}
          defaultValue={v?.description}
          error={fields.description}
        />
        <Select
          label={t("kind")}
          value={kind}
          disabled={v?.used}
          onChange={(e) => setKind(e.target.value as "PERCENT")}
        >
          <option value="PERCENT">{t("percentKind")}</option>
          <option value="FIXED">{t("fixedKind")}</option>
        </Select>
        {kind === "PERCENT" ? (
          <Input
            label={t("percent")}
            name="percent"
            type="number"
            min={0}
            max={100}
            step="0.01"
            dir="ltr"
            defaultValue={v?.percent}
            readOnly={v?.used}
            error={fields.percent}
          />
        ) : (
          <Input
            label={t("amount")}
            name="amount"
            inputMode="decimal"
            dir="ltr"
            defaultValue={v?.amount}
            readOnly={v?.used}
            error={fields.amount}
          />
        )}
        <Input
          label={t("minOrder")}
          name="minOrder"
          inputMode="decimal"
          dir="ltr"
          defaultValue={v?.minOrder}
          error={fields.minOrder}
        />
        {kind === "PERCENT" ? (
          <Input
            label={t("maxDiscount")}
            name="maxDiscount"
            inputMode="decimal"
            dir="ltr"
            defaultValue={v?.maxDiscount}
            error={fields.maxDiscount}
          />
        ) : null}
        <Input
          label={t("startsAt")}
          name="startsAt"
          type="datetime-local"
          dir="ltr"
          defaultValue={v?.startsAt ?? now}
          error={fields.startsAt}
        />
        <Input
          label={t("expiresAt")}
          hint={t("emptyNever")}
          name="expiresAt"
          type="datetime-local"
          dir="ltr"
          defaultValue={v?.expiresAt}
          error={fields.expiresAt}
        />
        <Input
          label={t("usageLimit")}
          hint={t("emptyNoLimit")}
          name="usageLimit"
          type="number"
          min={1}
          dir="ltr"
          defaultValue={v?.usageLimit}
          error={fields.usageLimit}
        />
        <Input
          label={t("perUserLimit")}
          hint={t("emptyNoLimit")}
          name="perUserLimit"
          type="number"
          min={1}
          dir="ltr"
          defaultValue={v?.perUserLimit ?? "1"}
          error={fields.perUserLimit}
        />
      </div>
      <details open={(v?.categoryIds.length ?? 0) > 0}>
        <summary className="text-link hover:text-link-hover min-h-11 content-center font-semibold">
          {t("categories")}
        </summary>
        <p className="text-small text-muted-foreground">{t("categoriesHint")}</p>
        <div className="grid max-h-64 overflow-y-auto sm:grid-cols-2">
          {categories.map((c) => (
            <Check
              key={c.id}
              label={c.label}
              name="categoryIds"
              value={c.id}
              defaultChecked={v?.categoryIds.includes(c.id)}
            />
          ))}
        </div>
      </details>
      <Check label={t("active")} name="isActive" defaultChecked={v?.isActive ?? true} />
      <FormFooter pending={pending} onCancel={close} message={message} />
    </form>
  );
}

// --- Shipping ----------------------------------------------------------------------------------------------------------
export type ZoneValues = {
  id: string;
  nameEn: string;
  nameAr: string;
  fee: string;
  etaMinDays: string;
  etaMaxDays: string;
  isActive: boolean;
  governorates: string[];
};
export function ZoneManager({
  rows,
  values,
  governorates,
}: {
  rows: RecordRow[];
  values: ZoneValues[];
  governorates: { code: string; name: string }[];
}) {
  const t = useTranslations("Admin.zones");
  return (
    <RecordList
      rows={rows}
      addLabel={t("add")}
      empty={t("empty")}
      form={(id, close) => (
        <ZoneForm
          key={id ?? "new"}
          v={values.find((x) => x.id === id) ?? null}
          governorates={governorates}
          close={close}
        />
      )}
    />
  );
}
function ZoneForm({
  v,
  governorates,
  close,
}: {
  v: ZoneValues | null;
  governorates: { code: string; name: string }[];
  close: Close;
}) {
  const t = useTranslations("Admin.zones");
  const { run, pending, message, fields } = useAdminAction(saveZoneAction, { onSuccess: close });
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      data-testid="zone-form"
      onSubmit={(e) => {
        const f = reader(e);
        run({
          id: v?.id ?? null,
          nameEn: f.text("nameEn"),
          nameAr: f.text("nameAr"),
          fee: f.text("fee"),
          etaMinDays: f.text("etaMinDays"),
          etaMaxDays: f.text("etaMaxDays"),
          isActive: f.on("isActive"),
          governorates: f.all("governorates"),
        });
      }}
    >
      <div className={grid}>
        <Input
          label={t("nameEn")}
          name="nameEn"
          dir="ltr"
          maxLength={80}
          defaultValue={v?.nameEn}
          error={fields.nameEn}
        />
        <Input
          label={t("nameAr")}
          name="nameAr"
          dir="rtl"
          lang="ar"
          maxLength={80}
          defaultValue={v?.nameAr}
          error={fields.nameAr}
        />
        <Input
          label={t("fee")}
          name="fee"
          inputMode="decimal"
          dir="ltr"
          defaultValue={v?.fee}
          error={fields.fee}
        />
        <div className="grid grid-cols-2 gap-3">
          <Input
            label={t("min")}
            name="etaMinDays"
            type="number"
            min={0}
            dir="ltr"
            defaultValue={v?.etaMinDays}
            error={fields.etaMinDays}
          />
          <Input
            label={t("max")}
            name="etaMaxDays"
            type="number"
            min={0}
            dir="ltr"
            defaultValue={v?.etaMaxDays}
            error={fields.etaMaxDays}
          />
        </div>
      </div>
      <fieldset>
        <legend className="text-small font-semibold">{t("governorates")}</legend>
        <p className="text-small text-muted-foreground">{t("governoratesHint")}</p>
        <div className="grid grid-cols-2 sm:grid-cols-3">
          {governorates.map((g) => (
            <Check
              key={g.code}
              label={g.name}
              name="governorates"
              value={g.code}
              defaultChecked={v?.governorates.includes(g.code)}
            />
          ))}
        </div>
      </fieldset>
      <Check label={t("active")} name="isActive" defaultChecked={v?.isActive ?? true} />
      <FormFooter pending={pending} onCancel={close} message={message} />
    </form>
  );
}
export function ThresholdForm({ value }: { value: string }) {
  const t = useTranslations("Admin.zones");
  const c = useTranslations("Admin.common");
  const { run, pending, message, fields } = useAdminAction(saveThresholdAction, {
    success: c("saved"),
  });
  return (
    <form
      noValidate
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        const raw = reader(e).text("threshold").replace(/[,\s]/g, "");
        run({ freeShippingThreshold: raw === "" ? null : Math.round(Number(raw) * 100) });
      }}
    >
      <Input
        label={t("threshold")}
        hint={t("thresholdHint")}
        name="threshold"
        inputMode="decimal"
        dir="ltr"
        defaultValue={value}
        error={fields.freeShippingThreshold}
        className="max-w-sm"
      />
      <Button type="submit" variant="secondary" disabled={pending} className="self-start">
        {c("save")}
      </Button>
      <StatusLine message={message} />
    </form>
  );
}

// --- Questions -----------------------------------------------------------------------------------------------------------
export type FaqValues = {
  id: string;
  topic: (typeof FAQ_TOPICS)[number];
  questionEn: string;
  questionAr: string;
  answerEn: string;
  answerAr: string;
  sortOrder: string;
  isActive: boolean;
  showOnProducts: boolean;
};
export function FaqManager({ rows, values }: { rows: RecordRow[]; values: FaqValues[] }) {
  const t = useTranslations("Admin.faq");
  const adopt = useAdminAction(adoptFaqAction);
  return (
    <>
      {rows.length === 0 ? (
        <div className="border-border bg-card rounded-panel flex flex-col items-start gap-3 border p-5">
          <p>{t("builtIn")}</p>
          <Button disabled={adopt.pending} onClick={() => adopt.run({})} data-testid="faq-adopt">
            {t("adopt")}
          </Button>
          <StatusLine message={adopt.message} />
        </div>
      ) : (
        <RecordList
          rows={rows}
          addLabel={t("add")}
          empty=""
          form={(id, close) => (
            <FaqForm key={id ?? "new"} v={values.find((x) => x.id === id) ?? null} close={close} />
          )}
        />
      )}
    </>
  );
}
function FaqForm({ v, close }: { v: FaqValues | null; close: Close }) {
  const t = useTranslations("Admin.faq");
  const b = useTranslations("Admin.branch");
  const { run, pending, message, fields } = useAdminAction(saveFaqAction, { onSuccess: close });
  const remove = useAdminAction(deleteContentAction, { onSuccess: close });
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        const f = reader(e);
        run({
          id: v?.id ?? null,
          topic: f.text("topic") as "ORDERS",
          questionEn: f.text("questionEn"),
          questionAr: f.text("questionAr"),
          answerEn: f.text("answerEn"),
          answerAr: f.text("answerAr"),
          sortOrder: f.text("sortOrder") || "0",
          isActive: f.on("isActive"),
          showOnProducts: f.on("showOnProducts"),
        });
      }}
    >
      <div className={grid}>
        <Select label={t("topic")} name="topic" defaultValue={v?.topic}>
          {FAQ_TOPICS.map((x) => (
            <option key={x} value={x}>
              {t(`topics.${x}`)}
            </option>
          ))}
        </Select>
        <Input
          label={b("order")}
          name="sortOrder"
          type="number"
          min={0}
          dir="ltr"
          defaultValue={v?.sortOrder ?? "0"}
          error={fields.sortOrder}
        />
        <Input
          label={t("questionEn")}
          name="questionEn"
          dir="ltr"
          maxLength={200}
          defaultValue={v?.questionEn}
          error={fields.questionEn}
        />
        <Input
          label={t("questionAr")}
          name="questionAr"
          dir="rtl"
          lang="ar"
          maxLength={200}
          defaultValue={v?.questionAr}
          error={fields.questionAr}
        />
        <Textarea
          label={t("answerEn")}
          name="answerEn"
          dir="ltr"
          rows={5}
          maxLength={3000}
          defaultValue={v?.answerEn}
          error={fields.answerEn}
          hint={t("format")}
        />
        <Textarea
          label={t("answerAr")}
          name="answerAr"
          dir="rtl"
          lang="ar"
          rows={5}
          maxLength={3000}
          defaultValue={v?.answerAr}
          error={fields.answerAr}
        />
      </div>
      <Check label={t("active")} name="isActive" defaultChecked={v?.isActive ?? true} />
      <Check
        label={t("onProducts")}
        name="showOnProducts"
        defaultChecked={v?.showOnProducts ?? false}
      />
      <p className="text-small text-muted-foreground">{t("onProductsHint")}</p>
      <FormFooter
        pending={pending}
        onCancel={close}
        message={message ?? remove.message}
        remove={
          v
            ? {
                question: t("deleteQuestion"),
                pending: remove.pending,
                run: () => remove.run({ kind: "faq", id: v.id }),
              }
            : undefined
        }
      />
    </form>
  );
}

// --- Branches --------------------------------------------------------------------------------------------------------------
export type BranchValues = {
  id: string;
  slug: string;
  nameEn: string;
  nameAr: string;
  addressEn: string;
  addressAr: string;
  governorate: string;
  phone: string;
  latitude: string;
  longitude: string;
  sortOrder: string;
  isActive: boolean;
  hours: ({ open: string; close: string } | null)[];
};
export function BranchManager({
  rows,
  values,
  governorates,
}: {
  rows: RecordRow[];
  values: BranchValues[];
  governorates: { code: string; name: string }[];
}) {
  const t = useTranslations("Admin.branch");
  return (
    <RecordList
      rows={rows}
      addLabel={t("add")}
      empty={t("empty")}
      form={(id, close) => (
        <BranchForm
          key={id ?? "new"}
          v={values.find((x) => x.id === id) ?? null}
          governorates={governorates}
          close={close}
        />
      )}
    />
  );
}
function BranchForm({
  v,
  governorates,
  close,
}: {
  v: BranchValues | null;
  governorates: { code: string; name: string }[];
  close: Close;
}) {
  const t = useTranslations("Admin.branch");
  const p = useTranslations("Admin.product");
  const { run, pending, message, fields } = useAdminAction(saveBranchAction, { onSuccess: close });
  const remove = useAdminAction(deleteContentAction, { onSuccess: close });
  const [hours, setHours] = useState(
    v?.hours ?? DAYS.map((d) => (d === "fri" ? null : { open: "10:00", close: "22:00" })),
  );
  const set = (i: number, next: { open: string; close: string } | null) =>
    setHours((h) => h.map((x, n) => (n === i ? next : x)));
  const f0 = (n: keyof BranchValues) => ({
    name: n,
    defaultValue: String(v?.[n] ?? ""),
    error: fields[n],
  });
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        const f = reader(e);
        let slug = v?.slug ?? "";
        if (!slug) {
          try {
            slug = slugify(f.text("nameEn"));
          } catch {
            slug = "";
          }
        }
        run({
          id: v?.id ?? null,
          slug,
          nameEn: f.text("nameEn"),
          nameAr: f.text("nameAr"),
          addressEn: f.text("addressEn"),
          addressAr: f.text("addressAr"),
          governorate: f.text("governorate"),
          phone: f.text("phone"),
          latitude: f.text("latitude"),
          longitude: f.text("longitude"),
          sortOrder: f.text("sortOrder") || "0",
          isActive: f.on("isActive"),
          hours,
        });
      }}
    >
      <div className={grid}>
        <Input label={t("nameEn")} dir="ltr" maxLength={80} {...f0("nameEn")} />
        <Input label={t("nameAr")} dir="rtl" lang="ar" maxLength={80} {...f0("nameAr")} />
        <Textarea label={t("addressEn")} dir="ltr" rows={2} maxLength={300} {...f0("addressEn")} />
        <Textarea
          label={t("addressAr")}
          dir="rtl"
          lang="ar"
          rows={2}
          maxLength={300}
          {...f0("addressAr")}
        />
        <Select label={t("governorate")} {...f0("governorate")}>
          <option value="">{p("choose")}</option>
          {governorates.map((g) => (
            <option key={g.code} value={g.code}>
              {g.name}
            </option>
          ))}
        </Select>
        <Input label={t("phone")} type="tel" dir="ltr" maxLength={30} {...f0("phone")} />
        <Input
          label={t("latitude")}
          hint={t("placeHint")}
          inputMode="decimal"
          dir="ltr"
          {...f0("latitude")}
        />
        <Input label={t("longitude")} inputMode="decimal" dir="ltr" {...f0("longitude")} />
      </div>
      <fieldset className="flex flex-col gap-1">
        <legend className="text-small font-semibold">{t("hours")}</legend>
        {DAYS.map((d, i) => {
          const h = hours[i];
          const time = "border-input bg-background rounded-control min-h-11 border px-2";
          return (
            <div key={d} className="flex flex-wrap items-center gap-3">
              <span className="w-36">
                <Check
                  label={t(`days.${d}`)}
                  checked={!!h}
                  onChange={(e) =>
                    set(i, e.target.checked ? { open: "10:00", close: "22:00" } : null)
                  }
                />
              </span>
              {h ? (
                <>
                  <input
                    type="time"
                    aria-label={`${t(`days.${d}`)}: ${t("opens")}`}
                    value={h.open}
                    dir="ltr"
                    className={time}
                    onChange={(e) => set(i, { ...h, open: e.target.value })}
                  />
                  <span aria-hidden>–</span>
                  <input
                    type="time"
                    aria-label={`${t(`days.${d}`)}: ${t("closes")}`}
                    value={h.close}
                    dir="ltr"
                    className={time}
                    onChange={(e) => set(i, { ...h, close: e.target.value })}
                  />
                </>
              ) : (
                <span className="text-muted-foreground">{t("closed")}</span>
              )}
            </div>
          );
        })}
      </fieldset>
      <Input
        label={t("order")}
        type="number"
        min={0}
        dir="ltr"
        className="max-w-40"
        {...f0("sortOrder")}
      />
      <Check label={t("active")} name="isActive" defaultChecked={v?.isActive ?? true} />
      <FormFooter
        pending={pending}
        onCancel={close}
        message={message ?? remove.message}
        remove={
          v
            ? {
                question: t("deleteQuestion"),
                pending: remove.pending,
                run: () => remove.run({ kind: "branch", id: v.id }),
              }
            : undefined
        }
      />
    </form>
  );
}
