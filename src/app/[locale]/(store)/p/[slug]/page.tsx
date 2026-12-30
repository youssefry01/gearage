import type { Metadata } from "next";
import { ProductPage, productMetadata } from "@/features/product/product-page";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ rsort?: string | string[]; rpage?: string | string[] }>;
};

// Dynamic like the listings: the order and page of the reviews live in the query string.
export const generateMetadata = async ({ params }: Props): Promise<Metadata> =>
  productMetadata(await params);

export default async function ProductRoute({ params, searchParams }: Props) {
  return <ProductPage params={await params} query={await searchParams} />;
}
