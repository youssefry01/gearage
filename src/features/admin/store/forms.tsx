"use client";

import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { LegalType } from "@/domain/store-content";
import type {
  ContactSettings,
  OrderingSettings,
  SearchSettings,
  SellerSettings,
  TopBarSettings,
} from "@/domain/store-settings";
import { ConfirmButton, StatusLine } from "../ui/controls";
import { Check, Input, Select, Textarea } from "../ui/fields";
import { useAdminAction } from "../ui/use-admin-action";
import { reader } from "./record-list";
import {
  changeRoleAction,
  grantRoleAction,
  moderateReviewAction,
  publishLegalAction,
  handOverAction,
  resetAuthenticatorAction,
  saveLegalDraftAction,
  saveSettingAction,
  updateMessageAction,
} from "./store.actions";

const grid = "grid gap-4 sm:grid-cols-2";
const orNull = (v: string) => v.trim() || null;

/** One switch for the whole store. It needs no second question: turning it back on is the same press. */
export function OrderingForm({ value }: { value: OrderingSettings }) {
  const t = useTranslations("Admin.settings");
  const c = useTranslations("Admin.common");
  const [paused, setPaused] = useState(value.paused);
  const { run, pending, message } = useAdminAction(saveSettingAction, { success: c("saved") });
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      data-testid="settings-ordering"
      onSubmit={(e) => {
        const f = reader(e);
        const note = Object.fromEntries(
          (["en", "ar"] as const).flatMap((l) =>
            f.text(`note.${l}`).trim() ? [[l, f.text(`note.${l}`).trim()]] : [],
          ),
        );
        run({ name: "ordering", value: { paused, note } });
      }}
    >
      <Check
        label={t("pauseAll")}
        hint={t("pauseAllHint")}
        checked={paused}
        onChange={(e) => setPaused(e.target.checked)}
      />
      <div className={grid}>
        <Input
          label={t("pauseNoteEn")}
          hint={t("pauseNoteHint")}
          name="note.en"
          dir="ltr"
          maxLength={200}
          defaultValue={value.note.en ?? ""}
        />
        <Input
          label={t("pauseNoteAr")}
          name="note.ar"
          dir="rtl"
          lang="ar"
          maxLength={200}
          defaultValue={value.note.ar ?? ""}
        />
      </div>
      <Button type="submit" disabled={pending} className="self-start">
        {c("save")}
      </Button>
      <StatusLine message={message} />
    </form>
  );
}

/** The one thing Google asks an owner to put on the site before it shows them their searches. */
export function SearchForm({ value }: { value: SearchSettings }) {
  const t = useTranslations("Admin.settings");
  const c = useTranslations("Admin.common");
  const { run, pending, message, fields } = useAdminAction(saveSettingAction, {
    success: c("saved"),
  });
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      data-testid="settings-search"
      onSubmit={(e) => run({ name: "search", value: { google: orNull(reader(e).text("google")) } })}
    >
      <Input
        label={t("googleCode")}
        hint={t("googleCodeHint")}
        name="google"
        dir="ltr"
        maxLength={300}
        error={fields.google}
        defaultValue={value.google ?? ""}
      />
      <Button type="submit" disabled={pending} className="self-start">
        {c("save")}
      </Button>
      <StatusLine message={message} />
    </form>
  );
}

