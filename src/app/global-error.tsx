"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { directionOf } from "@/i18n/locales";
import { errorCopy, localeFromPath } from "@/lib/error-copy";
import { applyTheme, readStoredTheme } from "@/lib/theme";
import "@/styles/globals.css";

const subscribe = () => () => undefined;

/**
 * Shown when the locale layout itself fails (for example the database is down while the header reads the category
 * menu), which `[locale]/error.tsx` cannot catch because it sits inside that layout. It replaces the whole document, so
 * there is no header, translation provider or theme script here: the language comes from the address.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  const locale = useSyncExternalStore(
    subscribe,
    () => localeFromPath(window.location.pathname),
    () => localeFromPath("/"),
  );
  useLayoutEffect(() => applyTheme(readStoredTheme()), [locale]);
  const copy = errorCopy[locale];
  return (
    <html lang={locale} dir={directionOf(locale)} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col antialiased">
        <title>{copy.title}</title>
        <main
          id="main"
          className="max-w-page px-gutter mx-auto flex w-full flex-1 flex-col items-center justify-center gap-4 py-24 text-center"
        >
          <h1 className="text-title font-semibold text-balance">{copy.title}</h1>
          <p className="text-muted-foreground max-w-prose">{copy.body}</p>
          <Button onClick={retry} className="w-fit">
            {copy.tryAgain}
          </Button>
        </main>
      </body>
    </html>
  );
}
