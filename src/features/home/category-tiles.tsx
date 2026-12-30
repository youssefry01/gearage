import { textIn } from "@/i18n/text";
import {
  Box,
  Cable,
  Gift,
  CircuitBoard,
  Headphones,
  Keyboard,
  Laptop,
  Monitor,
  PcCase,
  Router,
  type LucideIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { openSection } from "@/components/ui/section-panel";
import Image from "next/image";
import { categoryHref } from "@/domain/category-tree";
import { isDrawn } from "@/domain/home";
import type { Locale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import type { HomeCategory } from "@/server/services/home.service";

/** Line icons for the store's own top categories. A category staff add gets the picture they upload, or a plain box. */
const ICONS: Readonly<Record<string, LucideIcon>> = {
  components: CircuitBoard,
  "pc-bundles": PcCase,
  laptops: Laptop,
  monitors: Monitor,
  peripherals: Keyboard,
  networking: Router,
  "audio-streaming": Headphones,
  accessories: Cable,
  "gift-cards": Gift,
};

/**
 * Top-level categories from the storefront tree (so an inactive or empty category never gets a tile). The whole tile
 * is the link, which keeps the touch target large; its picture is decorative because the name sits right under it.
 */
export function CategoryTiles({ categories }: { categories: readonly HomeCategory[] }) {
  const t = useTranslations("Home");
  const locale = useLocale() as Locale;
  if (categories.length === 0) return null;
  // Full rows for any usual number of departments: no tile stands alone on a line of its own.
  const tablet = categories.length % 4 === 0 ? "sm:grid-cols-4" : "sm:grid-cols-3";
  const desktop =
    categories.length <= 10
      ? "xl:auto-cols-[minmax(0,1fr)] xl:grid-flow-col xl:grid-cols-none"
      : "xl:grid-cols-8";
  return (
    <section
      id="categories"
      aria-labelledby="categories-title"
      className={`${openSection} flex flex-col gap-5`}
    >
      <h2 id="categories-title" className="text-section font-semibold">
        {t("categoriesTitle")}
      </h2>
      <ul className={`grid grid-cols-2 gap-2 sm:gap-3 ${tablet} ${desktop}`}>
        {categories.map((c) => {
          const Icon = ICONS[c.slug] ?? Box;
          return (
            <li key={c.path} className="min-w-0 max-sm:last:odd:col-span-2">
              <Link
                href={categoryHref(c.path)}
                data-testid="category-tile"
                className="group bg-card hover:bg-accent rounded-panel duration-base flex h-full flex-col items-center gap-3 px-1.5 py-6 text-center transition-colors"
              >
                {c.image && !isDrawn(c.image) ? (
                  <span className="relative block size-12">
                    <Image src={c.image} alt="" fill sizes="48px" className="object-contain" />
                  </span>
                ) : (
                  <Icon
                    aria-hidden
                    strokeWidth={1.25}
                    className="duration-base size-9 transition-transform group-hover:-translate-y-0.5 motion-reduce:transition-none"
                  />
                )}
                <span className="flex max-w-full flex-col">
                  <span className="text-small font-medium">{textIn(c.name, locale)}</span>
                  <span className="text-muted-foreground text-xs">
                    {t("productCount", { count: c.productCount })}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