export function ContactSettingsForm({ value }: { value: ContactSettings }) {
  const t = useTranslations("Admin.settings");
  const c = useTranslations("Admin.common");
  const { run, pending, message, fields } = useAdminAction(saveSettingAction, {
    success: c("saved"),
  });
  const nets = ["facebook", "instagram", "x", "youtube", "tiktok", "linkedin"] as const;
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      data-testid="settings-contact"
      onSubmit={(e) => {
        const f = reader(e);
        const address = Object.fromEntries(
          (["en", "ar"] as const).flatMap((l) =>
            f.text(`address.${l}`).trim() ? [[l, f.text(`address.${l}`).trim()]] : [],
          ),
        );
        run({
          name: "contact",
          value: {
            email: orNull(f.text("email")),
            phone: orNull(f.text("phone")),
            whatsapp: orNull(f.text("whatsapp")),
            address,
            social: Object.fromEntries(nets.map((n) => [n, orNull(f.text(`social.${n}`))])),
          },
        });
      }}
    >
      <div className={grid}>
        <Input
          label={t("email")}
          hint={t("emailHint")}
          name="email"
          type="email"
          dir="ltr"
          defaultValue={value.email ?? ""}
          error={fields.email}
        />
        <Input
          label={t("phone")}
          name="phone"
          type="tel"
          dir="ltr"
          defaultValue={value.phone ?? ""}
          error={fields.phone}
        />
        <Input
          label={t("whatsapp")}
          hint={t("whatsappHint")}
          name="whatsapp"
          type="tel"
          dir="ltr"
          defaultValue={value.whatsapp ?? ""}
          error={fields.whatsapp}
        />
        <span className="hidden sm:block" />
        <Textarea
          label={t("addressEn")}
          name="address.en"
          dir="ltr"
          rows={2}
          maxLength={300}
          defaultValue={value.address.en ?? ""}
        />
        <Textarea
          label={t("addressAr")}
          name="address.ar"
          dir="rtl"
          lang="ar"
          rows={2}
          maxLength={300}
          defaultValue={value.address.ar ?? ""}
        />
        {nets.map((n) => (
          <Input
            key={n}
            label={t(`social.${n}`)}
            name={`social.${n}`}
            type="url"
            dir="ltr"
            placeholder="https://"
            defaultValue={value.social[n] ?? ""}
            error={fields[`social.${n}`]}
          />
        ))}
      </div>
      <Button type="submit" disabled={pending} className="self-start">
        {c("save")}
      </Button>
      <StatusLine message={message} />
    </form>
  );
}

export function TopBarForm({ value }: { value: TopBarSettings }) {
  const t = useTranslations("Admin.settings");
  const c = useTranslations("Admin.common");
  const [lines, setLines] = useState(
    value.lines.map((l) => ({ icon: l.icon, en: l.text.en ?? "", ar: l.text.ar ?? "" })),
  );
  const { run, pending, message } = useAdminAction(saveSettingAction, { success: c("saved") });
  const set = (i: number, k: "icon" | "en" | "ar", v: string) =>
    setLines((s) => s.map((l, n) => (n === i ? { ...l, [k]: v } : l)) as typeof lines);
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        run({
          name: "topbar",
          value: {
            lines: lines
              .filter((l) => l.en.trim() || l.ar.trim())
              .map((l) => ({
                icon: l.icon,
                text: Object.fromEntries(
                  [
                    ["en", l.en.trim()],
                    ["ar", l.ar.trim()],
                  ].filter(([, x]) => x),
                ),
              })),
          },
        });
      }}
    >
      <p className="text-small text-muted-foreground">{t("topbarHint")}</p>
      {lines.map((l, i) => (
        <div
          key={i}
          className="border-border grid items-end gap-3 border-t pt-4 sm:grid-cols-[9rem_1fr_1fr_auto]"
        >
          <Select label={t("icon")} value={l.icon} onChange={(e) => set(i, "icon", e.target.value)}>
            {(["info", "truck", "banknote", "shield"] as const).map((x) => (
              <option key={x} value={x}>
                {t(`icons.${x}`)}
              </option>
            ))}
          </Select>
          <Input
            label={c("english")}
            dir="ltr"
            maxLength={120}
            value={l.en}
            onChange={(e) => set(i, "en", e.target.value)}
          />
          <Input
            label={c("arabic")}
            dir="rtl"
            lang="ar"
            maxLength={120}
            value={l.ar}
            onChange={(e) => set(i, "ar", e.target.value)}
          />
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("removeLine", { number: i + 1 })}
            onClick={() => setLines((s) => s.filter((_, n) => n !== i))}
          >
            <Trash2 aria-hidden className="size-4" />
          </Button>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {c("save")}
        </Button>
        {lines.length < 3 ? (
          <Button
            variant="secondary"
            onClick={() => setLines((s) => [...s, { icon: "info", en: "", ar: "" }])}
          >
            {t("addLine")}
          </Button>
        ) : null}
      </div>
      <StatusLine message={message} />
    </form>
  );
}

