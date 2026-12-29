/**
 * Single source of truth for COLOR tokens. Everything else derives from this file:
 *   - src/styles/tokens.css is GENERATED from it (`npm run tokens:build`, drift fails CI via `tokens:check`)
 *   - the contrast gate (`npm run contrast`) evaluates `CONTRAST_PAIRS` for every theme
 *   - brand asset generation reads the dark surface from here
 * Never write a hex color in a component; use the semantic Tailwind classes (bg-background, text-link, ...).
 * Non-color tokens (type, radius, motion, layout) live in src/styles/globals.css.
 *
 * The interface is black, white and grey (ADR 0052). The brand orange (`brand`) is for the logo and small signals only:
 * the cart count, a discount, the running slide. Never a button, a link, an icon or a whole area.
 */
import type { AaKind } from "./contrast";

/** The two brand colors, defined exactly once. */
export const brandColors = { orange: "#FF5A00", ink: "#0D1114" } as const;

export const THEMES = ["dark", "light"] as const;
export type ThemeName = (typeof THEMES)[number];

/** Dark is the brand-native look and the default. */
const dark = {
  background: brandColors.ink,
  foreground: "#F2F4F5",
  card: "#14181C",
  "card-foreground": "#F2F4F5",
  popover: "#171C20",
  "popover-foreground": "#F2F4F5",
  /** The strongest action on a screen: the page's own colors turned around. */
  primary: "#F2F4F5",
  "primary-hover": "#D5DBDF",
  "primary-foreground": brandColors.ink,
  brand: brandColors.orange,
  "brand-foreground": brandColors.ink,
  /** On a picture tile, which is white in both themes. */
  tag: brandColors.ink,
  "tag-foreground": "#FFFFFF",
  secondary: "#1E2429",
  "secondary-foreground": "#F2F4F5",
  muted: "#1A2026",
  "muted-foreground": "#A3ADB5",
  accent: "#232B33",
  "accent-foreground": "#F2F4F5",
  /** Decorative dividers only (exempt from non-text contrast). Use `input` for control boundaries. */
  border: "#242B31",
  input: "#66717B",
  ring: "#F2F4F5",
  /** Links are told apart by their underline, not by a color. */
  link: "#F2F4F5",
  "link-hover": "#B9C2C9",
  star: "#FBBF24",
  destructive: "#E5484D",
  "destructive-foreground": brandColors.ink,
  success: "#4ADE80",
  warning: "#FBBF24",
  danger: "#FF7B7B",
} as const;

export type ColorToken = keyof typeof dark;

const light: Record<ColorToken, string> = {
  background: "#FFFFFF",
  foreground: brandColors.ink,
  card: "#F7F8F9",
  "card-foreground": brandColors.ink,
  popover: "#FFFFFF",
  "popover-foreground": brandColors.ink,
  primary: brandColors.ink,
  "primary-hover": "#2C353C",
  "primary-foreground": "#FFFFFF",
  /** Its label is dark ink: white on the brand orange is only 3.1:1. */
  brand: brandColors.orange,
  "brand-foreground": brandColors.ink,
  tag: brandColors.ink,
  "tag-foreground": "#FFFFFF",
  secondary: "#EDF0F2",
  "secondary-foreground": brandColors.ink,
  muted: "#F1F3F5",
  "muted-foreground": "#55616B",
  accent: "#E6EAED",
  "accent-foreground": brandColors.ink,
  border: "#E1E5E8",
  input: "#68737D",
  ring: brandColors.ink,
  link: brandColors.ink,
  "link-hover": "#4A555E",
  star: "#B45309",
  destructive: "#B42318",
  "destructive-foreground": "#FFFFFF",
  success: "#16794A",
  warning: "#8A5A00",
  danger: "#B42318",
};

export const colorTokens: Record<ThemeName, Record<ColorToken, string>> = { dark, light };
export const COLOR_TOKEN_NAMES = Object.keys(dark) as ColorToken[];

/** Browser chrome color per theme (metadata `themeColor`). */
export const themeColors: Record<ThemeName, string> = {
  dark: dark.background,
  light: light.background,
};

