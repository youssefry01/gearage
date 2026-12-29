import type { Metadata } from "next";
import { ProductPage, productMetadata } from "@/features/product/product-page";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ rsort?: string | string[]; rpage?: string | string[] }>;
};

/** A product page with its reviews in another order or on another page. Shoppers see the address without `live`. */
export const generateMetadata = async ({ params }: Props): Promise<Metadata> =>
  productMetadata(await params);

export default async function LiveProductRoute({ params, searchParams }: Props) {
  return <ProductPage params={await params} query={await searchParams} />;
}
