import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { cache } from "react";
import { productHref } from "@/domain/catalog";
import { parsePageParam } from "@/domain/order-view";
import { parseReviewSort } from "@/domain/review";
import { plainText } from "@/domain/text-blocks";
import { ProductView } from "@/features/product/product-view";
import { permanentRedirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import { routing } from "@/i18n/routing";
import { clip, pageMetadata } from "@/lib/seo";
import { getProductPage, getRenamedSlug } from "@/server/services/product.service";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ rsort?: string | string[]; rpage?: string | string[] }>;
};

// Dynamic like the listings: stock and price are read per request (a handful of indexed statements, ADR 0017).
// `cache` lets generateMetadata and the page share ONE load per request.
const loadProduct = cache(getProductPage);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const product = await loadProduct(slug);
  if (!product) return {};
  const l = locale as Locale;
  const title = product.seoTitle?.[l] ?? product.title[l];
  const rawDescription =
    product.seoDescription?.[l] ??
    product.shortDescription?.[l] ??
    (product.description ? plainText(product.description[l]) : undefined);
  const description = rawDescription ? clip(rawDescription) : undefined;
  const meta = pageMetadata(l, { title, description, path: productHref(slug) });
  // Social platforms do not render SVG: use the product image only when it is a raster one, else the brand image.
  const raster = product.images.find((i) => !i.isSvg);
  return {
    title,
    ...meta,
    ...(raster && meta.openGraph
      ? {
          openGraph: { ...meta.openGraph, images: [{ url: raster.url, alt: raster.alt[l] }] },
          twitter: { card: "summary_large_image", images: [raster.url] },
        }
      : {}),
  };
}

export default async function ProductRoute({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  const query = await searchParams;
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
      reviewsQuery={{
        sort: parseReviewSort(first(query.rsort)),
        page: parsePageParam(first(query.rpage)),
      }}
    />
  );
}
