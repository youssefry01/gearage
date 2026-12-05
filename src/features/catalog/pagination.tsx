import { type ListingFilters, listingQuery, withPage } from "@/domain/listing";
import { PageLinks } from "@/components/layout/page-links";

/**
 * Classic numbered pagination. Every page is a plain, crawlable link (`?page=N`); page 1 is the clean URL.
 * On filtered/sorted sets (noindex) the links carry rel="nofollow" so crawlers do not wander the facet space.
 */
export function Pagination({
  basePath,
  filters,
  pages,
  nofollow,
}: {
  basePath: string;
  filters: ListingFilters;
  pages: number;
  nofollow: boolean;
}) {
  return (
    <PageLinks
      page={filters.page}
      pages={pages}
      nofollow={nofollow}
      href={(page) => `${basePath}${listingQuery(withPage(filters, page))}`}
    />
  );
}
