import { getTranslations } from "next-intl/server";
import { adminRoutes } from "@/config/admin-routes";
import { TaxonomyManager } from "@/features/admin/catalog/taxonomy-manager";
import { requireStaff } from "@/features/admin/require-staff";
import { PageHeader } from "@/features/admin/ui/kit";
import { listCategories } from "@/server/services/admin-taxonomy.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }> };

export default async function Page({ params }: Props) {
  const { locale } = await requireStaff((await params).locale, "catalog", adminRoutes.categories);
  const list = await listCategories();
  const t = await getTranslations({ locale, namespace: "Admin.nav" });
  const h = await getTranslations({ locale, namespace: "Admin.taxonomy" });
  const ar = locale === "ar";
  return (
    <>
      <PageHeader title={t("categories")} description={h("hint.category")} />
      <TaxonomyManager
        kind="category"
        parents={list
          .filter((c) => c.depth < 3)
          .map((c) => ({
            id: c.id,
            label: `${"\u2003".repeat(c.depth - 1)}${ar ? c.nameAr : c.nameEn}`,
          }))}
        rows={list.map((c) => ({
          id: c.id,
          title: ar ? c.nameAr : c.nameEn,
          detail: `/${c.path}`,
          depth: c.depth,
          count: c._count.products,
          active: c.isActive,
          canDelete: c._count.products + c._count.children === 0,
          values: {
            slug: c.slug,
            parentId: c.parentId ?? "",
            nameEn: c.nameEn,
            nameAr: c.nameAr,
            sortOrder: String(c.sortOrder),
            descriptionEn: c.descriptionEn ?? "",
            descriptionAr: c.descriptionAr ?? "",
            seoTitleEn: c.seoTitleEn ?? "",
            seoTitleAr: c.seoTitleAr ?? "",
            seoDescriptionEn: c.seoDescriptionEn ?? "",
            seoDescriptionAr: c.seoDescriptionAr ?? "",
          },
        }))}
      />
    </>
  );
}
