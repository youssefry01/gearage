import createMiddleware from "next-intl/middleware";
import { NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { contentSecurityPolicy, needsNonce, originOf } from "./lib/csp";
import { publicAddress } from "./lib/public-address";

const intl = createMiddleware(routing);

// Next.js 16 renamed middleware.ts to proxy.ts.
/** Picks the language and sets the Content Security Policy. Next.js reads the nonce from the request's copy of it. */
export default function proxy(request: NextRequest) {
  const nonce = needsNonce(request.nextUrl.pathname)
    ? Buffer.from(crypto.randomUUID()).toString("base64")
    : undefined;
  const csp = contentSecurityPolicy({
    nonce,
    dev: process.env.NODE_ENV === "development",
    imageOrigin: originOf(process.env.STORAGE_PUBLIC_BASE_URL),
    botCheck: Boolean(process.env.TURNSTILE_SITE_KEY),
    https: publicAddress()?.startsWith("https://"),
  });
  const headers = new Headers(request.headers);
  // Never trust a policy or nonce sent by the browser.
  headers.delete("content-security-policy");
  if (nonce) headers.set("content-security-policy", csp);
  const response = intl(new NextRequest(request, { headers }));
  response.headers.set("content-security-policy", csp);
  return response;
}

export const config = {
  // Everything except /api, Next internals and files with an extension (favicon.ico, images, sitemap.xml, ...).
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
