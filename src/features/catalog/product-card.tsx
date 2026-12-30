import { textIn, intlTag } from "@/i18n/text";
import { ImageOff } from "lucide-react";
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
  new Intl.NumberFormat(intlTag(locale), {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  }).format(n);

const IMAGE_SIZES =
  "(min-width: 1280px) 15rem, (min-width: 1024px) 24vw, (min-width: 768px) 30vw, 48vw";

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
  const title = textIn(product.title, locale);
  const savings = cardSavings(product);
  const level = stockLevel(product.available, product.lowStockThreshold, product.ordersPaused);
  const buyable = level === "low" || level === "in";
  const isBundle = product.type === "BUNDLE";
  const money = (amount: number) => formatPrice(amount, locale);
  const compareItem = showCompare ? toCompareItem(product) : null;

  return (
    <article className="group relative flex h-full flex-col gap-3" data-testid="product-card">
      <div className="bg-card rounded-panel picture-frame relative aspect-square overflow-hidden">
        {product.partImages.length > 0 ? (
          <PartPictures
            urls={product.partImages}
            label={t("partPictures", { title })}
            sizes="(min-width: 768px) 14vw, 24vw"
            className={buyable ? "" : "opacity-60"}
          />
        ) : product.image ? (
          <Image
            src={product.image.url}
            alt={textIn(product.image.alt, locale)}
            fill
            sizes={IMAGE_SIZES}
            priority={priority}
            // Seed placeholders are local SVGs, which the optimizer does not process. Real raster images are optimized.
            unoptimized={product.image.url.endsWith(".svg")}
            className={`product-picture object-contain p-5 transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${buyable ? "" : "opacity-60"}`}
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
        <div className="absolute start-2.5 top-2.5 flex flex-col items-start gap-1.5">
          {savings?.kind === "compare-at" ? (
            <span className="bg-tag text-tag-foreground rounded-full px-2.5 py-0.5 text-xs font-semibold">
              {t("percentOff", { percent: savings.percent })}
            </span>
          ) : null}
          {isBundle ? (
            <span className="bg-secondary text-secondary-foreground rounded-full px-2.5 py-0.5 text-xs font-medium">
              {t("bundle")}
            </span>
          ) : null}
        </div>
        {showWishlist ? <WishlistButton productId={product.id} title={title} /> : null}
      </div>

      <div className="flex flex-1 flex-col gap-1">
        {product.brand ? (
          <p className="text-muted-foreground truncate text-xs">
            {textIn(product.brand.name, locale)}
          </p>
        ) : null}
        <h3 className="text-small font-medium">
          <Link
            href={productHref(product.slug)}
            className="rounded-control focus-visible:after:rounded-panel flex min-h-11 items-start after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4"
          >
            {/* The link box is at least 44px tall even for a one-line title (wide cards); the clamp is inside it. */}
            <span
              // The name of a gift card ends with its region, which must never be cut off.
              className={`${product.type === "GIFT_CARD" ? "line-clamp-4" : "line-clamp-2"} break-words underline-offset-4 group-hover:underline`}
            >
              {title}
            </span>
          </Link>
        </h3>
        {isBundle ? (
          <p className="text-muted-foreground text-xs">
            {t("parts", { count: product.componentCount })}
          </p>
        ) : null}
        {product.rating ? (
          <p className="flex items-center gap-1.5 text-xs" data-testid="card-rating">
            <span className="sr-only">
              {t("ratingLabel", {
                rating: ratingNumber(product.rating.average, locale),
                count: product.rating.count,
              })}
            </span>
            <span aria-hidden="true" className="flex items-center gap-1.5">
              <Stars value={product.rating.average} className="size-3.5" />
              <span className="font-medium">{ratingNumber(product.rating.average, locale)}</span>
              <span className="text-muted-foreground">
                ({ratingNumber(product.rating.count, locale)})
              </span>
            </span>
          </p>
        ) : null}

        <div className="mt-auto flex flex-col gap-3 pt-1">
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="sr-only">{t("currentPrice")}</span>
              <bdi className="text-heading font-semibold">{money(product.effectivePrice)}</bdi>
              {savings?.kind === "compare-at" && product.compareAtPrice !== null ? (
                <span className="text-muted-foreground text-xs line-through">
                  <span className="sr-only">
                    {t("wasPrice", { price: money(product.compareAtPrice) })}
                  </span>
                  <bdi aria-hidden="true">{money(product.compareAtPrice)}</bdi>
                </span>
              ) : null}
            </p>
            {savings?.kind === "bundle" ? (
              <p className="text-success text-xs font-medium">
                {t("youSave", { amount: money(savings.amount) })}{" "}
                <span className="text-muted-foreground font-normal">{t("vsParts")}</span>
              </p>
            ) : null}
            {level === "paused" ? (
              <p className="text-muted-foreground text-xs font-medium">{t("ordersPaused")}</p>
            ) : level === "out" ? (
              <p className="text-danger text-xs font-medium">{t("outOfStock")}</p>
            ) : level === "low" ? (
              <p className="text-warning text-xs font-medium">
                {t("lowStock", { count: product.available ?? 0 })}
              </p>
            ) : product.available !== null ? (
              <p className="text-muted-foreground text-xs">{t("inStock")}</p>
            ) : null}
          </div>
          <QuickAdd
            productId={product.id}
            title={title}
            image={product.image?.url ?? null}
            price={product.effectivePrice}
            available={product.available}
          />
        </div>
        {compareItem ? <CompareToggle item={compareItem} quiet /> : null}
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
    <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(13rem,1fr))]">
      {products.map((p, i) => (
        <li key={p.id} className="min-w-0">
          <ProductCard product={p} priority={i < eager} showCompare />
        </li>
      ))}
    </ul>
  );
}
