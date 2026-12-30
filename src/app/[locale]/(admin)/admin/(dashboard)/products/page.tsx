import { Download, Plus, Upload } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Image from "next/image";
import { PageLinks } from "@/components/layout/page-links";
import { buttonStyles } from "@/components/ui/button";
import { adminRoutes } from "@/config/admin-routes";
import { formatPrice } from "@/domain/money";
import { can } from "@/domain/staff";
import { ProductTable } from "@/features/admin/catalog/product-table";
import { requireStaff } from "@/features/admin/require-staff";
import { FilterBar, FilterSelect, pageHref } from "@/features/admin/ui/filters";
import { Badge, Cell, EmptyState, PageHeader } from "@/features/admin/ui/kit";
import { Link } from "@/i18n/navigation";
import type { RawQuery } from "@/server/services/admin-order.service";
import { listAdminProducts } from "@/server/services/admin-product.service";
import { listCategories } from "@/server/services/admin-taxonomy.service";
import { publicImageUrl } from "@/server/storage/public-url";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<RawQuery> };

export default async function ProductsPage({ params, searchParams }: Props) {
  const { locale, role } = await requireStaff(
    (await params).locale,
    "catalog",
    adminRoutes.products,
  );
  const [{ filter, rows, total, page, pages }, categories] = await Promise.all([
    listAdminProducts(await searchParams),
    listCategories(),
  ]);
  const t = await getTranslations({ locale, namespace: "Admin.products" });
  const p = await getTranslations({ locale, namespace: "Admin.product" });
  const c = await getTranslations({ locale, namespace: "Admin.common" });
  const name = (x: { titleEn: string; titleAr: string }) =>
    locale === "ar" ? x.titleAr : x.titleEn;
  const query = {
    q: filter.q,
    status: filter.status,
    type: filter.type,
    category: filter.categoryPath,
  };
  return (
    <>
      <PageHeader
        title={t("title")}
        description={c("results", { count: total })}
        actions={
          <>
            {can(role, "catalog.import") ? (
              <>
                <a
                  href="/api/admin/products.csv"
                  download
                  className={buttonStyles({ variant: "ghost" })}
                >
                  <Download aria-hidden className="size-4" />
                  {t("export")}
                </a>
                <Link
                  href={adminRoutes.productImport}
                  className={buttonStyles({ variant: "ghost" })}
                >
                  <Upload aria-hidden className="size-4" />
                  {t("import")}
                </Link>
              </>
            ) : null}
            <Link
              href={`${adminRoutes.productNew}?type=bundle`}
              className={buttonStyles({ variant: "secondary" })}
            >
              <Plus aria-hidden className="size-4" />
              {t("newBundle")}
            </Link>
            <Link
              href={`${adminRoutes.productNew}?type=gift`}
              className={buttonStyles({ variant: "secondary" })}
            >
              <Plus aria-hidden className="size-4" />
              {t("newGift")}
            </Link>
            <Link href={adminRoutes.productNew} className={buttonStyles()}>
              <Plus aria-hidden className="size-4" />
              {t("newProduct")}
            </Link>
          </>
        }
      />
      <FilterBar
        q={filter.q ?? ""}
        searchLabel={t("search")}
        reset={Object.values(query).some(Boolean) ? adminRoutes.products : null}
      >
        <FilterSelect
          name="status"
          label={p("status")}
          value={filter.status ?? ""}
          options={[
            { value: "", label: t("anyStatus") },
            ...(["ACTIVE", "DRAFT", "ARCHIVED"] as const).map((s) => ({
              value: s,
              label: p(`statuses.${s}`),
            })),
          ]}
        />
        <FilterSelect
          name="type"
          label={t("type")}
          value={filter.type ?? ""}
          options={[
            { value: "", label: t("anyType") },
            { value: "PHYSICAL", label: t("part") },
            { value: "BUNDLE", label: t("bundle") },
            { value: "GIFT_CARD", label: t("gift") },
          ]}
        />
        <FilterSelect
          name="category"
          label={p("category")}
          value={filter.categoryPath ?? ""}
          options={[
            { value: "", label: t("anyCategory") },
            ...categories.map((x) => ({
              value: x.path,
              label: `${"\u2003".repeat(x.depth - 1)}${locale === "ar" ? x.nameAr : x.nameEn}`,
            })),
          ]}
        />
      </FilterBar>
      {rows.length === 0 ? (
        <EmptyState title={t("empty")} />
      ) : (
        <ProductTable
          label={t("title")}
          head={[
            { key: "p", label: t("product") },
            { key: "s", label: p("status") },
            { key: "st", label: t("stock"), end: true },
            { key: "pr", label: p("price"), end: true },
            { key: "so", label: t("sold"), end: true },
          ]}
          rows={rows.map((r) => ({
            id: r.id,
            title: name(r),
            cells: (
              <>
                <Cell>
                  <Link
                    href={adminRoutes.product(r.id)}
                    className="group flex min-h-11 min-w-56 items-center gap-3"
                  >
                    <span className="border-border bg-muted rounded-control relative size-12 shrink-0 overflow-hidden border">
                      {r.images[0] ? (
                        <Image
                          src={publicImageUrl(r.images[0].storageKey)}
                          alt=""
                          fill
                          sizes="48px"
                          unoptimized
                          className="object-contain"
                        />
                      ) : null}
                    </span>
                    <span className="min-w-0">
                      <bdi className="group-hover:text-link block font-semibold">{name(r)}</bdi>
                      <span className="text-muted-foreground">
                        <bdi dir="ltr" translate="no">
                          {r.sku}
                        </bdi>{" "}
                        · {locale === "ar" ? r.category.nameAr : r.category.nameEn}
                      </span>
                    </span>
                  </Link>
                </Cell>
                <Cell>
                  <span className="flex flex-wrap gap-1.5">
                    <Badge
                      tone={
                        r.status === "ACTIVE" ? "good" : r.status === "DRAFT" ? "warn" : "neutral"
                      }
                    >
                      {p(`statuses.${r.status}`)}
                    </Badge>
                    {r.ordersPaused ? <Badge tone="bad">{t("paused")}</Badge> : null}
                  </span>
                </Cell>
                <Cell end>{r.available}</Cell>
                <Cell end className="whitespace-nowrap">
                  {r.effectivePrice === null ? "–" : formatPrice(r.effectivePrice, locale)}
                </Cell>
                <Cell end>{r.unitsSold}</Cell>
              </>
            ),
          }))}
        />
      )}
      <PageLinks page={page} pages={pages} href={pageHref(adminRoutes.products, query)} nofollow />
    </>
  );
}
