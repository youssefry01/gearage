import { columnIn } from "@/i18n/text";
import { getTranslations } from "next-intl/server";
import { adminRoutes } from "@/config/admin-routes";
import { requireStaff } from "@/features/admin/require-staff";
import { poundsText } from "@/domain/admin-input";
import { formatPrice } from "@/domain/money";
import { utcToCairo } from "@/domain/store-content";
import { PromoManager } from "@/features/admin/store/managers";
import { PageHeader } from "@/features/admin/ui/kit";
import { formatDate } from "@/lib/format-datetime";
import { listPromos } from "@/server/services/admin-store.service";
import { listCategories } from "@/server/services/admin-taxonomy.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }> };

export default async function PromosPage({ params }: Props) {
  const { locale } = await requireStaff((await params).locale, "promos", adminRoutes.promos);
  const [rows, categories] = await Promise.all([listPromos(), listCategories()]);
  const t = await getTranslations({ locale, namespace: "Admin.promo" });
  const now = new Date();
  const state = (p: (typeof rows)[number]) =>
    !p.isActive
      ? "off"
      : p.expiresAt && p.expiresAt <= now
        ? "expired"
        : p.startsAt > now
          ? "planned"
          : p.usageLimit !== null && p.uses >= p.usageLimit
            ? "used_up"
            : "live";
  return (
    <>
      <PageHeader title={t("title")} description={t("body")} />
      <PromoManager
        now={utcToCairo(now)}
        categories={categories.map((c) => ({
          id: c.id,
          label: columnIn(c, "name", locale),
        }))}
        rows={rows.map((p) => {
          const s = state(p);
          return {
            id: p.id,
            title: p.code,
            detail: [
              p.kind === "PERCENT" ? `${p.value / 100}%` : formatPrice(p.value, locale),
              p.description,
              t("uses", {
                count: p.uses,
                limit: p.usageLimit ?? "∞",
                given: formatPrice(p.given, locale),
              }),
              p.expiresAt ? t("until", { date: formatDate(p.expiresAt, locale) }) : null,
            ]
              .filter(Boolean)
              .join(" · "),
            badge: {
              tone: s === "live" ? "good" : s === "planned" ? "warn" : "neutral",
              text: t(`states.${s}`),
            },
          };
        })}
        values={rows.map((p) => ({
          id: p.id,
          code: p.code,
          description: p.description,
          kind: p.kind,
          percent: p.kind === "PERCENT" ? String(p.value / 100) : "",
          amount: p.kind === "FIXED" ? poundsText(p.value) : "",
          minOrder: poundsText(p.minOrder),
          maxDiscount: poundsText(p.maxDiscount),
          startsAt: utcToCairo(p.startsAt),
          expiresAt: p.expiresAt ? utcToCairo(p.expiresAt) : "",
          usageLimit: p.usageLimit === null ? "" : String(p.usageLimit),
          perUserLimit: p.perUserLimit === null ? "" : String(p.perUserLimit),
          isActive: p.isActive,
          categoryIds: p.categories.map((c) => c.categoryId),
          used: p.uses > 0,
        }))}
      />
    </>
  );
}
