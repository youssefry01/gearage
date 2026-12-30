"use client";

import { BY_REGION_KEY } from "@/domain/gift-yield";
import type { Locale } from "@/i18n/locales";
import { columnIn } from "@/i18n/text";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState, type HTMLAttributes, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { adminRoutes } from "@/config/admin-routes";
import { parsePounds } from "@/domain/admin-input";
import { slugify } from "@/domain/catalog";
import { analyzeBuild, roleOfCategoryPath } from "@/domain/compatibility";
import { formatPrice } from "@/domain/money";
import { bundleMargin, quoteBundle, type BundlePricing } from "@/domain/pricing";
import type { EditableType } from "@/domain/product-admin";
import type { SpecDef } from "@/domain/specs";
import { Description } from "@/features/product/description";
import { useRouter } from "@/i18n/navigation";
import { ConfirmButton, StatusLine } from "../ui/controls";
import { Check, Input, Select, Textarea } from "../ui/fields";
import { useAdminAction } from "../ui/use-admin-action";
import { deleteProductAction, saveProductAction } from "./catalog.actions";

export type EditorPart = {
  id: string;
  title: string;
  sku: string;
  price: number;
  cost: number | null;
  onHand: number;
  path: string;
  specs: Record<string, unknown>;
};
export type EditorValues = {
  id: string | null;
  type: EditableType;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  ordersPaused: boolean;
  text: Record<string, string>;
  condition: "NEW" | "REFURBISHED";
  taxClass: "STANDARD" | "ZERO" | "EXEMPT";
  tagIds: string[];
  specs: Record<string, string | boolean>;
  mode: "FIXED" | "DISCOUNT_PERCENT" | "DISCOUNT_FIXED";
  items: { componentId: string; quantity: number }[];
};
type Option = { id: string; label: string };

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="border-border bg-card rounded-panel flex min-w-0 flex-col gap-4 border p-4 sm:p-5">
      <legend className="sr-only">{title}</legend>
      <div>
        <h2 aria-hidden className="font-semibold">
          {title}
        </h2>
        {hint ? <p className="text-small text-muted-foreground">{hint}</p> : null}
      </div>
      {children}
    </fieldset>
  );
}

/** What shoppers will see of a long text, with its lists and headings. */
function TextPreview({
  label,
  text,
  ...props
}: { label: string; text: string } & HTMLAttributes<HTMLDivElement>) {
  if (!text.trim()) return null;
  return (
    <details>
      <summary className="text-small hover:text-link min-h-11 content-center">{label}</summary>
      <div {...props} className="bg-card rounded-control p-4">
        <Description text={text} />
      </div>
    </details>
  );
}

