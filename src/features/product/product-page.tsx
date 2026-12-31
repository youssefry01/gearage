import { firstIn, textIn } from "@/i18n/text";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { cache } from "react";
import { productHref } from "@/domain/catalog";
import { parsePageParam } from "@/domain/order-view";
import { parseReviewSort } from "@/domain/review";
import { plainText } from "@/domain/text-blocks";
import { permanentRedirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import { routing } from "@/i18n/routing";
import { clip, pageMetadata } from "@/lib/seo";
import { getProductPage, getRenamedSlug } from "@/server/services/product.service";
import { listProductFaq } from "@/server/services/content.service";
import { ProductView } from "./product-view";

type Params = { locale: string; slug: string };
type Query = { rsort?: string | string[]; rpage?: string | string[] };

// `cache` lets generateMetadata and the page share ONE load per request.
const loadProduct = cache(getProductPage);

export async function productMetadata({ locale, slug }: Params): Promise<Metadata> {
  if (!hasLocale(routing.locales, locale)) return {};
  const product = await loadProduct(slug);
  if (!product) return {};
  const l = locale as Locale;
  const title = firstIn([product.seoTitle, product.title], l);
  const rawDescription =
    firstIn([product.seoDescription, product.shortDescription], l) ||
    (product.description ? plainText(textIn(product.description, l)) : undefined);
  const description = rawDescription ? clip(rawDescription) : undefined;
  const meta = pageMetadata(l, { title, description, path: productHref(slug) });
  // Social platforms do not render SVG: use the product image only when it is a raster one, else the brand image.
  const raster = product.images.find((i) => !i.isSvg);
  return {
    title,
    ...meta,
    ...(raster && meta.openGraph
      ? {
          openGraph: {
            ...meta.openGraph,
            images: [{ url: raster.url, alt: textIn(raster.alt, l) }],
          },
          twitter: { card: "summary_large_image", images: [raster.url] },
        }
      : {}),
  };
}

/** `query` holds the order and page of the reviews. */
export async function ProductPage({
  params: { locale, slug },
  query = {},
}: {
  params: Params;
  query?: Query;
}) {
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  if (!hasLocale(routing.locales, locale)) notFound();
  const product = await loadProduct(slug);
  if (!product) {
    const renamed = await getRenamedSlug(slug);
    if (renamed) permanentRedirect({ href: productHref(renamed), locale });
    notFound();
  }
  return (
    <ProductView
      product={product}
      questions={await listProductFaq(product.type === "GIFT_CARD" ? 1 : 0)}
      reviewsQuery={{
        sort: parseReviewSort(first(query.rsort)),
        page: parsePageParam(first(query.rpage)),
      }}
    />
  );
}
