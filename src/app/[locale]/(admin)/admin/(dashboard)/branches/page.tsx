import { columnIn } from "@/i18n/text";
import { getTranslations } from "next-intl/server";
import { adminRoutes } from "@/config/admin-routes";
import { requireStaff } from "@/features/admin/require-staff";
import { governorateName, sortedGovernorates } from "@/domain/egypt-governorates";
import { BranchManager } from "@/features/admin/store/managers";
import { PageHeader } from "@/features/admin/ui/kit";
import { listBranches } from "@/server/services/content.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }> };

export default async function BranchesPage({ params }: Props) {
  const { locale } = await requireStaff((await params).locale, "content", adminRoutes.branches);
  const list = await listBranches();
  const t = await getTranslations({ locale, namespace: "Admin.branch" });
  const c = await getTranslations({ locale, namespace: "Admin.common" });
  return (
    <>
      <PageHeader title={t("title")} description={t("body")} />
      <BranchManager
        governorates={sortedGovernorates(locale)}
        rows={list.map((b) => ({
          id: b.id,
          title: columnIn(b, "name", locale),
          detail: `${governorateName(b.governorate, locale)} · ${columnIn(b, "address", locale)}`,
          badge: b.isActive
            ? { tone: "good", text: c("active") }
            : { tone: "neutral", text: c("hidden") },
        }))}
        values={list.map((b) => ({
          id: b.id,
          slug: b.slug,
          nameEn: b.nameEn,
          nameAr: b.nameAr,
          addressEn: b.addressEn,
          addressAr: b.addressAr,
          governorate: b.governorate,
          phone: b.phone ?? "",
          latitude: String(b.latitude),
          longitude: String(b.longitude),
          sortOrder: String(b.sortOrder),
          isActive: b.isActive,
          hours: b.hours,
        }))}
      />
    </>
  );
}