export function SellerForm({ value }: { value: SellerSettings | null }) {
  const t = useTranslations("Admin.settings");
  const c = useTranslations("Admin.common");
  const { run, pending, message, fields } = useAdminAction(saveSettingAction, {
    success: c("saved"),
  });
  const maybe = (k: string, v: string) => (v.trim() ? { [k]: v.trim() } : {});
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        const f = reader(e);
        run({
          name: "seller",
          value: {
            legalName: { en: f.text("legalName.en"), ar: f.text("legalName.ar") },
            address: { en: f.text("address.en"), ar: f.text("address.ar") },
            ...maybe("taxRegistrationNumber", f.text("tax")),
            ...maybe("commercialRegisterNumber", f.text("register")),
            ...maybe("phone", f.text("phone")),
            ...maybe("email", f.text("email")),
          },
        });
      }}
    >
      <p className="text-small text-muted-foreground">{t("sellerHint")}</p>
      <div className={grid}>
        <Input
          label={t("legalNameEn")}
          name="legalName.en"
          dir="ltr"
          maxLength={120}
          defaultValue={value?.legalName.en}
          error={fields["legalName.en"]}
        />
        <Input
          label={t("legalNameAr")}
          name="legalName.ar"
          dir="rtl"
          lang="ar"
          maxLength={120}
          defaultValue={value?.legalName.ar}
          error={fields["legalName.ar"]}
        />
        <Textarea
          label={t("addressEn")}
          name="address.en"
          dir="ltr"
          rows={2}
          maxLength={250}
          defaultValue={value?.address.en}
          error={fields["address.en"]}
        />
        <Textarea
          label={t("addressAr")}
          name="address.ar"
          dir="rtl"
          lang="ar"
          rows={2}
          maxLength={250}
          defaultValue={value?.address.ar}
          error={fields["address.ar"]}
        />
        <Input
          label={t("taxNumber")}
          name="tax"
          dir="ltr"
          maxLength={40}
          defaultValue={value?.taxRegistrationNumber}
        />
        <Input
          label={t("registerNumber")}
          name="register"
          dir="ltr"
          maxLength={40}
          defaultValue={value?.commercialRegisterNumber}
        />
        <Input
          label={t("phone")}
          name="phone"
          dir="ltr"
          maxLength={30}
          defaultValue={value?.phone}
        />
        <Input
          label={t("email")}
          name="email"
          type="email"
          dir="ltr"
          defaultValue={value?.email}
          error={fields.email}
        />
      </div>
      <Button type="submit" disabled={pending} className="self-start">
        {c("save")}
      </Button>
      <StatusLine message={message} />
    </form>
  );
}

export function ReviewButton({ id, hidden }: { id: string; hidden: boolean }) {
  const t = useTranslations("Admin.reviews");
  const { run, pending, message } = useAdminAction(moderateReviewAction);
  return (
    <>
      <Button
        variant="secondary"
        disabled={pending}
        onClick={() => run({ id, status: hidden ? "PUBLISHED" : "HIDDEN" })}
        data-testid="review-moderate"
      >
        {t(hidden ? "show" : "hide")}
      </Button>
      {message?.tone === "bad" ? <StatusLine message={message} /> : null}
    </>
  );
}

