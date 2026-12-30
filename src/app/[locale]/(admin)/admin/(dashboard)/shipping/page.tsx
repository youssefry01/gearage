import { joinIn, columnIn } from "@/i18n/text";
import { getTranslations } from "next-intl/server";
import { adminRoutes } from "@/config/admin-routes";
import { requireStaff } from "@/features/admin/require-staff";
import { poundsText } from "@/domain/admin-input";
import { governorateName, sortedGovernorates } from "@/domain/egypt-governorates";
import { formatPrice } from "@/domain/money";
import { ThresholdForm, ZoneManager } from "@/features/admin/store/managers";
import { Card, PageHeader } from "@/features/admin/ui/kit";
import { getShippingAdmin } from "@/server/services/admin-store.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }> };

export default async function ShippingPage({ params }: Props) {
  const { locale } = await requireStaff((await params).locale, "shipping", adminRoutes.shipping);
  const { zones, uncovered, threshold } = await getShippingAdmin();
  const t = await getTranslations({ locale, namespace: "Admin.zones" });
  const c = await getTranslations({ locale, namespace: "Admin.common" });
  const names = (codes: readonly string[]) =>
    joinIn(
      codes.map((g) => governorateName(g, locale)),
      locale,
    );
  return (
    <>
      <PageHeader title={t("title")} description={t("body")} />
      {uncovered.length > 0 ? (
        <p
          role="status"
          className="border-warning text-warning rounded-control border p-3 font-medium"
        >
          {t("uncovered", { list: names(uncovered) })}
        </p>
      ) : null}
      <ZoneManager
        governorates={sortedGovernorates(locale)}
        rows={zones.map((z) => ({
          id: z.id,
          title: columnIn(z, "name", locale),
          detail: `${formatPrice(z.fee, locale)} · ${t("days", { min: z.etaMinDays, max: z.etaMaxDays })} · ${names(z.governorates)}`,
          badge: z.isActive
            ? { tone: "good", text: c("active") }
            : { tone: "neutral", text: t("off") },
        }))}
        values={zones.map((z) => ({
          id: z.id,
          nameEn: z.nameEn,
          nameAr: z.nameAr,
          fee: poundsText(z.fee),
          etaMinDays: String(z.etaMinDays),
          etaMaxDays: String(z.etaMaxDays),
          isActive: z.isActive,
          governorates: z.governorates,
        }))}
      />
      <Card title={t("free")}>
        <ThresholdForm value={poundsText(threshold)} />
      </Card>
    </>
  );
}
