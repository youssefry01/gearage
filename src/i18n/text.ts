import { defaultLocale, directionOf, type Locale } from "./locales";

/**
 * Text the store's owner writes, in every language it exists in. English is always there; a language nobody translated a text
 * into shows the English one instead of nothing (ADR 0060).
 */
export type LocalText = { en: string } & Partial<Record<Locale, string>>;

type Text = Readonly<Partial<Record<Locale, string | null>>> | null | undefined;

/** THE way to show such a text. Never pick a language by hand: a new one would silently be left out. */
export const textIn = (text: Text, locale: Locale): string => firstIn([text], locale);

/** The first of several texts that exists in this language; only when none does, the first that exists in English. */
export function firstIn(texts: readonly Text[], locale: Locale): string {
  for (const wanted of [locale, defaultLocale]) {
    const found = texts.find((text) => text?.[wanted]?.trim());
    if (found) return found[wanted] ?? "";
  }
  return "";
}

/**
 * The same for rows whose texts are pairs of columns, as Prisma returns them: `columnIn(product, "title", locale)` reads
 * `titleEn` or `titleAr`, and falls back to English for a language that has no column.
 */
export function columnIn<F extends string>(
  row: Readonly<Record<`${F}En` | `${F}Ar`, string | null>>,
  field: F,
  locale: Locale,
): string {
  const columns = row as Readonly<Record<string, string | null | undefined>>;
  const own = columns[`${field}${locale.charAt(0).toUpperCase()}${locale.slice(1)}`];
  return own?.trim() ? own : (columns[`${field}En`] ?? "");
}

/** A list inside a sentence. */
export const joinIn = (parts: readonly string[], locale: Locale): string =>
  parts.join(directionOf(locale) === "rtl" ? "، " : ", ");

const TAGS: Partial<Record<Locale, string>> = { en: "en-US", ar: "ar-EG" };
/** The tag for `Intl`: a language with the region the store writes it for. */
export const intlTag = (locale: Locale): string => TAGS[locale] ?? locale;