export function MessageForm({
  number,
  status,
  note,
}: {
  number: number;
  status: "NEW" | "OPEN" | "CLOSED";
  note: string;
}) {
  const t = useTranslations("Admin.messages");
  const c = useTranslations("Admin.common");
  const { run, pending, message } = useAdminAction(updateMessageAction, { success: c("saved") });
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        const f = reader(e);
        run({ number, status: f.text("status") as "OPEN", staffNote: f.text("note") });
      }}
    >
      <Select label={t("status")} name="status" defaultValue={status === "NEW" ? "OPEN" : status}>
        {(["NEW", "OPEN", "CLOSED"] as const).map((s) => (
          <option key={s} value={s}>
            {t(`statuses.${s}`)}
          </option>
        ))}
      </Select>
      <Textarea label={t("note")} name="note" maxLength={2000} defaultValue={note} />
      <Button type="submit" disabled={pending} className="self-start">
        {c("save")}
      </Button>
      <StatusLine message={message} />
    </form>
  );
}

/** Only the owner can make someone an administrator, so only they choose a role. */
export function GrantForm({ isOwner }: { isOwner: boolean }) {
  const t = useTranslations("Admin.staff");
  const n = useTranslations("Admin.nav");
  const { run, pending, message, fields } = useAdminAction(grantRoleAction, {
    success: t("granted"),
  });
  return (
    <form
      noValidate
      className="flex flex-col gap-3"
      data-testid="staff-grant"
      onSubmit={(e) => {
        const f = reader(e);
        run({ email: f.text("email"), role: isOwner ? (f.text("role") as "STAFF") : "STAFF" });
      }}
    >
      <div className={grid}>
        <Input
          label={t("email")}
          hint={t("emailHint")}
          name="email"
          type="email"
          dir="ltr"
          error={fields.email}
        />
        {isOwner ? (
          <Select label={t("role")} name="role" defaultValue="STAFF">
            <option value="STAFF">{n("roles.STAFF")}</option>
            <option value="ADMIN">{n("roles.ADMIN")}</option>
          </Select>
        ) : null}
      </div>
      <Button type="submit" disabled={pending} className="self-start">
        {t("grant")}
      </Button>
      <StatusLine message={message} />
    </form>
  );
}
export function StaffRowActions({
  id,
  role,
  enrolled,
  isOwner,
}: {
  id: string;
  role: "STAFF" | "ADMIN";
  enrolled: boolean;
  /** The viewer owns the store. For others this is only shown for staff. */
  isOwner: boolean;
}) {
  const t = useTranslations("Admin.staff");
  const change = useAdminAction(changeRoleAction);
  const reset = useAdminAction(resetAuthenticatorAction);
  const canHandOver = isOwner && role === "ADMIN" && enrolled;
  const [handing, setHanding] = useState(false);
  const handOver = useAdminAction(handOverAction, { success: t("ownerChanged") });
  const busy = change.pending || reset.pending || handOver.pending;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {isOwner ? (
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => change.run({ id, role: role === "ADMIN" ? "STAFF" : "ADMIN" })}
          >
            {t(role === "ADMIN" ? "makeStaff" : "makeAdmin")}
          </Button>
        ) : null}
        {enrolled ? (
          <ConfirmButton
            question={t("resetQuestion")}
            confirm={t("reset")}
            disabled={busy}
            onConfirm={() => reset.run({ id })}
          >
            {t("reset")}
          </ConfirmButton>
        ) : null}
        <ConfirmButton
          question={t("removeQuestion")}
          confirm={t("remove")}
          disabled={busy}
          onConfirm={() => change.run({ id, role: "CUSTOMER" })}
        >
          {t("remove")}
        </ConfirmButton>
        {canHandOver ? (
          <Button
            variant="ghost"
            disabled={busy}
            aria-expanded={handing}
            onClick={() => setHanding(!handing)}
          >
            {t("makeOwner")}
          </Button>
        ) : null}
      </div>
      {canHandOver && handing ? (
        <form
          noValidate
          className="border-border rounded-control flex max-w-md flex-col gap-3 border p-4"
          data-testid="hand-over"
          onSubmit={(e) => handOver.run({ id, code: reader(e).text("code") })}
        >
          <p className="text-small">{t("makeOwnerQuestion")}</p>
          <Input
            label={t("ownerCode")}
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            dir="ltr"
            maxLength={40}
            error={handOver.fields.code}
          />
          <Button type="submit" disabled={busy} className="self-start">
            {t("makeOwner")}
          </Button>
          <StatusLine message={handOver.message} />
        </form>
      ) : null}
      {change.message?.tone === "bad" || reset.message?.tone === "bad" ? (
        <StatusLine message={change.message ?? reset.message} />
      ) : null}
    </div>
  );
}

