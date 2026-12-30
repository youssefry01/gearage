import { textIn } from "@/i18n/text";
import { useLocale, useTranslations } from "next-intl";
import { openSection } from "@/components/ui/section-panel";
import { BRAND_LOGOS } from "@/config/brand-logos";
import { categoryHref } from "@/domain/category-tree";
import type { Locale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import type { HomeBrand } from "@/server/services/home.service";

const tile =
  "group rounded-panel bg-card flex h-full min-h-24 flex-col items-center justify-center gap-2.5 px-3 py-5 text-center";

/** The brand's logo in one quiet color, or its initial when no openly licensed logo exists. The name is always beside it. */
function BrandMark({ slug, name }: { slug: string; name: string }) {
  const path = BRAND_LOGOS[slug];
  const tone =
    "text-muted-foreground group-hover:text-foreground duration-base transition-colors size-9";
  return path ? (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`${tone} fill-current`}>
      <path d={path} />
    </svg>
  ) : (
    <span
      aria-hidden="true"
      lang="en"
      className={`${tone} grid place-items-center text-2xl leading-none font-bold`}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

/**
 * Brands that have visible products, most products first. There are no brand pages yet, so each tile opens the top-level
 * category where the brand sells most, filtered to that brand (a normal noindex filter URL, ADR 0016).
 */
export function BrandStrip({ brands }: { brands: readonly HomeBrand[] }) {
  const t = useTranslations("Home");
  const locale = useLocale() as Locale;
  if (brands.length === 0) return null;
  return (
    <section aria-labelledby="brands-title" className={`${openSection} flex flex-col gap-5`}>
      <h2 id="brands-title" className="text-section font-semibold">
        {t("brandsTitle")}
      </h2>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-7">
        {brands.map((b) => {
          const name = textIn(b.name, locale);
          const body = (
            <>
              <BrandMark slug={b.slug} name={b.name.en} />
              <span className="text-small max-w-full truncate font-medium">{name}</span>
              <span className="sr-only">{t("productCount", { count: b.productCount })}</span>
            </>
          );
          return (
            <li key={b.slug} className="min-w-0">
              {b.categoryPath ? (
                <Link
                  href={`${categoryHref(b.categoryPath)}?brand=${encodeURIComponent(b.slug)}`}
                  data-testid="brand-chip"
                  className={`${tile} hover:bg-accent duration-base transition-colors`}
                >
                  {body}
                </Link>
              ) : (
                <span className={tile}>{body}</span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
