import { Info } from "lucide-react";
import { useTranslations } from "next-intl";
import { isDemoCatalog } from "@/lib/demo-catalog";

/**
 * Honesty banner: while the catalog is the illustrative seed, no price, discount, stock level or specification on the
 * page may read as a fact. Switched off only by setting CATALOG_DEMO_NOTICE=false at launch (HANDOFF launch checklist).
 */
export function DemoNotice() {
  const t = useTranslations("Listing");
  if (!isDemoCatalog()) return null;
  return (
    <p className="text-muted-foreground flex items-start gap-1.5 text-xs">
      <Info aria-hidden="true" className="mt-px size-3.5 shrink-0" />
      <span>{t("demoNotice")}</span>
    </p>
  );
}
