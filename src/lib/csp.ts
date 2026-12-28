import { createHash } from "node:crypto";
import { themeInitScript } from "./theme";

/** The one inline script every page has. Its text is a constant, so its hash allows it without a nonce. */
export const THEME_SCRIPT_HASH = `'sha256-${createHash("sha256").update(themeInitScript).digest("base64")}'`;

export type CspOptions = {
  /** Set on pages rendered per request: scripts then need this value and nothing else is trusted. */
  nonce?: string;
  /** `next dev` evaluates code and talks to its own socket. */
  dev?: boolean;
  /** Origin of the image storage when it is not this site. */
  imageOrigin?: string | null;
  https?: boolean;
};

/**
 * The Content Security Policy of a page (ADR 0049). Pages with personal data (account, checkout, admin) are rendered per
 * request and get a nonce. Public pages are cached as files, which cannot carry a nonce, so they allow the framework's
 * inline scripts but still no script from any other site.
 */
export function contentSecurityPolicy({ nonce, dev, imageOrigin, https }: CspOptions): string {
  const scripts = nonce
    ? ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'", THEME_SCRIPT_HASH]
    : ["'self'", "'unsafe-inline'"];
  if (dev) scripts.push("'unsafe-eval'");
  const images = ["'self'", "data:", "blob:", "https://tile.openstreetmap.org"];
  if (imageOrigin) images.push(imageOrigin);
  return [
    "default-src 'self'",
    `script-src ${scripts.join(" ")}`,
    // Style attributes (image placeholders, the map) cannot be covered by a nonce or a hash.
    "style-src 'self' 'unsafe-inline'",
    `img-src ${images.join(" ")}`,
    "font-src 'self' data:",
    `connect-src 'self'${dev ? " ws: wss:" : ""}`,
    "frame-src https://www.youtube-nocookie.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(https ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

/** Pages rendered for one person, by locale-less path. They are never cached, so each answer can carry its own nonce. */
export const needsNonce = (pathname: string): boolean =>
  /^\/[a-z]{2}\/(?:account|admin|checkout)(?:\/|$)/.test(pathname);

/** The origin of an absolute address, or null for a path on this site. */
export function originOf(url: string | undefined): string | null {
  return url && /^https?:\/\//.test(url) ? new URL(url).origin : null;
}
