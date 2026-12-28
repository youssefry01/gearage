"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { slugify } from "@/domain/catalog";
import { ConfirmButton, StatusLine } from "../ui/controls";
import { Check, Input, Select, Textarea } from "../ui/fields";
import { Badge } from "../ui/kit";
import { useAdminAction } from "../ui/use-admin-action";
import {
  deleteTaxonomyAction,
  saveBrandAction,
  saveCategoryAction,
  saveTagAction,
} from "./catalog.actions";

export type TaxonomyRow = {
  id: string;
  title: string;
  detail: string;
  depth: number;
  count: number;
  active: boolean;
  canDelete: boolean;
  values: Record<string, string>;
};
type Kind = "category" | "brand" | "tag";

/** Categories, brands and tags: a list where each row opens its own form in place. */
export function TaxonomyManager({
  kind,
  rows,
  parents = [],
}: {
  kind: Kind;
  rows: TaxonomyRow[];
  parents?: { id: string; label: string }[];
}) {
  const t = useTranslations("Admin.taxonomy");
  const c = useTranslations("Admin.common");
  const [editing, setEditing] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const shown = q
    ? rows.filter((r) => `${r.title} ${r.detail}`.toLowerCase().includes(q.toLowerCase()))
    : rows;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Input
          label={c("search")}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="w-full max-w-sm"
        />
        <Button onClick={() => setEditing("new")} data-testid="taxonomy-add">
          {t(`add.${kind}`)}
        </Button>
      </div>
      {editing === "new" ? (
        <RowForm kind={kind} row={null} parents={parents} onDone={() => setEditing(null)} />
      ) : null}
      <ul className="border-border bg-card rounded-panel divide-border divide-y border">
        {shown.map((r) => (
          <li key={r.id} className="flex flex-col gap-3 px-4 py-2" data-testid="taxonomy-row">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className="min-w-0 flex-1 basis-52"
                style={{ paddingInlineStart: `${(r.depth - 1) * 1.25}rem` }}
              >
                <bdi className="font-medium">{r.title}</bdi>{" "}
                <bdi dir="ltr" className="text-small text-muted-foreground">
                  {r.detail}
                </bdi>
              </span>
              {r.active ? null : <Badge tone="warn">{c("hidden")}</Badge>}
              <span className="text-small text-muted-foreground">
                {t("products", { count: r.count })}
              </span>
              <Button
                variant="secondary"
                aria-expanded={editing === r.id}
                aria-label={`${c("edit")}: ${r.title}`}
                onClick={() => setEditing(editing === r.id ? null : r.id)}
              >
                {c("edit")}
              </Button>
            </div>
            {editing === r.id ? (
              <RowForm
                kind={kind}
                row={r}
                parents={parents.filter((p) => p.id !== r.id)}
                onDone={() => setEditing(null)}
              />
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function RowForm({
  kind,
  row,
  parents,
  onDone,
}: {
  kind: Kind;
  row: TaxonomyRow | null;
  parents: { id: string; label: string }[];
  onDone: () => void;
}) {
  const t = useTranslations("Admin.taxonomy");
  const p = useTranslations("Admin.product");
  const c = useTranslations("Admin.common");
  const options = { onSuccess: onDone };
  const category = useAdminAction(saveCategoryAction, options);
  const brand = useAdminAction(saveBrandAction, options);
  const tag = useAdminAction(saveTagAction, options);
  const remove = useAdminAction(deleteTaxonomyAction, options);
  const state = kind === "category" ? category : kind === "brand" ? brand : tag;
  const [slug, setSlug] = useState(row?.values.slug ?? "");
  const [touched, setTouched] = useState(row !== null);
  const f = (name: string, ar = false) => ({
    name,
    defaultValue: row?.values[name] ?? "",
    error: state.fields[name],
    dir: ar ? "rtl" : "ltr",
    ...(ar ? { lang: "ar" } : {}),
  });
  return (
    <form
      noValidate
      className="border-border bg-background rounded-control flex flex-col gap-4 border p-4"
      data-testid="taxonomy-form"
      onSubmit={(e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        const x = (n: string) => String(d.get(n) ?? "");
        const base = { id: row?.id ?? null, slug, nameEn: x("nameEn"), nameAr: x("nameAr") };
        const shown = { sortOrder: x("sortOrder") || "0", isActive: d.get("isActive") === "on" };
        if (kind === "category")
          category.run({
            ...base,
            ...shown,
            parentId: x("parentId") || null,
            descriptionEn: x("descriptionEn"),
            descriptionAr: x("descriptionAr"),
            seoTitleEn: x("seoTitleEn"),
            seoTitleAr: x("seoTitleAr"),
            seoDescriptionEn: x("seoDescriptionEn"),
            seoDescriptionAr: x("seoDescriptionAr"),
          });
        else if (kind === "brand") brand.run({ ...base, ...shown, websiteUrl: x("websiteUrl") });
        else tag.run(base);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label={t("nameEn")}
          maxLength={100}
          {...f("nameEn")}
          onChange={(e) => {
            if (touched) return;
            try {
              setSlug(slugify(e.target.value));
            } catch {
              setSlug("");
            }
          }}
        />
        <Input label={t("nameAr")} maxLength={100} {...f("nameAr", true)} />
        <Input
          label={p("slug")}
          dir="ltr"
          maxLength={80}
          value={slug}
          error={state.fields.slug}
          hint={row && kind === "category" ? t("slugWarning") : undefined}
          onChange={(e) => {
            setTouched(true);
            setSlug(e.target.value);
          }}
        />
        {kind === "category" ? (
          <Select
            label={t("parent")}
            name="parentId"
            defaultValue={row?.values.parentId ?? ""}
            error={state.fields.parentId}
          >
            <option value="">{t("top")}</option>
            {parents.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </Select>
        ) : null}
        {kind === "brand" ? (
          <Input label={t("website")} type="url" placeholder="https://" {...f("websiteUrl")} />
        ) : null}
        {kind === "tag" ? null : (
          <Input
            label={t("order")}
            hint={t("orderHint")}
            type="number"
            min={0}
            {...f("sortOrder")}
          />
        )}
        {kind === "category" ? (
          <>
            <Textarea label={p("shortEn")} rows={2} maxLength={600} {...f("descriptionEn")} />
            <Textarea label={p("shortAr")} rows={2} maxLength={600} {...f("descriptionAr", true)} />
            <Input label={p("seoTitleEn")} maxLength={120} {...f("seoTitleEn")} />
            <Input label={p("seoTitleAr")} maxLength={120} {...f("seoTitleAr", true)} />
            <Textarea
              label={p("seoDescriptionEn")}
              rows={2}
              maxLength={320}
              {...f("seoDescriptionEn")}
            />
            <Textarea
              label={p("seoDescriptionAr")}
              rows={2}
              maxLength={320}
              {...f("seoDescriptionAr", true)}
            />
          </>
        ) : null}
      </div>
      {kind === "tag" ? null : (
        <Check label={t("visible")} name="isActive" defaultChecked={row?.active ?? true} />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={state.pending}>
          {c("save")}
        </Button>
        <Button variant="ghost" onClick={onDone}>
          {c("cancel")}
        </Button>
        {row?.canDelete ? (
          <span className="ms-auto">
            <ConfirmButton
              question={t("deleteQuestion", { name: row.title })}
              confirm={c("delete")}
              disabled={remove.pending}
              onConfirm={() => remove.run({ kind, id: row.id })}
            >
              {c("delete")}
            </ConfirmButton>
          </span>
        ) : null}
      </div>
      <StatusLine message={state.message ?? remove.message} />
    </form>
  );
}
