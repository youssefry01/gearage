import { columnIn } from "@/i18n/text";
import { getTranslations } from "next-intl/server";
import { adminRoutes } from "@/config/admin-routes";
import { TaxonomyManager } from "@/features/admin/catalog/taxonomy-manager";
import { requireStaff } from "@/features/admin/require-staff";
import { PageHeader } from "@/features/admin/ui/kit";
import { listTags } from "@/server/services/admin-taxonomy.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }> };

export default async function Page({ params }: Props) {
  const { locale } = await requireStaff((await params).locale, "catalog", adminRoutes.tags);
  const list = await listTags();
  const t = await getTranslations({ locale, namespace: "Admin.nav" });
  const h = await getTranslations({ locale, namespace: "Admin.taxonomy" });
  return (
    <>
      <PageHeader title={t("tags")} description={h("hint.tag")} />
      <TaxonomyManager
        kind="tag"
        rows={list.map((x) => ({
          id: x.id,
          title: columnIn(x, "name", locale),
          detail: x.slug,
          depth: 1,
          count: x._count.products,
          active: true,
          canDelete: true,
          values: { slug: x.slug, nameEn: x.nameEn, nameAr: x.nameAr },
        }))}
      />
    </>
  );
}
