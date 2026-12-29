import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { SECTION_LOOK, type SectionLook } from "@/components/ui/section-panel";
import { Link } from "@/i18n/navigation";
import type { ProductCardData } from "@/server/services/listing.service";
import { ProductCard } from "@/features/catalog/product-card";
import { RailScroller } from "./rail-scroller";

/**
 * A titled row of product cards: swipeable and scroll-snapped, bleeding to the screen edges below `lg` and four or five cards wide
 * with paging buttons above it. The scroll is inside the list, so the page itself never scrolls sideways.
 * Renders nothing when there is nothing to show: a shelf with a heading and no products is worse than no shelf.
 */
export function ProductRail({
  id,
  title,
  lead,
  products,
  viewAllHref,
  action,
  look = "open",
}: {
  id: string;
  title: string;
  lead: string;
  products: readonly ProductCardData[];
  /** Where "View all" goes (the results page, filtered and sorted like this rail). */
  viewAllHref?: string;
  /** Extra control beside the title (the recently viewed shelf puts \"Clear history\" here). */
  action?: React.ReactNode;
  look?: SectionLook;
}) {
  const t = useTranslations("Home");
  if (products.length === 0) return null;
  const headingId = `${id}-title`;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={`${SECTION_LOOK[look]} flex scroll-mt-24 flex-col gap-5`}
    >
      <div className="flex items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 id={headingId} className="text-section font-semibold">
            {title}
          </h2>
          <p className="text-small text-muted-foreground">{lead}</p>
        </div>
        {viewAllHref ? (
          <Link
            href={viewAllHref}
            aria-label={t("viewAllFor", { title })}
            className="text-small text-muted-foreground hover:text-foreground group inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 font-medium"
          >
            {t("viewAll")}
            <ArrowRight
              aria-hidden
              className="duration-base size-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
            />
          </Link>
        ) : null}
        {action}
      </div>
      <RailScroller title={title}>
        {products.map((p) => (
          <li
            key={p.id}
            className="w-[46%] max-w-64 min-w-40 shrink-0 snap-start sm:w-[30%] lg:w-[calc((100%-3.75rem)/4)] lg:max-w-none lg:min-w-0 xl:w-[calc((100%-5rem)/5)]"
          >
            <ProductCard product={p} />
          </li>
        ))}
      </RailScroller>
    </section>
  );
}