export function LegalEditor({
  type,
  value,
  hasDraft,
  first,
  minDate,
}: {
  type: LegalType;
  value: {
    bodyEn: string;
    bodyAr: string;
    summaryEn: string;
    summaryAr: string;
    material: boolean;
  };
  hasDraft: boolean;
  first: boolean;
  minDate: string;
}) {
  const t = useTranslations("Admin.legal");
  const save = useAdminAction(saveLegalDraftAction, { success: t("draftSaved") });
  const publish = useAdminAction(publishLegalAction, { success: t("published") });
  const [date, setDate] = useState(minDate);
  return (
    <div className="flex flex-col gap-6">
      <form
        noValidate
        className="flex flex-col gap-4"
        data-testid="legal-draft"
        onSubmit={(e) => {
          const f = reader(e);
          save.run({
            type,
            bodyEn: f.text("bodyEn"),
            bodyAr: f.text("bodyAr"),
            summaryEn: f.text("summaryEn"),
            summaryAr: f.text("summaryAr"),
            material: f.on("material"),
          });
        }}
      >
        <p className="text-small text-muted-foreground">{t("format", { store: "{brand}" })}</p>
        <div className="grid gap-4 xl:grid-cols-2">
          <Textarea
            label={t("bodyEn")}
            name="bodyEn"
            dir="ltr"
            rows={22}
            defaultValue={value.bodyEn}
            error={save.fields.bodyEn}
          />
          <Textarea
            label={t("bodyAr")}
            name="bodyAr"
            dir="rtl"
            lang="ar"
            rows={22}
            defaultValue={value.bodyAr}
            error={save.fields.bodyAr}
          />
          {first ? null : (
            <>
              <Textarea
                label={t("summaryEn")}
                hint={t("summaryHint")}
                name="summaryEn"
                dir="ltr"
                rows={2}
                maxLength={1000}
                defaultValue={value.summaryEn}
                error={save.fields.summaryEn ?? publish.fields.summaryEn}
              />
              <Textarea
                label={t("summaryAr")}
                name="summaryAr"
                dir="rtl"
                lang="ar"
                rows={2}
                maxLength={1000}
                defaultValue={value.summaryAr}
                error={save.fields.summaryAr}
              />
            </>
          )}
        </div>
        {first ? null : (
          <Check
            label={t("material")}
            hint={t("materialHint")}
            name="material"
            defaultChecked={value.material}
          />
        )}
        <Button type="submit" variant="secondary" disabled={save.pending} className="self-start">
          {t("saveDraft")}
        </Button>
        <StatusLine message={save.message} />
      </form>
      {hasDraft ? (
        <div className="border-border flex flex-col gap-3 border-t pt-5">
          {type === "TERMS" || type === "PRIVACY" ? (
            <p className="text-warning font-medium">{t("reagree")}</p>
          ) : null}
          <Input
            label={t("effectiveAt")}
            hint={t("effectiveHint")}
            type="datetime-local"
            dir="ltr"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            error={publish.fields.effectiveAt}
            className="max-w-xs"
          />
          <div className="self-start">
            <ConfirmButton
              testId="legal-publish"
              variant="primary"
              question={t("publishQuestion")}
              confirm={t("publish")}
              disabled={publish.pending}
              onConfirm={() => publish.run({ type, effectiveAt: date })}
            >
              {t("publish")}
            </ConfirmButton>
          </div>
          <StatusLine message={publish.message} />
        </div>
      ) : null}
    </div>
  );
}
