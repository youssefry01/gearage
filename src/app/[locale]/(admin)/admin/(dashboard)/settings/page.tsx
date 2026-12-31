import { getTranslations } from "next-intl/server";
import { adminRoutes } from "@/config/admin-routes";
import { requireStaff } from "@/features/admin/require-staff";
import {
  ContactSettingsForm,
  OrderingForm,
  SearchForm,
  SellerForm,
  TopBarForm,
} from "@/features/admin/store/forms";
import { GiftCardsForm, PaymentsForm } from "@/features/admin/store/sale-forms";
import { ProtectionForm } from "@/features/admin/protection/protection-form";
import { Card, PageHeader } from "@/features/admin/ui/kit";
import { cardPaymentsEnabled } from "@/server/payments";
import { getSettingsAdmin } from "@/server/services/admin-store.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }> };

export default async function SettingsPage({ params }: Props) {
  const { locale } = await requireStaff((await params).locale, "settings", adminRoutes.settings);
  const s = await getSettingsAdmin();
  const t = await getTranslations({ locale, namespace: "Admin.settings" });
  return (
    <>
      <PageHeader title={t("title")} description={t("body")} />
      {s.seller ? null : (
        <p
          role="status"
          className="border-warning text-warning rounded-control border p-3 font-medium"
        >
          {t("sellerMissing")}
        </p>
      )}
      <Card title={t("ordering")}>
        <OrderingForm value={s.ordering} />
      </Card>
      <Card title={t("payments")}>
        <PaymentsForm value={s.payments} cardReady={cardPaymentsEnabled()} />
      </Card>
      <Card title={t("giftcards")}>
        <GiftCardsForm value={s.giftcards} />
      </Card>
      <Card title={t("protection")}>
        <ProtectionForm value={s.protection} />
      </Card>
      <Card title={t("contact")}>
        <ContactSettingsForm value={s.contact} />
      </Card>
      <Card title={t("seller")}>
        <SellerForm value={s.seller} />
      </Card>
      <Card title={t("search")}>
        <SearchForm value={s.search} />
      </Card>
      <Card title={t("topbar")}>
        <TopBarForm value={s.topbar} />
      </Card>
    </>
  );
}
