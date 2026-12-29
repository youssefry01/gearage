"use client";

import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import {
  DEFAULT_THEME,
  parseTheme,
  THEME_PREFERENCES,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from "@/lib/theme";

const EVENT = "themechange";

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== THEME_STORAGE_KEY) return;
    const next = parseTheme(e.newValue);
    if (next) document.documentElement.setAttribute("data-theme", next);
    onChange();
  };
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

const getSnapshot = (): ThemePreference =>
  parseTheme(document.documentElement.getAttribute("data-theme")) ?? DEFAULT_THEME;
const getServerSnapshot = (): ThemePreference => DEFAULT_THEME;

/** The page fades from one theme to the other. Browsers without view transitions, and people who want less motion, just switch. */
function fade(change: () => void) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (calm || !("startViewTransition" in document)) {
    change();
    return;
  }
  // A second choice during the fade ends the first one early, which rejects this promise. Nothing is wrong then.
  document.startViewTransition(change).ready.catch(() => undefined);
}

export function chooseTheme(next: ThemePreference) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Storage can be unavailable (private mode); the choice still applies for this page view.
  }
  fade(() => {
    document.documentElement.setAttribute("data-theme", next);
    window.dispatchEvent(new Event(EVENT));
  });
}

export const THEME_LABEL_KEYS = {
  light: "themeLight",
  dark: "themeDark",
  system: "themeSystem",
} as const;

/** The saved choice; the default on the server and until the page is interactive. */
export const useThemePreference = (): ThemePreference =>
  useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

/** The three choices side by side, for the phone menu, where there is room. Elsewhere: ThemeMenu. */
export function ThemeToggle() {
  const t = useTranslations("Common");
  const current = useThemePreference();

  return (
    <div
      role="group"
      aria-label={t("theme")}
      className="rounded-control border-input inline-flex border p-0.5"
    >
      {THEME_PREFERENCES.map((pref) => (
        <button
          key={pref}
          type="button"
          aria-pressed={current === pref}
          onClick={() => chooseTheme(pref)}
          className="text-small duration-fast ease-standard hover:bg-accent hover:text-accent-foreground aria-pressed:bg-secondary aria-pressed:text-secondary-foreground min-h-11 min-w-11 rounded-[calc(var(--radius-control)-2px)] px-3 font-medium transition-[background-color,color]"
        >
          {t(THEME_LABEL_KEYS[pref])}
        </button>
      ))}
    </div>
  );
}
