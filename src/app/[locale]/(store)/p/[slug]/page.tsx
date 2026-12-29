import type { Metadata } from "next";
import { ProductPage, productMetadata } from "@/features/product/product-page";
import { buildAhead } from "@/lib/build-ahead";
import { listSitemapProducts } from "@/server/services/product.service";

type Props = { params: Promise<{ locale: string; slug: string }> };

/**
 * Kept in the cache and renewed every five minutes, or at once after a staff change. The cart and the checkout always read
 * price and stock fresh, so a page that is a little old never sells something that is gone (ADR 0058).
 */
export const revalidate = 300;
export const generateStaticParams = () =>
  buildAhead(async () => (await listSitemapProducts()).map(({ slug }) => ({ slug })));

export const generateMetadata = async ({ params }: Props): Promise<Metadata> =>
  productMetadata(await params);

export default async function ProductRoute({ params }: Props) {
  return <ProductPage params={await params} />;
}
