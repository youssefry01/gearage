"use client";

import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { DropdownMenu } from "radix-ui";
import { parseTheme, THEME_PREFERENCES } from "@/lib/theme";
import { chooseTheme, THEME_LABEL_KEYS, useThemePreference } from "./theme-toggle";

const ICONS = { light: Sun, dark: Moon, system: Monitor } as const;

/**
 * The theme as one quiet icon button with a small menu. People set it once, so it takes the space of one icon. The icon
 * follows `data-theme` in CSS, not in React: that attribute is set before the first paint, so nothing flickers.
 */
export function ThemeMenu({ compact = false }: { compact?: boolean }) {
  const t = useTranslations("Common");
  const current = useThemePreference();
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        aria-label={t("theme")}
        data-testid="theme-menu"
        className={`${compact ? "size-8 pointer-coarse:size-11" : "size-11"} rounded-control hover:bg-accent hover:text-accent-foreground data-[state=open]:bg-accent duration-fast inline-flex items-center justify-center transition-colors`}
      >
        <Sun aria-hidden className="hidden size-4.5 [html[data-theme=light]_&]:block" />
        <Moon
          aria-hidden
          className="size-4.5 [html[data-theme=light]_&]:hidden [html[data-theme=system]_&]:hidden"
        />
        <Monitor aria-hidden className="hidden size-4.5 [html[data-theme=system]_&]:block" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          collisionPadding={12}
          className="border-border bg-popover text-popover-foreground rounded-panel animate-mega-in z-50 min-w-44 border p-1 shadow-xl motion-reduce:animate-none"
        >
          <DropdownMenu.RadioGroup
            value={current}
            onValueChange={(v) => {
              const next = parseTheme(v);
              if (next) chooseTheme(next);
            }}
          >
            {THEME_PREFERENCES.map((pref) => {
              const Icon = ICONS[pref];
              return (
                <DropdownMenu.RadioItem
                  key={pref}
                  value={pref}
                  className="data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground hover:bg-accent rounded-control focus-visible:bg-accent flex min-h-11 cursor-pointer items-center gap-3 px-3 outline-none"
                >
                  <Icon aria-hidden className="size-4" />
                  <span className="flex-1">{t(THEME_LABEL_KEYS[pref])}</span>
                  <DropdownMenu.ItemIndicator>
                    <Check aria-hidden className="text-link size-4" />
                  </DropdownMenu.ItemIndicator>
                </DropdownMenu.RadioItem>
              );
            })}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
