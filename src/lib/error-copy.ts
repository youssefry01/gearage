import { defaultLocale, locales, type Locale } from "@/i18n/locales";

/**
 * The words of `app/global-error.tsx`. That page is part of every page's JavaScript, so it must not import the whole
 * message files; a test keeps these lines identical to `Error.*` and `Common.tryAgain` in `messages/*.json`.
 */
export const errorCopy: Record<Locale, { title: string; body: string; tryAgain: string }> = {
  en: {
    title: "Something went wrong",
    body: "The page failed to load. Try again, and contact us if it keeps happening.",
    tryAgain: "Try again",
  },
  ar: {
    title: "حدث خطأ ما",
    body: "تعذّر تحميل الصفحة. حاول مرة أخرى، وتواصل معنا إذا استمرت المشكلة.",
    tryAgain: "حاول مرة أخرى",
  },
};

/** The language of an address (`/ar/cart` is Arabic); the default when it names none. */
export function localeFromPath(pathname: string): Locale {
  const first = pathname.split("/")[1];
  return locales.find((l) => l === first) ?? defaultLocale;
}
