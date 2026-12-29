import { CircleAlert, CircleCheck, CircleX, ImageOff } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { cardSavings } from "@/domain/listing";
import { formatPrice } from "@/domain/money";
import { stockLevel } from "@/domain/stock";
import type { Locale } from "@/i18n/locales";
import { productHref } from "@/domain/catalog";
import { Link } from "@/i18n/navigation";
import { Stars } from "@/features/reviews/stars";
import { QuickAdd } from "@/features/cart/quick-add";
import { CompareToggle } from "@/features/compare/compare-toggle";
import { WishlistButton } from "@/features/wishlist/wishlist-button";
import { toCompareItem } from "@/features/compare/item";
import { PartPictures } from "./part-pictures";
import type { ProductCardData } from "@/server/services/listing.service";

/** Storefront URL of a product. */
export { productHref };

/** Western digits in English, Arabic-Indic in Arabic: the same formatting the product page's rating line uses. */
const ratingNumber = (n: number, locale: Locale) =>
  new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  }).format(n);

const IMAGE_SIZES =
  "(min-width: 1280px) 22vw, (min-width: 1024px) 24vw, (min-width: 768px) 30vw, 48vw";

/**
 * One product in a listing. A single link (the title) is stretched over the whole card; the heart, "Add to cart" and
 * "Compare" sit above it, so nothing interactive is nested. Everything shown comes from the database row: the compare-at
 * price and "you save" are only displayed when they are real numbers on the product, never invented.
 */
export function ProductCard({
  product,
  priority = false,
  showCompare = false,
  showWishlist = true,
}: {
  product: ProductCardData;
  priority?: boolean;
  /** Offer the "Compare" checkbox (listings, search and related products; not the home shelves). */
  showCompare?: boolean;
  /** The heart that saves the product to the wishlist (hidden on the wishlist page itself, which has "Remove"). */
  showWishlist?: boolean;
}) {
  const t = useTranslations("ProductCard");
  const locale = useLocale() as Locale;
  const title = product.title[locale];
  const savings = cardSavings(product);
  const level = stockLevel(product.available, product.lowStockThreshold);
  const isBundle = product.type === "BUNDLE";
  const money = (amount: number) => formatPrice(amount, locale);
  const compareItem = showCompare ? toCompareItem(product) : null;

  return (
    <article
      className="group border-border bg-card text-card-foreground rounded-panel duration-fast hover:border-primary focus-within:border-primary relative flex h-full flex-col overflow-hidden border transition-colors"
      data-testid="product-card"
    >
      <div className="bg-muted relative aspect-square">
        {product.partImages.length > 0 ? (
          <PartPictures
            urls={product.partImages}
            label={t("partPictures", { title })}
            sizes="(min-width: 768px) 14vw, 24vw"
            className={level === "out" ? "opacity-60" : ""}
          />
        ) : product.image ? (
          <Image
            src={product.image.url}
            alt={product.image.alt[locale]}
            fill
            sizes={IMAGE_SIZES}
            priority={priority}
            // Seed placeholders are local SVGs, which the optimizer does not process. Real raster images are optimized.
            unoptimized={product.image.url.endsWith(".svg")}
            className={`duration-base product-picture object-contain p-3 transition-transform group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${level === "out" ? "opacity-60" : ""}`}
          />
        ) : (
          <div
            role="img"
            aria-label={t("noImage")}
            className="text-muted-foreground flex size-full items-center justify-center"
          >
            <ImageOff aria-hidden="true" className="size-8" />
          </div>
        )}
        {savings?.kind === "compare-at" ? (
          <span className="rounded-control bg-primary text-small text-primary-foreground absolute start-2 top-2 px-2 py-1 font-semibold">
            {t("percentOff", { percent: savings.percent })}
          </span>
        ) : null}
        {showWishlist ? <WishlistButton productId={product.id} title={title} /> : null}
        {isBundle ? (
          <span className="rounded-control bg-secondary text-small text-secondary-foreground border-input absolute end-2 top-2 border px-2 py-1 font-semibold">
            {t("bundle")}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3">
        {product.brand ? (
          <p className="text-small text-muted-foreground truncate">{product.brand.name[locale]}</p>
        ) : null}
        <h3 className="font-medium">
          <Link
            href={productHref(product.slug)}
            className="rounded-control flex min-h-11 items-center after:absolute after:inset-0 focus-visible:outline-none"
          >
            {/* The link box is at least 44px tall even for a one-line title (wide cards); the clamp is inside it. */}
            <span className="line-clamp-3 break-words">{title}</span>
          </Link>
        </h3>
        {isBundle ? (
          <p className="text-small text-muted-foreground">
            {t("parts", { count: product.componentCount })}
          </p>
        ) : null}
        {product.rating ? (
          <p className="text-small flex items-center gap-2" data-testid="card-rating">
            <span className="sr-only">
              {t("ratingLabel", {
                rating: ratingNumber(product.rating.average, locale),
                count: product.rating.count,
              })}
            </span>
            <span aria-hidden="true" className="flex items-center gap-2">
              <Stars value={product.rating.average} tone="link" className="size-3.5" />
              <span className="font-semibold">{ratingNumber(product.rating.average, locale)}</span>
              <span className="text-muted-foreground">
                ({ratingNumber(product.rating.count, locale)})
              </span>
            </span>
          </p>
        ) : null}

        <div className="mt-auto flex flex-col gap-1 pt-2">
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="sr-only">{t("currentPrice")}</span>
            <bdi className="text-heading font-bold">{money(product.effectivePrice)}</bdi>
            {savings?.kind === "compare-at" && product.compareAtPrice !== null ? (
              <span className="text-small text-muted-foreground line-through">
                <span className="sr-only">
                  {t("wasPrice", { price: money(product.compareAtPrice) })}
                </span>
                <bdi aria-hidden="true">{money(product.compareAtPrice)}</bdi>
              </span>
            ) : null}
          </p>
          {savings?.kind === "bundle" ? (
            <p className="text-small text-success font-medium">
              {t("youSave", { amount: money(savings.amount) })}{" "}
              <span className="text-muted-foreground font-normal">{t("vsParts")}</span>
            </p>
          ) : null}
          {level === "out" ? (
            <p className="text-small text-danger inline-flex items-center gap-1 font-medium">
              <CircleX aria-hidden="true" className="size-4 shrink-0" />
              {t("outOfStock")}
            </p>
          ) : level === "low" ? (
            <p className="text-small text-warning inline-flex items-center gap-1 font-medium">
              <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
              {t("lowStock", { count: product.available ?? 0 })}
            </p>
          ) : product.available !== null ? (
            <p className="text-small text-success inline-flex items-center gap-1 font-medium">
              <CircleCheck aria-hidden="true" className="size-4 shrink-0" />
              {t("inStock")}
            </p>
          ) : null}
        </div>
        <QuickAdd
          productId={product.id}
          title={title}
          image={product.image?.url ?? null}
          price={product.effectivePrice}
          available={product.available}
        />
        {compareItem ? <CompareToggle item={compareItem} /> : null}
      </div>
    </article>
  );
}

export function ProductGrid({
  products,
  eager = 4,
}: {
  products: readonly ProductCardData[];
  eager?: number;
}) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
      {products.map((p, i) => (
        <li key={p.id} className="min-w-0">
          <ProductCard product={p} priority={i < eager} showCompare />
        </li>
      ))}
    </ul>
  );
}
