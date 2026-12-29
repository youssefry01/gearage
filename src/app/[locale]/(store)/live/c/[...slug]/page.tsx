import type { Metadata } from "next";
import { CategoryPage, categoryMetadata } from "@/features/catalog/category-page";

type Props = {
  params: Promise<{ locale: string; slug: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** A category with filters, a sort or a page number (ADR 0016). Shoppers see the address without `live`. */
export const generateMetadata = async ({ params, searchParams }: Props): Promise<Metadata> =>
  categoryMetadata(await params, await searchParams);

export default async function LiveCategoryRoute({ params, searchParams }: Props) {
  return <CategoryPage params={await params} query={await searchParams} />;
}
