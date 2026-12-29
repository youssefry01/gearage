import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it } from "vitest";
import ar from "../../../messages/ar.json";
import en from "../../../messages/en.json";
import type { PageImage } from "@/server/services/product.service";
import { ProductGallery } from "./gallery";

const image: PageImage = {
  url: "/uploads/cooler.webp",
  alt: { en: "Cooler", ar: "مبرد" },
  isSvg: false,
  credit: {
    name: "Example Brand",
    sourceUrl: "https://brand.example/press",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0",
  },
};
const show = (locale: "en" | "ar", images: PageImage[]) =>
  render(
    <NextIntlClientProvider locale={locale} messages={locale === "en" ? en : ar}>
      <ProductGallery images={images} title="Cooler" />
    </NextIntlClientProvider>,
  );
afterEach(cleanup);

/** Licences ask for the owner, the source and the licence next to the picture (docs/ASSETS.md). */
describe("picture credit", () => {
  it.each(["en", "ar"] as const)("is on the page and in the full-screen view (%s)", (locale) => {
    show(locale, [image]);
    const check = (credit: HTMLElement) => {
      const link = (name: string) => within(credit).getByRole("link", { name });
      expect(link("Example Brand")).toHaveAttribute("href", "https://brand.example/press");
      expect(link("CC BY 4.0")).toHaveAttribute(
        "href",
        "https://creativecommons.org/licenses/by/4.0",
      );
    };
    check(screen.getByTestId("photo-credit"));
    const enlarge = (locale === "en" ? en : ar).Product.enlarge;
    fireEvent.click(screen.getByRole("button", { name: enlarge }));
    check(within(screen.getByRole("dialog")).getByTestId("photo-credit"));
  });

  it("names nobody under a drawn placeholder", () => {
    show("en", [{ ...image, isSvg: true, credit: null }]);
    expect(screen.queryByTestId("photo-credit")).toBeNull();
  });
});
