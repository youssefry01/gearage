import type { MetadataRoute } from "next";
import { brand, storeName } from "@/config/brand";
import { themeColors } from "@/design/tokens";
import { defaultLocale } from "@/i18n/locales";

/** Lets a phone or desktop install the store as an app: its own icon and window. The first visit still picks the language. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: storeName(defaultLocale),
    short_name: storeName(defaultLocale),
    description: brand.seo.description.en,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: themeColors.dark,
    theme_color: themeColors.dark,
    icons: [
      { src: "/icon.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/app-icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/brand/app-icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
