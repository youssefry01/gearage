import type { Metadata } from "next";
import { CategoryPage, categoryMetadata } from "@/features/catalog/category-page";

type Props = {
  params: Promise<{ locale: string; slug: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Dynamic on purpose: the filters live in the query string (ADR 0016).
export const generateMetadata = async ({ params, searchParams }: Props): Promise<Metadata> =>
  categoryMetadata(await params, await searchParams);

export default async function CategoryRoute({ params, searchParams }: Props) {
  return <CategoryPage params={await params} query={await searchParams} />;
}
