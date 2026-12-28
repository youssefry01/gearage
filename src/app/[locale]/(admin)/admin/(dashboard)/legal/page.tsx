import { getTranslations } from "next-intl/server";
import { adminRoutes } from "@/config/admin-routes";
import { requireStaff } from "@/features/admin/require-staff";
import { LEGAL_TYPES } from "@/domain/store-content";
import { Badge, PageHeader } from "@/features/admin/ui/kit";
import { Link } from "@/i18n/navigation";
import { formatDate } from "@/lib/format-datetime";
import { listLegalAdmin } from "@/server/services/legal.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }> };

export default async function LegalPage({ params }: Props) {
  const { locale } = await requireStaff((await params).locale, "legal", adminRoutes.legal);
  const rows = await listLegalAdmin();
  const now = new Date();
  const t = await getTranslations({ locale, namespace: "Admin.legal" });
  return (
    <>
      <PageHeader title={t("title")} description={t("body")} />
      <ul className="grid gap-4 md:grid-cols-2">
        {LEGAL_TYPES.map((type) => {
          const live = rows.find(
            (r) => r.type === type && r.status === "PUBLISHED" && r.effectiveAt! <= now,
          );
          const next = rows.find(
            (r) => r.type === type && r.status === "PUBLISHED" && r.effectiveAt! > now,
          );
          return (
            <li key={type}>
              <Link
                href={adminRoutes.legalDocument(type)}
                className="border-border bg-card hover:border-primary rounded-panel flex h-full flex-col gap-2 border p-5 transition-colors"
                data-testid={`legal-${type}`}
              >
                <span className="text-lg font-semibold">{t(`types.${type}`)}</span>
                <span className="flex flex-wrap gap-2">
                  {live ? (
                    <Badge tone="good">{t("live", { version: live.version! })}</Badge>
                  ) : (
                    <Badge tone="warn">{t("builtIn")}</Badge>
                  )}
                  {next ? (
                    <Badge tone="brand">
                      {t("planned", {
                        version: next.version!,
                        date: formatDate(next.effectiveAt!, locale),
                      })}
                    </Badge>
                  ) : null}
                  {rows.some((r) => r.type === type && r.status === "DRAFT") ? (
                    <Badge>{t("draft")}</Badge>
                  ) : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
