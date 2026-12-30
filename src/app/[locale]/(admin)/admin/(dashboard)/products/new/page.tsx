import { getTranslations } from "next-intl/server";
import { adminRoutes } from "@/config/admin-routes";
import { editorProps } from "@/features/admin/catalog/editor-data";
import { ProductEditor } from "@/features/admin/catalog/product-editor";
import { requireStaff } from "@/features/admin/require-staff";
import { PageHeader } from "@/features/admin/ui/kit";
import type { RawQuery } from "@/server/services/admin-order.service";
import { getEditor } from "@/server/services/admin-product.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<RawQuery> };

const TITLE = {
  PHYSICAL: "newProduct",
  BUNDLE: "newBundle",
  GIFT_CARD: "newGift",
} as const;

export default async function NewProductPage({ params, searchParams }: Props) {
  const { locale } = await requireStaff((await params).locale, "catalog", adminRoutes.productNew);
  const asked = (await searchParams).type;
  const type = asked === "bundle" ? "BUNDLE" : asked === "gift" ? "GIFT_CARD" : "PHYSICAL";
  const editor = await getEditor(null);
  const t = await getTranslations({ locale, namespace: "Admin.products" });
  return (
    <>
      <PageHeader
        title={t(TITLE[type])}
        description={t(type === "GIFT_CARD" ? "newGiftHint" : "newHint")}
      />
      <ProductEditor {...editorProps(editor!, locale, type)} />
    </>
  );
}
