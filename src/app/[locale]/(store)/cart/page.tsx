import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { routes } from "@/config/routes";
import { CartBody } from "@/features/cart/cart-body";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Cart" });
  const title = t("title");
  return {
    title,
    ...pageMetadata(locale, { title, description: t("metaDescription"), path: routes.cart }),
    // A personal page: never indexed, no hreflang cluster, canonical is the bare path.
    alternates: { canonical: `/${locale}${routes.cart}` },
    robots: { index: false, follow: false },
  };
}

/**
 * The page itself is static: the cart is the visitor's own, so everything personal (the lines, prices, stock and the
 * delivery estimate) is fetched from the browser by `CartBody` (ADR 0031), the same way the header learns who is
 * signed in. Nothing about anyone's cart is ever in the static HTML or in a shared cache.
 */
export default async function CartRoute({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations("Cart");
  const crumbs = await getTranslations("Breadcrumb");
  return (
    <main
      id="main"
      // A full screen from the start, so the footer does not jump when the cart arrives.
      className="max-w-page px-gutter mx-auto flex min-h-svh w-full flex-1 flex-col gap-6 py-6 sm:py-8"
    >
      <Breadcrumbs
        items={[{ label: crumbs("home"), href: "/" }, { label: t("title") }]}
        currentPath={routes.cart}
      />
      <h1 className="text-title font-semibold">{t("title")}</h1>
      <CartBody />
    </main>
  );
}