export type ContrastPair = { fg: ColorToken; bg: ColorToken; kind: AaKind; use: string };

/**
 * Every foreground/background combination the design system promises. The CI gate fails if ANY pair in ANY
 * theme drops below WCAG AA (text 4.5, large text and UI components 3). Add a pair when you add a usage.
 */
export const CONTRAST_PAIRS: readonly ContrastPair[] = [
  { fg: "foreground", bg: "background", kind: "text", use: "body text" },
  { fg: "foreground", bg: "card", kind: "text", use: "text on cards" },
  { fg: "card-foreground", bg: "card", kind: "text", use: "card text" },
  { fg: "popover-foreground", bg: "popover", kind: "text", use: "menus and popovers" },
  { fg: "muted-foreground", bg: "background", kind: "text", use: "secondary text" },
  { fg: "muted-foreground", bg: "card", kind: "text", use: "secondary text on cards" },
  { fg: "muted-foreground", bg: "muted", kind: "text", use: "text on muted fills" },
  { fg: "foreground", bg: "muted", kind: "text", use: "comparison table section headers" },
  { fg: "primary-foreground", bg: "primary", kind: "text", use: "primary button label" },
  {
    fg: "primary-foreground",
    bg: "primary-hover",
    kind: "text",
    use: "primary button label (hover)",
  },
  { fg: "secondary-foreground", bg: "secondary", kind: "text", use: "secondary button label" },
  { fg: "accent-foreground", bg: "accent", kind: "text", use: "hovered menu item" },
  { fg: "link", bg: "background", kind: "text", use: "links" },
  { fg: "link", bg: "card", kind: "text", use: "links on cards" },
  { fg: "link-hover", bg: "background", kind: "text", use: "links (hover)" },
  {
    fg: "destructive-foreground",
    bg: "destructive",
    kind: "text",
    use: "destructive button label",
  },
  { fg: "danger", bg: "background", kind: "text", use: "error text" },
  { fg: "danger", bg: "card", kind: "text", use: "error text on cards" },
  { fg: "success", bg: "background", kind: "text", use: "success text" },
  { fg: "success", bg: "card", kind: "text", use: "success text on cards" },
  { fg: "warning", bg: "background", kind: "text", use: "warning text" },
  { fg: "warning", bg: "card", kind: "text", use: "warning text on cards" },
  { fg: "brand-foreground", bg: "brand", kind: "text", use: "cart count" },
  { fg: "tag-foreground", bg: "tag", kind: "text", use: "discount on a picture tile" },
  { fg: "link", bg: "secondary", kind: "text", use: "links on tonal surfaces" },
  { fg: "success", bg: "secondary", kind: "text", use: "status badge: good" },
  { fg: "warning", bg: "secondary", kind: "text", use: "status badge: needs attention" },
  { fg: "danger", bg: "secondary", kind: "text", use: "status badge: bad" },
  {
    fg: "muted-foreground",
    bg: "secondary",
    kind: "text",
    use: "secondary text on tonal surfaces",
  },
  // Non-text (UI components and graphics): 3:1
  { fg: "primary", bg: "background", kind: "ui", use: "primary button vs page" },
  { fg: "ring", bg: "background", kind: "ui", use: "focus ring vs page" },
  { fg: "ring", bg: "card", kind: "ui", use: "focus ring vs card" },
  { fg: "star", bg: "card", kind: "ui", use: "rating stars on cards" },
  { fg: "star", bg: "background", kind: "ui", use: "rating stars on the page" },
  { fg: "input", bg: "background", kind: "ui", use: "form control border vs page" },
  { fg: "input", bg: "card", kind: "ui", use: "form control border vs card" },
  { fg: "destructive", bg: "background", kind: "ui", use: "destructive button vs page" },
  { fg: "success", bg: "background", kind: "ui", use: "status indicator: operational" },
  { fg: "warning", bg: "background", kind: "ui", use: "status indicator: degraded" },
  { fg: "danger", bg: "background", kind: "ui", use: "status indicator: down" },
];
