import { getTranslations } from "next-intl/server";
import { adminRoutes } from "@/config/admin-routes";
import { TaxonomyManager } from "@/features/admin/catalog/taxonomy-manager";
import { requireStaff } from "@/features/admin/require-staff";
import { PageHeader } from "@/features/admin/ui/kit";
import { listBrands } from "@/server/services/admin-taxonomy.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }> };

export default async function Page({ params }: Props) {
  const { locale } = await requireStaff((await params).locale, "catalog", adminRoutes.brands);
  const list = await listBrands();
  const t = await getTranslations({ locale, namespace: "Admin.nav" });
  const h = await getTranslations({ locale, namespace: "Admin.taxonomy" });
  const ar = locale === "ar";
  return (
    <>
      <PageHeader title={t("brands")} description={h("hint.brand")} />
      <TaxonomyManager
        kind="brand"
        rows={list.map((b) => ({
          id: b.id,
          title: ar ? (b.nameAr ?? b.nameEn) : b.nameEn,
          detail: b.slug,
          depth: 1,
          count: b._count.products,
          active: b.isActive,
          canDelete: b._count.products === 0,
          values: {
            slug: b.slug,
            nameEn: b.nameEn,
            nameAr: b.nameAr ?? "",
            websiteUrl: b.websiteUrl ?? "",
            sortOrder: String(b.sortOrder),
          },
        }))}
      />
    </>
  );
}
