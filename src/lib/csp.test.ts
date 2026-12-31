import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, needsNonce, originOf, THEME_SCRIPT_HASH } from "./csp";

const directive = (csp: string, name: string) =>
  csp.split("; ").find((d) => d.startsWith(`${name} `));

describe("content security policy", () => {
  it("trusts only the nonce and the theme script on personal pages", () => {
    const scripts = directive(contentSecurityPolicy({ nonce: "abc" }), "script-src");
    expect(scripts).toBe(`script-src 'self' 'nonce-abc' 'strict-dynamic' ${THEME_SCRIPT_HASH}`);
  });
  it("never allows another site's scripts, frames around the page, or plugins", () => {
    for (const csp of [contentSecurityPolicy({}), contentSecurityPolicy({ nonce: "n" })]) {
      expect(directive(csp, "script-src")).not.toMatch(/https?:|\*|unsafe-eval/);
      expect(csp).toContain("frame-ancestors 'none'");
      expect(csp).toContain("object-src 'none'");
      expect(csp).toContain("base-uri 'self'");
    }
  });
  it("adds the storage origin for images only", () => {
    const csp = contentSecurityPolicy({ imageOrigin: "https://x.supabase.co", https: true });
    expect(directive(csp, "img-src")).toContain("https://x.supabase.co");
    expect(csp.match(/x\.supabase\.co/g)).toHaveLength(1);
    expect(csp).toContain("upgrade-insecure-requests");
  });
  it("knows which pages are personal", () => {
    for (const p of ["/en/account", "/ar/admin/orders/5", "/en/checkout"])
      expect(needsNonce(p)).toBe(true);
    for (const p of ["/en", "/en/p/account-book", "/en/accounting", "/ar/c/components"])
      expect(needsNonce(p)).toBe(false);
  });
  it("reads an origin only from an absolute address", () => {
    expect(originOf("https://x.supabase.co/storage/v1/object/public/images")).toBe(
      "https://x.supabase.co",
    );
    expect(originOf("/uploads")).toBeNull();
    expect(originOf(undefined)).toBeNull();
  });

  it("lets Cloudflare's bot check in only when it is set up", () => {
    const signUp = contentSecurityPolicy({ botCheck: true });
    expect(directive(signUp, "script-src")).toContain("https://challenges.cloudflare.com");
    expect(directive(signUp, "frame-src")).toContain("https://challenges.cloudflare.com");
    expect(contentSecurityPolicy({})).not.toContain("cloudflare");
  });
});
