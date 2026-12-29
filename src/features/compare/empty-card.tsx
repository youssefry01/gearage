import { Scale } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { routes } from "@/config/routes";
import { COMPARE_MAX } from "@/domain/compare";
import { Link } from "@/i18n/navigation";

/** "Nothing to compare yet": how to start a comparison. Shared by the server page and the client redirect helper. */
export function CompareEmptyCard() {
  const t = useTranslations("Compare");
  return (
    <EmptyState
      icon={Scale}
      title={t("emptyTitle")}
      body={t("emptyBody", { max: COMPARE_MAX })}
      testId="compare-empty"
    >
      <Link href={routes.search} className={buttonStyles()}>
        {t("emptyCta")}
      </Link>
    </EmptyState>
  );
}
