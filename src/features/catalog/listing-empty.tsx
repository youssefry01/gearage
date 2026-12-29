import { SearchX } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Link } from "@/i18n/navigation";

/** Zero results with the current filters. Offers the way out: clear them (the category itself is never empty here). */
export function ListingEmpty({ clearHref }: { clearHref: string }) {
  const t = useTranslations("Listing");
  return (
    <EmptyState icon={SearchX} title={t("noResultsTitle")} body={t("noResultsBody")} role="status">
      <Link href={clearHref} className={buttonStyles()}>
        {t("clearFilters")}
      </Link>
    </EmptyState>
  );
}
