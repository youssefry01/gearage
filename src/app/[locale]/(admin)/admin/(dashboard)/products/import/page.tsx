import { getTranslations } from "next-intl/server";
import { buttonStyles } from "@/components/ui/button";
import { adminRoutes } from "@/config/admin-routes";
import { PRODUCT_CSV_COLUMNS } from "@/domain/product-admin";
import { ImportForm } from "@/features/admin/catalog/import-form";
import { requireStaff } from "@/features/admin/require-staff";
import { Card, PageHeader } from "@/features/admin/ui/kit";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }> };

export default async function ImportPage({ params }: Props) {
  const { locale } = await requireStaff(
    (await params).locale,
    "catalog.import",
    adminRoutes.productImport,
  );
  const t = await getTranslations({ locale, namespace: "Admin.import" });
  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("body")}
        actions={
          <a
            href="/api/admin/products.csv"
            download
            className={buttonStyles({ variant: "secondary" })}
          >
            {t("download")}
          </a>
        }
      />
      <Card>
        <ImportForm />
      </Card>
      <Card title={t("columns")}>
        <p className="text-small text-muted-foreground">{t("columnsBody")}</p>
        <p
          dir="ltr"
          translate="no"
          className="bg-muted rounded-control text-small p-3 font-mono break-words"
        >
          {PRODUCT_CSV_COLUMNS.join(", ")}
        </p>
      </Card>
    </>
  );
}
