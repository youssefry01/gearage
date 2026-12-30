import { columnIn } from "@/i18n/text";
import { ExternalLink } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { buttonStyles } from "@/components/ui/button";
import { adminRoutes } from "@/config/admin-routes";
import { productHref } from "@/domain/catalog";
import { formatPrice } from "@/domain/money";
import { can } from "@/domain/staff";
import { editorProps } from "@/features/admin/catalog/editor-data";
import { ImageManager, ShowcaseManager } from "@/features/admin/catalog/media";
import { ProductEditor } from "@/features/admin/catalog/product-editor";
import { CodesCard } from "@/features/admin/codes/codes-card";
import { requireStaff } from "@/features/admin/require-staff";
import { Card, PageHeader, rowLink } from "@/features/admin/ui/kit";
import { Link } from "@/i18n/navigation";
import { formatDate } from "@/lib/format-datetime";
import { getEditor } from "@/server/services/admin-product.service";
import { publicImageUrl } from "@/server/storage/public-url";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string; id: string }> };

export default async function ProductPage({ params }: Props) {
  const { locale: raw, id } = await params;
  const { locale, role } = await requireStaff(raw, "catalog", adminRoutes.product(id));
  const editor = await getEditor(id);
  if (!editor?.product) notFound();
  const p = editor.product;
  const t = await getTranslations({ locale, namespace: "Admin.product" });
  const nav = await getTranslations({ locale, namespace: "Admin.nav" });
  const title = columnIn(p, "title", locale);
  const bundles = p.usedInBundles.filter((b) => !b.bundle.deletedAt);
  const v = (x: string | null) => x ?? "";
  return (
    <>
      <PageHeader
        title={<bdi>{title}</bdi>}
        description={
          <bdi dir="ltr" translate="no">
            {p.sku}
          </bdi>
        }
        actions={
          <>
            {p.status === "ACTIVE" ? (
              <Link href={productHref(p.slug)} className={buttonStyles({ variant: "ghost" })}>
                <ExternalLink aria-hidden className="size-4" />
                {t("view")}
              </Link>
            ) : null}
            {p.type === "PHYSICAL" ? (
              <Link
                href={adminRoutes.inventoryItem(p.id)}
                className={buttonStyles({ variant: "secondary" })}
              >
                {nav("inventory")}: {p.inventory?.onHand ?? 0}
              </Link>
            ) : null}
          </>
        }
      />
      <ProductEditor key={p.updatedAt.toISOString()} {...editorProps(editor, locale, "PHYSICAL")} />
      {p.type === "GIFT_CARD" && can(role, "codes") ? (
        <CodesCard productId={p.id} locale={locale} />
      ) : null}
      <Card title={t("images")}>
        <ImageManager
          productId={p.id}
          images={p.images.map((i) => ({
            id: i.id,
            url: publicImageUrl(i.storageKey),
            altEn: i.altEn,
            altAr: i.altAr,
            fillsFrame: i.fillsFrame,
            credit: i.credit ?? "",
            sourceUrl: i.sourceUrl ?? "",
            license: i.license ?? "",
            licenseUrl: i.licenseUrl ?? "",
          }))}
        />
      </Card>
      <Card title={t("showcase")}>
        <p className="text-small text-muted-foreground">{t("showcaseHint")}</p>
        <ShowcaseManager
          productId={p.id}
          blocks={p.showcaseBlocks.map((b) => ({
            id: b.id,
            type: b.type,
            imageUrl: b.imageKey ? publicImageUrl(b.imageKey) : null,
            values: {
              imageKey: v(b.imageKey),
              imageAltEn: v(b.imageAltEn),
              imageAltAr: v(b.imageAltAr),
              titleEn: v(b.titleEn),
              titleAr: v(b.titleAr),
              bodyEn: v(b.bodyEn),
              bodyAr: v(b.bodyAr),
              captionEn: v(b.captionEn),
              captionAr: v(b.captionAr),
              videoUrl: v(b.videoUrl),
              credit: v(b.credit),
              licenseNote: v(b.licenseNote),
            },
          }))}
        />
      </Card>
      <div className="grid gap-6 md:grid-cols-2">
        <Card title={t("priceHistory")}>
          <ul className="text-small flex flex-col gap-1.5">
            {p.priceHistory.map((h) => (
              <li key={h.id} className="flex justify-between gap-3">
                <span className="text-muted-foreground">{formatDate(h.changedAt, locale)}</span>
                <span className="tabular-nums">
                  {h.price === null ? "–" : formatPrice(h.price, locale)}
                  {h.compareAtPrice ? (
                    <s className="text-muted-foreground ms-2">
                      {formatPrice(h.compareAtPrice, locale)}
                    </s>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </Card>
        {bundles.length > 0 ? (
          <Card title={t("inBundles")}>
            <ul>
              {bundles.map(({ bundle: b }) => (
                <li key={b.id}>
                  <Link href={adminRoutes.product(b.id)} className={rowLink}>
                    <bdi>{columnIn(b, "title", locale)}</bdi>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}
      </div>
    </>
  );
}