/** One form for a part or a bundle. Everything is saved together; mistakes are marked at their field. */
export function ProductEditor({
  initial,
  categories,
  brands,
  tags,
  specs,
  parts,
  locale,
}: {
  initial: EditorValues;
  categories: (Option & { path: string })[];
  brands: Option[];
  tags: Option[];
  specs: Record<string, readonly SpecDef[]>;
  parts: EditorPart[];
  locale: Locale;
}) {
  const t = useTranslations("Admin.product");
  const c = useTranslations("Admin.common");
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [slugTouched, setSlugTouched] = useState(initial.id !== null);
  const isNew = initial.id === null;
  const { run, pending, message, fields } = useAdminAction(saveProductAction, {
    success: c("saved"),
    onSuccess: (d) => {
      if (isNew) router.replace(adminRoutes.product(d.id));
    },
  });
  const remove = useAdminAction(deleteProductAction, {
    refresh: false,
    onSuccess: () => router.replace(adminRoutes.products),
  });
  const set = (key: string, value: string) =>
    setV((s) => ({ ...s, text: { ...s.text, [key]: value } }));
  const bind = (key: string) => ({
    name: key,
    value: v.text[key] ?? "",
    onChange: (e: { target: { value: string } }) => set(key, e.target.value),
    error: fields[key],
  });
  const money = (n: number) => formatPrice(n, locale);
  const bundle = v.type === "BUNDLE";
  const gift = v.type === "GIFT_CARD";
  const defs = bundle ? [] : (specs[v.text.categoryId ?? ""] ?? []);
  const byId = useMemo(() => new Map(parts.map((p) => [p.id, p])), [parts]);
  const chosen = v.items.flatMap((i) => {
    const p = byId.get(i.componentId);
    return p ? [{ ...p, quantity: i.quantity }] : [];
  });

  const preview = useMemo(() => {
    if (!bundle || chosen.length === 0) return null;
    const components = chosen.map((p) => ({
      productId: p.id,
      unitPrice: p.price,
      unitCost: p.cost,
      quantity: p.quantity,
    }));
    const pricing: BundlePricing =
      v.mode === "FIXED"
        ? { mode: "FIXED", price: parsePounds(v.text.price ?? "") ?? 0 }
        : v.mode === "DISCOUNT_PERCENT"
          ? { mode: "DISCOUNT_PERCENT", bps: Math.round((Number(v.text.percent) || 0) * 100) }
          : { mode: "DISCOUNT_FIXED", amount: parsePounds(v.text.discount ?? "") ?? 0 };
    const quote = quoteBundle(pricing, components);
    const build = chosen.flatMap((p) => {
      const role = roleOfCategoryPath(p.path);
      return role ? [{ role, quantity: p.quantity, specs: p.specs }] : [];
    });
    return {
      quote,
      margin: bundleMargin(quote.price, components),
      report: analyzeBuild(build),
      stock: Math.min(...chosen.map((p) => Math.floor(p.onHand / p.quantity))),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `chosen` is rebuilt from v.items and byId on every render
  }, [bundle, v.items, v.mode, v.text.price, v.text.percent, v.text.discount, byId]);

  const submit = () => {
    const x = (k: string) => v.text[k] ?? "";
    run({
      id: v.id,
      type: v.type,
      status: v.status,
      ordersPaused: v.ordersPaused,
      condition: v.condition,
      taxClass: v.taxClass,
      tagIds: v.tagIds,
      specs: v.specs,
      titleEn: x("titleEn"),
      titleAr: x("titleAr"),
      slug: x("slug"),
      sku: x("sku"),
      mpn: x("mpn"),
      ean: x("ean"),
      brandId: x("brandId") || null,
      modelName: x("modelName"),
      categoryId: x("categoryId"),
      shortDescriptionEn: x("shortDescriptionEn"),
      shortDescriptionAr: x("shortDescriptionAr"),
      descriptionEn: x("descriptionEn"),
      descriptionAr: x("descriptionAr"),
      price: x("price"),
      compareAtPrice: x("compareAtPrice"),
      cost: x("cost"),
      lowStockThreshold: x("lowStockThreshold"),
      warrantyMonths: x("warrantyMonths"),
      weightGrams: x("weightGrams"),
      lengthMm: x("lengthMm"),
      widthMm: x("widthMm"),
      heightMm: x("heightMm"),
      seoTitleEn: x("seoTitleEn"),
      seoTitleAr: x("seoTitleAr"),
      seoDescriptionEn: x("seoDescriptionEn"),
      seoDescriptionAr: x("seoDescriptionAr"),
      bundle: bundle
        ? {
            mode: v.mode,
            percent: x("percent") === "" ? null : Number(x("percent")),
            discount: x("discount"),
            items: v.items,
          }
        : null,
    });
  };
  const two = "grid gap-4 sm:grid-cols-2";
  const move = (i: number, by: number) =>
    setV((s) => {
      const items = [...s.items];
      const [m] = items.splice(i, 1);
      items.splice(i + by, 0, m!);
      return { ...s, items };
    });

  return (
    <form
      noValidate
      data-testid="product-editor"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]"
    >
      <div className="flex min-w-0 flex-col gap-6">
        <Section title={t("basics")}>
          <div className={two}>
            <Input
              label={t("titleEn")}
              dir="ltr"
              maxLength={200}
              {...bind("titleEn")}
              onChange={(e) => {
                const value = e.target.value;
                let slug = v.text.slug ?? "";
                if (!slugTouched) {
                  try {
                    slug = slugify(value);
                  } catch {
                    slug = "";
                  }
                }
                setV((s) => ({ ...s, text: { ...s.text, titleEn: value, slug } }));
              }}
            />
            <Input label={t("titleAr")} dir="rtl" lang="ar" maxLength={200} {...bind("titleAr")} />
            <Select label={t("category")} {...bind("categoryId")}>
              <option value="">{t("choose")}</option>
              {categories.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </Select>
            <Select label={t("brand")} {...bind("brandId")}>
              <option value="">{c("none")}</option>
              {brands.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </Select>
            <Input label={t("sku")} dir="ltr" maxLength={64} {...bind("sku")} />
            {bundle || gift ? null : (
              <Input label={t("model")} dir="ltr" maxLength={120} {...bind("modelName")} />
            )}
            {bundle || gift ? null : (
              <Input label={t("mpn")} dir="ltr" maxLength={80} {...bind("mpn")} />
            )}
            {bundle || gift ? null : (
              <Input
                label={t("ean")}
                dir="ltr"
                inputMode="numeric"
                maxLength={14}
                {...bind("ean")}
              />
            )}
          </div>
          <Input
            label={t("slug")}
            hint={isNew ? undefined : t("slugHint")}
            dir="ltr"
            maxLength={80}
            {...bind("slug")}
            onChange={(e) => {
              setSlugTouched(true);
              set("slug", e.target.value);
            }}
          />
        </Section>

        {bundle ? (
          <Section title={t("parts")} hint={t("partsHint")}>
            {v.items.length === 0 ? (
              <p className="text-small text-muted-foreground">{t("noParts")}</p>
            ) : (
              <ol className="divide-border divide-y">
                {v.items.map((i, n) => {
                  const p = byId.get(i.componentId);
                  return (
                    <li key={i.componentId} className="flex flex-wrap items-center gap-2 py-2">
                      <span className="min-w-0 flex-1 basis-52">
                        <bdi>{p?.title ?? "?"}</bdi>
                        <span className="text-small text-muted-foreground block">
                          {money(p?.price ?? 0)} · {t("inStock", { count: p?.onHand ?? 0 })}
                        </span>
                      </span>
                      <label className="text-small flex items-center gap-2">
                        {t("quantity")}
                        <input
                          type="number"
                          min={1}
                          max={20}
                          dir="ltr"
                          value={i.quantity}
                          onChange={(e) =>
                            setV((s) => ({
                              ...s,
                              items: s.items.map((x) =>
                                x === i
                                  ? {
                                      ...x,
                                      quantity: Math.max(
                                        1,
                                        Math.min(20, Number(e.target.value) || 1),
                                      ),
                                    }
                                  : x,
                              ),
                            }))
                          }
                          className="border-input bg-background rounded-control min-h-11 w-16 border px-2"
                        />
                      </label>
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={n === 0}
                        onClick={() => move(n, -1)}
                        aria-label={t("moveUp", { title: p?.title ?? "" })}
                      >
                        <ArrowUp aria-hidden className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={n === v.items.length - 1}
                        onClick={() => move(n, 1)}
                        aria-label={t("moveDown", { title: p?.title ?? "" })}
                      >
                        <ArrowDown aria-hidden className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() =>
                          setV((s) => ({ ...s, items: s.items.filter((x) => x !== i) }))
                        }
                        aria-label={t("removePart", { title: p?.title ?? "" })}
                      >
                        <Trash2 aria-hidden className="size-4" />
                      </Button>
                    </li>
                  );
                })}
              </ol>
            )}
            <Select
              label={t("addPart")}
              value=""
              error={fields["bundle.items"]}
              onChange={(e) => {
                const id = e.target.value;
                if (id)
                  setV((s) => ({ ...s, items: [...s.items, { componentId: id, quantity: 1 }] }));
              }}
            >
              <option value="">{t("choose")}</option>
              {parts
                .filter((p) => !v.items.some((i) => i.componentId === p.id))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} — {money(p.price)}
                  </option>
                ))}
            </Select>
          </Section>
        ) : defs.length > 0 ? (
          <Section title={t("specs")} hint={t("specsHint")}>
            <div className={two}>
              {defs.map((d) => {
                const label = `${columnIn(d, "label", locale)}${d.unit ? ` (${d.unit})` : ""}${d.required ? " *" : ""}`;
                const value = v.specs[d.key];
                const change = (x: string | boolean) =>
                  setV((s) => ({ ...s, specs: { ...s.specs, [d.key]: x } }));
                const error = fields[`specs.${d.key}`];
                if (d.type === "BOOLEAN")
                  return (
                    <Select
                      key={d.key}
                      label={label}
                      error={error}
                      value={value === undefined ? "" : String(value)}
                      onChange={(e) => change(e.target.value)}
                    >
                      <option value="">{c("unknown")}</option>
                      <option value="true">{c("yes")}</option>
                      <option value="false">{c("no")}</option>
                    </Select>
                  );
                if (d.type === "ENUM")
                  return (
                    <Select
                      key={d.key}
                      label={label}
                      error={error}
                      value={String(value ?? "")}
                      onChange={(e) => change(e.target.value)}
                    >
                      <option value="">{t("choose")}</option>
                      {(d.options ?? []).map((o) => (
                        <option key={o.value} value={o.value}>
                          {columnIn(o, "label", locale)}
                        </option>
                      ))}
                    </Select>
                  );
                return (
                  <Input
                    key={d.key}
                    label={label}
                    error={error}
                    dir="ltr"
                    inputMode={d.type === "NUMBER" ? "decimal" : undefined}
                    hint={
                      d.key === BY_REGION_KEY
                        ? t("byRegionHint")
                        : d.type === "STRING_LIST"
                          ? t("listHint")
                          : undefined
                    }
                    value={String(value ?? "")}
                    onChange={(e) => change(e.target.value)}
                  />
                );
              })}
            </div>
          </Section>
        ) : null}

        <Section title={t("description")}>
          <div className={two}>
            <Textarea
              label={t("shortEn")}
              dir="ltr"
              rows={2}
              maxLength={400}
              {...bind("shortDescriptionEn")}
            />
            <Textarea
              label={t("shortAr")}
              dir="rtl"
              lang="ar"
              rows={2}
              maxLength={400}
              {...bind("shortDescriptionAr")}
            />
            <div className="flex flex-col gap-2">
              <Textarea
                label={t("longEn")}
                hint={t("longHint")}
                dir="ltr"
                rows={7}
                maxLength={8000}
                {...bind("descriptionEn")}
              />
              <TextPreview
                label={t("previewEn")}
                text={v.text.descriptionEn ?? ""}
                dir="ltr"
                lang="en"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Textarea
                label={t("longAr")}
                hint={t("longHint")}
                dir="rtl"
                lang="ar"
                rows={7}
                maxLength={8000}
                {...bind("descriptionAr")}
              />
              <TextPreview
                label={t("previewAr")}
                text={v.text.descriptionAr ?? ""}
                dir="rtl"
                lang="ar"
              />
            </div>
          </div>
        </Section>
        {gift ? (
          <Section title={t("codes")} hint={t("codesHint")}>
            <Input
              label={t("lowStock")}
              type="number"
              min={0}
              dir="ltr"
              className="max-w-xs"
              {...bind("lowStockThreshold")}
            />
          </Section>
        ) : null}
        {bundle || gift ? null : (
          <Section title={t("shippingFacts")}>
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label={t("warranty")}
                type="number"
                min={0}
                dir="ltr"
                {...bind("warrantyMonths")}
              />
              <Input
                label={t("lowStock")}
                type="number"
                min={0}
                dir="ltr"
                {...bind("lowStockThreshold")}
              />
              <Input label={t("weight")} type="number" min={0} dir="ltr" {...bind("weightGrams")} />
              <Input label={t("length")} type="number" min={0} dir="ltr" {...bind("lengthMm")} />
              <Input label={t("width")} type="number" min={0} dir="ltr" {...bind("widthMm")} />
              <Input label={t("height")} type="number" min={0} dir="ltr" {...bind("heightMm")} />
            </div>
          </Section>
        )}
        <Section title={t("seo")} hint={t("seoHint")}>
          <div className={two}>
            <Input label={t("seoTitleEn")} dir="ltr" maxLength={120} {...bind("seoTitleEn")} />
            <Input
              label={t("seoTitleAr")}
              dir="rtl"
              lang="ar"
              maxLength={120}
              {...bind("seoTitleAr")}
            />
            <Textarea
              label={t("seoDescriptionEn")}
              dir="ltr"
              rows={2}
              maxLength={320}
              {...bind("seoDescriptionEn")}
            />
            <Textarea
              label={t("seoDescriptionAr")}
              dir="rtl"
              lang="ar"
              rows={2}
              maxLength={320}
              {...bind("seoDescriptionAr")}
            />
          </div>
        </Section>
      </div>

      <div className="flex min-w-0 flex-col gap-6 xl:sticky xl:top-20">
        <Section title={t("publish")}>
          <Select
            label={t("status")}
            value={v.status}
            error={fields.status}
            onChange={(e) => setV((s) => ({ ...s, status: e.target.value as "DRAFT" }))}
          >
            {(["DRAFT", "ACTIVE", "ARCHIVED"] as const).map((s) => (
              <option key={s} value={s}>
                {t(`statuses.${s}`)}
              </option>
            ))}
          </Select>
          <Check
            label={t("ordersPaused")}
            hint={t("ordersPausedHint")}
            checked={v.ordersPaused}
            onChange={(e) => setV((s) => ({ ...s, ordersPaused: e.target.checked }))}
          />
          <Button type="submit" disabled={pending} data-testid="product-save">
            {pending ? c("saving") : c("save")}
          </Button>
          <StatusLine message={message ?? remove.message} />
        </Section>
        <Section title={t("pricing")}>
          {bundle ? (
            <Select
              label={t("priceMode")}
              value={v.mode}
              onChange={(e) => setV((s) => ({ ...s, mode: e.target.value as "FIXED" }))}
            >
              <option value="FIXED">{t("modeFixed")}</option>
              <option value="DISCOUNT_PERCENT">{t("modePercent")}</option>
              <option value="DISCOUNT_FIXED">{t("modeAmount")}</option>
            </Select>
          ) : null}
          {!bundle || v.mode === "FIXED" ? (
            <Input label={t("price")} inputMode="decimal" dir="ltr" {...bind("price")} />
          ) : null}
          {bundle && v.mode === "DISCOUNT_PERCENT" ? (
            <Input
              label={t("percent")}
              type="number"
              min={0}
              max={100}
              step="0.01"
              dir="ltr"
              {...bind("percent")}
              error={fields["bundle.percent"]}
            />
          ) : null}
          {bundle && v.mode === "DISCOUNT_FIXED" ? (
            <Input
              label={t("amountOff")}
              inputMode="decimal"
              dir="ltr"
              {...bind("discount")}
              error={fields["bundle.discount"]}
            />
          ) : null}
          {bundle ? null : (
            <>
              <Input
                label={t("compareAt")}
                hint={t("compareAtHint")}
                inputMode="decimal"
                dir="ltr"
                {...bind("compareAtPrice")}
              />
              <Input
                label={t("cost")}
                hint={t("costHint")}
                inputMode="decimal"
                dir="ltr"
                {...bind("cost")}
              />
            </>
          )}
          <Select
            label={t("tax")}
            value={v.taxClass}
            onChange={(e) => setV((s) => ({ ...s, taxClass: e.target.value as "STANDARD" }))}
          >
            {(["STANDARD", "ZERO", "EXEMPT"] as const).map((x) => (
              <option key={x} value={x}>
                {t(`taxes.${x}`)}
              </option>
            ))}
          </Select>
          {preview ? (
            <dl
              className="border-border text-small flex flex-col gap-1.5 border-t pt-3"
              data-testid="bundle-preview"
            >
              <Row label={t("separately")} value={money(preview.quote.listTotal)} />
              <Row label={t("price")} value={money(preview.quote.price)} strong />
              <Row
                label={t("customerSaves")}
                value={money(Math.max(0, preview.quote.listTotal - preview.quote.price))}
              />
              <Row
                label={t("margin")}
                value={preview.margin.margin === null ? c("unknown") : money(preview.margin.margin)}
              />
              <Row label={t("canBuild")} value={String(preview.stock)} />
              <Row
                label={t("compatibility")}
                value={t(
                  preview.report.compatible
                    ? preview.report.strictOk
                      ? "fits"
                      : "fitsNotes"
                    : "clash",
                )}
                tone={preview.report.compatible ? "text-success" : "text-danger"}
              />
            </dl>
          ) : null}
        </Section>
        {bundle || gift ? null : (
          <Section title={t("condition")}>
            <Select
              label={t("condition")}
              value={v.condition}
              onChange={(e) => setV((s) => ({ ...s, condition: e.target.value as "NEW" }))}
            >
              <option value="NEW">{t("new")}</option>
              <option value="REFURBISHED">{t("refurbished")}</option>
            </Select>
          </Section>
        )}
        <Section title={t("tags")} hint={t("tagsHint")}>
          <div className="max-h-60 overflow-y-auto">
            {tags.map((g) => (
              <Check
                key={g.id}
                label={g.label}
                checked={v.tagIds.includes(g.id)}
                onChange={() =>
                  setV((s) => ({
                    ...s,
                    tagIds: s.tagIds.includes(g.id)
                      ? s.tagIds.filter((x) => x !== g.id)
                      : [...s.tagIds, g.id],
                  }))
                }
              />
            ))}
          </div>
        </Section>
        {isNew ? null : (
          <ConfirmButton
            testId="product-delete"
            question={t("deleteQuestion")}
            confirm={c("delete")}
            disabled={remove.pending}
            onConfirm={() => remove.run({ id: v.id! })}
          >
            {t("deleteProduct")}
          </ConfirmButton>
        )}
      </div>
    </form>
  );
}

function Row({
  label,
  value,
  strong,
  tone,
}: {
  label: string;
  value: string;
  strong?: boolean;
  tone?: string;
}) {
  return (
    <div className={`flex justify-between gap-3 ${strong ? "font-bold" : ""}`}>
      <dt className={strong ? "" : "text-muted-foreground"}>{label}</dt>
      <dd className={`text-end tabular-nums ${tone ?? ""}`}>{value}</dd>
    </div>
  );
}
