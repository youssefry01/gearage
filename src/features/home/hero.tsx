import { textIn } from "@/i18n/text";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import type { ReactNode } from "react";
import { buttonStyles } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { productHref } from "@/domain/catalog";
import { hasPhoto, isDrawn } from "@/domain/home";
import { cardSavings } from "@/domain/listing";
import { formatPrice } from "@/domain/money";
import { PartPictures } from "@/features/catalog/part-pictures";
import type { Locale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import type { HomeData } from "@/server/services/home.service";
import type { ProductCardData } from "@/server/services/listing.service";
import { Slider } from "./slider";

/** Parts named on the bundle's slide; its own page lists them all. */
const MAX_PARTS_SHOWN = 4;
const SIZES = "(min-width: 1024px) 40vw, 100vw";

/** One slide: words on the reading side, a white studio area with the pictures on the other. */
function Slide({ art, children }: { art: ReactNode; children: ReactNode }) {
  return (
    <div className="bg-card grid h-full sm:grid-cols-2 lg:min-h-[27rem]">
      <div className="order-last flex flex-col items-start gap-4 p-6 sm:order-none sm:justify-center sm:p-10 lg:p-14">
        {children}
      </div>
      <div className="relative aspect-[8/5] overflow-hidden bg-white sm:aspect-auto sm:min-h-80">
        {art}
      </div>
    </div>
  );
}

function Label({ children }: { children: ReactNode }) {
  return <p className="text-small text-muted-foreground font-medium">{children}</p>;
}

function ProductArt({ product, priority }: { product: ProductCardData; priority?: boolean }) {
  const locale = useLocale() as Locale;
  const card = useTranslations("ProductCard");
  if (product.partImages.length > 0)
    return (
      <PartPictures
        urls={product.partImages}
        label={card("partPictures", { title: textIn(product.title, locale) })}
        sizes="(min-width: 1024px) 20vw, 50vw"
        priority={priority}
        className="p-4 sm:p-8"
      />
    );
  return product.image ? (
    <Image
      src={product.image.url}
      alt={textIn(product.image.alt, locale)}
      fill
      sizes={SIZES}
      priority={priority}
      unoptimized={isDrawn(product.image.url)}
      className="product-picture object-contain p-6 sm:p-10"
    />
  ) : null;
}

function Price({ product }: { product: ProductCardData }) {
  const card = useTranslations("ProductCard");
  const locale = useLocale() as Locale;
  const savings = cardSavings(product);
  return (
    <p className="flex flex-wrap items-baseline gap-x-3">
      <span className="sr-only">{card("currentPrice")}</span>
      <bdi className="text-section font-semibold">
        {formatPrice(product.effectivePrice, locale)}
      </bdi>
      {savings ? (
        <span className="text-small text-success font-medium">
          {card("youSave", { amount: formatPrice(savings.amount, locale) })}
        </span>
      ) : null}
    </p>
  );
}

function ProductSlide({ product, label }: { product: ProductCardData; label: string }) {
  const t = useTranslations("Home");
  const locale = useLocale() as Locale;
  return (
    <Slide art={<ProductArt product={product} />}>
      <Label>{label}</Label>
      <h2 className="text-title font-semibold text-balance">{textIn(product.title, locale)}</h2>
      <Price product={product} />
      <Link href={productHref(product.slug)} className={buttonStyles({ size: "lg" })}>
        {t("slideView")}
        <span className="sr-only">: {textIn(product.title, locale)}</span>
      </Link>
    </Slide>
  );
}

/**
 * The top of the home page: what the store is, then its featured bundle, its best deal and a featured product. Every
 * product and number comes from the database; a slide with nothing to show is left out.
 */
export function Hero({ data }: { data: HomeData }) {
  const t = useTranslations("Home");
  const locale = useLocale() as Locale;
  const { hero, rails } = data;
  // Bundles are deals too: the one on the slide before is not shown twice.
  const deal = rails.deals.find((p) => p.id !== hero?.product.id) ?? null;
  const pick = rails.featured.find((p) => p.type !== "BUNDLE" && p.id !== deal?.id) ?? null;
  // The first slide shows a few real products; without photos, the store's own first picks.
  const faces = [...rails.featured, ...rails.bestSellers]
    .filter(
      (p, i, all) => p.type !== "BUNDLE" && p.image && all.findIndex((x) => x.id === p.id) === i,
    )
    .sort((a, b) => Number(hasPhoto(b)) - Number(hasPhoto(a)))
    .slice(0, 4)
    .map((p) => p.image!.url);

  return (
    <Slider label={t("sliderLabel")}>
      <Slide
        art={
          faces.length > 1 ? (
            <PartPictures
              urls={faces}
              label={t("slideFaces")}
              sizes="(min-width: 1024px) 20vw, 50vw"
              priority
              className="p-3 sm:p-6"
            />
          ) : null
        }
      >
        <h1 className="text-display tracking-display font-semibold text-balance">
          {t("heroTitle")}
        </h1>
        <p className="text-muted-foreground max-w-prose text-pretty">{t("heroLead")}</p>
        <div className="flex flex-wrap gap-2">
          <a href="#categories" className={buttonStyles({ size: "lg" })}>
            {t("ctaCategories")}
          </a>
          <Link
            href={routes.builder}
            className={buttonStyles({ variant: "secondary", size: "lg" })}
          >
            {t("ctaBuilder")}
          </Link>
        </div>
      </Slide>
      {hero ? (
        <div data-testid="hero-bundle" className="h-full">
          <Slide art={<ProductArt product={hero.product} />}>
            <Label>
              {t("bundleLabel")} · {t("bundleParts", { count: hero.parts.length })}
            </Label>
            <h2 className="text-title font-semibold text-balance">
              {textIn(hero.product.title, locale)}
            </h2>
            {/* Left out on phones: it would make every slide as tall as this one. */}
            <ul className="text-small text-muted-foreground flex flex-col gap-1 max-sm:hidden">
              {hero.parts.slice(0, MAX_PARTS_SHOWN).map((part, i) => (
                <li key={i}>
                  {part.quantity > 1 ? `${part.quantity} × ` : ""}
                  <bdi>{textIn(part.title, locale)}</bdi>
                </li>
              ))}
              {hero.parts.length > MAX_PARTS_SHOWN ? (
                <li>{t("bundleMore", { count: hero.parts.length - MAX_PARTS_SHOWN })}</li>
              ) : null}
            </ul>
            <Price product={hero.product} />
            <Link href={productHref(hero.product.slug)} className={buttonStyles({ size: "lg" })}>
              {t("bundleView")}
              <span className="sr-only"> {textIn(hero.product.title, locale)}</span>
            </Link>
          </Slide>
        </div>
      ) : null}
      {deal ? <ProductSlide product={deal} label={t("slideDeal")} /> : null}
      {pick ? <ProductSlide product={pick} label={t("featuredTitle")} /> : null}
    </Slider>
  );
}
