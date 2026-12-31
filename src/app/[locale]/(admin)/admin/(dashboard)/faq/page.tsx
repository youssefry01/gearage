import { columnIn } from "@/i18n/text";
import { getTranslations } from "next-intl/server";
import { adminRoutes } from "@/config/admin-routes";
import { requireStaff } from "@/features/admin/require-staff";
import { FaqManager } from "@/features/admin/store/managers";
import { PageHeader } from "@/features/admin/ui/kit";
import { listFaq } from "@/server/services/content.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }> };

export default async function FaqPage({ params }: Props) {
  const { locale } = await requireStaff((await params).locale, "content", adminRoutes.faq);
  const list = await listFaq();
  const t = await getTranslations({ locale, namespace: "Admin.faq" });
  const c = await getTranslations({ locale, namespace: "Admin.common" });
  return (
    <>
      <PageHeader title={t("title")} description={t("body")} />
      <FaqManager
        rows={list.map((f) => ({
          id: f.id,
          title: columnIn(f, "question", locale),
          detail: f.showOnProducts
            ? `${t(`topics.${f.topic}`)} · ${t("onProductPages")}`
            : t(`topics.${f.topic}`),
          badge: f.isActive ? undefined : { tone: "neutral", text: c("hidden") },
        }))}
        values={list.map((f) => ({ ...f, sortOrder: String(f.sortOrder) }))}
      />
    </>
  );
}
