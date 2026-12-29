import type { Metadata } from "next";
import { allCategoryPaths } from "@/domain/category-tree";
import { CategoryPage, categoryMetadata } from "@/features/catalog/category-page";
import { buildAhead } from "@/lib/build-ahead";
import { getCategoryTree } from "@/server/services/category.service";

type Props = { params: Promise<{ locale: string; slug: string[] }> };

/**
 * A category without filters: kept in the cache and renewed every five minutes, or at once after a staff change. With
 * filters the same address is answered by `live/c` (ADR 0058, src/proxy.ts).
 */
export const revalidate = 300;
export const generateStaticParams = () =>
  buildAhead(async () =>
    allCategoryPaths(await getCategoryTree()).map((path) => ({ slug: path.split("/") })),
  );

export const generateMetadata = async ({ params }: Props): Promise<Metadata> =>
  categoryMetadata(await params);

export default async function CategoryRoute({ params }: Props) {
  return <CategoryPage params={await params} />;
}
