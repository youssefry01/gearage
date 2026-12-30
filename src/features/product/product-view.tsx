import { textIn } from "@/i18n/text";
import { Wrench } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { buttonStyles } from "@/components/ui/button";
import { lookOf, SECTION_LOOK } from "@/components/ui/section-panel";
import { routes } from "@/config/routes";
import { categoryHref } from "@/domain/category-tree";
import { productHref } from "@/domain/catalog";
import { formatPrice } from "@/domain/money";
import { RETURN_WINDOW_DAYS } from "@/domain/returns";
import { buildQueryOf } from "@/domain/pc-build";
import { plainText } from "@/domain/text-blocks";
import { DemoNotice } from "@/features/catalog/demo-notice";
import { PartPictures } from "@/features/catalog/part-pictures";
import { ProductGrid } from "@/features/catalog/product-card";
import { CompareToggle } from "@/features/compare/compare-toggle";
import { StockAlertButton } from "@/features/wishlist/stock-alert-button";
import { WishlistButton } from "@/features/wishlist/wishlist-button";
import { toCompareItem } from "@/features/compare/item";
import { RecentlyViewed } from "@/features/recently-viewed/recently-viewed";
import { RecordView } from "@/features/recently-viewed/record-view";
import type { Locale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import { isDemoCatalog } from "@/lib/demo-catalog";
import { aggregateRatingForJsonLd, type ReviewSort } from "@/domain/review";
import { productJsonLd, serializeJsonLd } from "@/lib/json-ld";
import { siteUrl } from "@/lib/site-url";
import type { ProductPage } from "@/server/services/product.service";
import type { PublicQuestion } from "@/domain/questions";
import { QuestionsSection } from "@/features/questions/questions-section";
import { RatingLine } from "@/features/reviews/rating-summary";
import { ReviewsSection } from "@/features/reviews/reviews-section";
import { AddToCart } from "./add-to-cart";
import { BundleSection } from "./bundle-section";
import { Description } from "./description";
import { ProductGallery } from "./gallery";
import { ProductTabs, type ProductTab } from "./product-tabs";
import { GiftPicker } from "@/features/gift-cards/gift-picker";
import { GiftYieldBox } from "@/features/gift-cards/gift-yield";
import { CodeTerms } from "@/features/gift-cards/code-terms";
import { ProductTopics } from "./product-topics";
import { Showcase } from "./showcase";
import { GeneralFacts, SpecsTable } from "./specs-table";
import { StockStatus } from "./stock-status";

const absolute = (origin: string, url: string) =>
  /^https?:\/\//.test(url) ? url : `${origin}${url}`;

export function ProductView({
  product,
  questions,
  reviewsQuery,
}: {
  product: ProductPage;
  questions: readonly PublicQuestion[];
  reviewsQuery: { sort: ReviewSort; page: number };
}) {
  const t = useTranslations("Product");
  const card = useTranslations("ProductCard");
  const crumbsT = useTranslations("Breadcrumb");
  const locale = useLocale() as Locale;
  const money = (n: number) => formatPrice(n, locale);
  const isBundle = product.type === "BUNDLE";
  const isGift = product.type === "GIFT_CARD";
  const title = textIn(product.title, locale);
  const origin = siteUrl().origin;
  const path = productHref(product.slug);
  // The same part, or every part of the bundle, already chosen in the PC Builder.
  const build = buildQueryOf(
    product.bundle?.parts ?? [
      { slug: product.slug, categoryPath: product.categoryPath, quantity: 1 },
    ],
  );
  // Like the cards: a bundle nobody photographed shows its parts. A picture of its own always wins.
  const partPhotos = product.images.every((i) => i.isSvg)
    ? (product.bundle?.parts ?? [])
        .flatMap((part) => (part.image && !part.image.isSvg ? [part.image.url] : []))
        .slice(0, 4)
    : [];
  const compareItem = toCompareItem({
    ...product,
    image: product.images[0] ?? null,
    partImages: partPhotos.length > 1 ? partPhotos : [],
  });

  const crumbs = [
    { label: crumbsT("home"), href: "/" },
    ...product.trail.map((c) => ({ label: textIn(c.name, locale), href: categoryHref(c.path) })),
    { label: title },
  ];

  // Structured data. While the catalog is the illustrative demo seed, the Offer is left out: sample prices must not
  // be published to search engines as facts. Search engines also ignore SVG, so only raster images are listed.
  const ld = productJsonLd({
    name: title,
    description: product.description
      ? plainText(textIn(product.description, locale))
      : textIn(product.shortDescription, locale) || null,
    url: `${origin}/${locale}${path}`,
    images: product.images.filter((i) => !i.isSvg).map((i) => absolute(origin, i.url)),
    sku: product.sku,
    mpn: product.mpn,
    brandName: textIn(product.brand?.name, locale) || null,
    condition: product.condition,
    offer: isDemoCatalog() ? null : { price: product.price, available: product.available },
    aggregateRating: aggregateRatingForJsonLd(product.reviewCount, product.ratingSum),
    inLanguage: locale,
  });

  // The rows under the reviews take turns; one that is not there must not leave two of the same kind side by side.
  const included = product.includedIn.length > 0 ? 1 : 0;
  const rowsBefore = {
    related: included,
    recent: included + (product.related.length > 0 ? 1 : 0),
  };
  const savings = product.savings;
  const description = product.description ? textIn(product.description, locale) : undefined;
  const short = product.shortDescription ? textIn(product.shortDescription, locale) : undefined;

  const tabs: ProductTab[] = [];
  if (product.bundle)
    tabs.push({
      value: "included",
      label: t("tabIncluded"),
      content: (
        <BundleSection
          bundle={product.bundle}
          price={product.price}
          listTotal={product.listTotal}
          available={product.available}
        />
      ),
    });
  // Never an empty tab: a product nobody described starts with its specifications.
  if (description || product.showcase.length > 0)
    tabs.push({
      value: "description",
      label: t("description"),
      content: (
        <div className="flex flex-col gap-10">
          <h2 className="sr-only">{t("description")}</h2>
          {description ? <Description text={description} /> : null}
          <Showcase blocks={product.showcase} title={title} />
        </div>
      ),
    });
  tabs.push(
    {
      value: "specifications",
      label: t("specifications"),
      content: (
        <section aria-labelledby="specs-heading">
          <h2 id="specs-heading" className="sr-only">
            {t("specifications")}
          </h2>
          <div className="grid gap-6 lg:grid-cols-2 lg:items-start lg:gap-x-10">
            <GeneralFacts product={product} />
            {product.specRows.length > 0 ? <SpecsTable rows={product.specRows} /> : null}
          </div>
        </section>
      ),
    },
    {
      value: "questions",
      label: t("tabQuestions"),
      count:
        questions.length > 0
          ? new Intl.NumberFormat(locale, { numberingSystem: "latn" }).format(questions.length)
          : undefined,
      content: (
        <QuestionsSection productId={product.id} slug={product.slug} questions={questions} />
      ),
    },
    {
      value: "reviews",
      label: t("tabReviews"),
      count:
        product.reviewCount > 0
          ? new Intl.NumberFormat(locale, { numberingSystem: "latn" }).format(product.reviewCount)
          : undefined,
      content: (
        <ReviewsSection
          productId={product.id}
          slug={product.slug}
          count={product.reviewCount}
          sum={product.ratingSum}
          sort={reviewsQuery.sort}
          page={reviewsQuery.page}
        />
      ),
    },
  );

  return (
    <main
      id="main"
      className="max-w-page px-gutter mx-auto flex w-full flex-1 flex-col gap-12 pt-5 pb-12 sm:pt-6 lg:gap-16 lg:pb-16"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(ld) }}
      />
      <div className="flex flex-col gap-4">
        <Breadcrumbs items={crumbs} currentPath={path} />
        <DemoNotice />
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,33rem)_minmax(0,1fr)] lg:items-start lg:gap-14">
        <div className="min-w-0 lg:sticky lg:top-[calc(var(--header-sticky-h)+1rem)]">
          {partPhotos.length > 1 ? (
            <div className="rounded-panel picture-frame relative aspect-square overflow-hidden sm:rounded-3xl">
              <PartPictures
                urls={partPhotos}
                label={title}
                sizes="(min-width: 1024px) 20rem, 50vw"
                priority
              />
            </div>
          ) : (
            <ProductGallery images={product.images} title={title} />
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <header className="flex flex-col gap-2">
            {product.brand ? (
              <p className="text-small text-muted-foreground font-medium">
                {textIn(product.brand.name, locale)}
              </p>
            ) : null}
            <h1
              className="text-title font-semibold text-balance break-words"
              data-testid="product-title"
            >
              {title}
            </h1>
            {isBundle ? (
              <p className="text-small text-muted-foreground">
                {card("bundle")} · {card("parts", { count: product.bundle?.parts.length ?? 0 })}
              </p>
            ) : null}
            <RatingLine count={product.reviewCount} sum={product.ratingSum} />
            {short ? <p className="text-muted-foreground max-w-prose">{short}</p> : null}
          </header>

          <section aria-label={t("overview")} className="flex max-w-xl flex-col gap-5">
            <div className="flex flex-col gap-1">
              <p className="flex flex-wrap items-baseline gap-x-3">
                <span className="sr-only">{card("currentPrice")}</span>
                <bdi className="text-title font-semibold" data-testid="product-price">
                  {money(product.price)}
                </bdi>
                {savings?.kind === "compare-at" && product.compareAtPrice !== null ? (
                  <>
                    <span className="text-muted-foreground line-through">
                      <span className="sr-only">
                        {card("wasPrice", { price: money(product.compareAtPrice) })}
                      </span>
                      <bdi aria-hidden="true">{money(product.compareAtPrice)}</bdi>
                    </span>
                    <span className="bg-secondary text-success self-center rounded-full px-2.5 py-0.5 text-xs font-semibold">
                      {card("percentOff", { percent: savings.percent })}
                    </span>
                  </>
                ) : null}
              </p>
              {savings ? (
                <p className="text-small text-success font-medium" data-testid="product-savings">
                  {card("youSave", { amount: money(savings.amount) })}
                  {savings.kind === "bundle" ? (
                    <span className="text-muted-foreground font-normal"> {card("vsParts")}</span>
                  ) : null}
                </p>
              ) : null}
            </div>

            {product.gift ? (
              <>
                <GiftYieldBox gives={product.gift.gives} />
                <GiftPicker gift={product.gift} slug={product.slug} />
              </>
            ) : null}
            <StockStatus
              available={product.available}
              ordersPaused={product.ordersPaused}
              lowStockThreshold={product.lowStockThreshold}
            />
            <AddToCart
              productId={product.id}
              title={title}
              image={product.images[0]?.url ?? null}
              available={product.available}
              price={product.price}
            />
            {product.available === 0 ? <StockAlertButton productId={product.id} /> : null}
            {/* The buttons' own padding hangs over the edge, so their words line up with the rest, also when they wrap. */}
            <div className="-ms-5 flex flex-wrap items-center gap-y-1">
              <WishlistButton productId={product.id} title={title} variant="full" />
              {build ? (
                <Link
                  href={`${routes.builder}?${build}`}
                  className={buttonStyles({ variant: "ghost" })}
                  data-testid="open-in-builder"
                >
                  <Wrench aria-hidden="true" className="size-4.5" strokeWidth={1.75} />
                  {t(isBundle ? "customizeBuild" : "buildWith")}
                </Link>
              ) : null}
              {compareItem ? (
                <span className="px-5">
                  <CompareToggle item={compareItem} />
                </span>
              ) : null}
            </div>

            <div className="border-border text-small text-muted-foreground [&_span]:text-foreground flex flex-col gap-2.5 border-t pt-5">
              {!isBundle && product.warrantyMonths > 0 ? (
                <p>
                  <span className="font-medium">{t("warrantyLabel")}:</span>{" "}
                  {t("warranty", { months: product.warrantyMonths })}
                </p>
              ) : null}
              <p>
                <span className="font-medium">{t("deliveryTitle")}:</span>{" "}
                {t(isGift ? "deliveryGift" : "deliveryBody")}
              </p>
              {isGift ? (
                <p>
                  <span className="font-medium">{t("returnsTitle")}:</span> {t("returnsGift")}
                </p>
              ) : (
                <p>
                  <span className="font-medium">{t("returnsTitle")}:</span>{" "}
                  {t.rich("returnsBody", {
                    days: RETURN_WINDOW_DAYS.CHANGE_OF_MIND,
                    faulty: RETURN_WINDOW_DAYS.DEFECT,
                    link: (text) => (
                      <Link
                        href={routes.returns}
                        className="inline-link text-link hover:text-link-hover underline underline-offset-4"
                      >
                        {text}
                      </Link>
                    ),
                  })}
                </p>
              )}
            </div>
            {isGift ? <CodeTerms own={textIn(product.gift?.terms, locale) || null} /> : null}
          </section>

          <ProductTopics topics={product.topics} />
        </div>
      </div>

      <ProductTabs label={t("tabsLabel")} tabs={tabs} />

      {product.includedIn.length > 0 ? (
        <section
          aria-labelledby="included-heading"
          className={`${SECTION_LOOK[lookOf(0)]} flex flex-col gap-5`}
        >
          <h2 id="included-heading" className="text-section font-semibold">
            {t("includedInTitle")}
          </h2>
          <ProductGrid products={product.includedIn} eager={0} />
        </section>
      ) : null}

      {product.related.length > 0 ? (
        <section
          aria-labelledby="related-heading"
          className={`${SECTION_LOOK[lookOf(rowsBefore.related)]} flex flex-col gap-5`}
        >
          <h2 id="related-heading" className="text-section font-semibold">
            {t("relatedTitle")}
          </h2>
          <ProductGrid products={product.related} eager={0} />
        </section>
      ) : null}

      <RecentlyViewed exceptSlug={product.slug} look={lookOf(rowsBefore.recent)} />
      <RecordView slug={product.slug} />
    </main>
  );
}
