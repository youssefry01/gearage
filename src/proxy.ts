import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";
import { contentSecurityPolicy, needsNonce, originOf } from "./lib/csp";
import { livePath, publicPath } from "./lib/live-pages";
import { publicAddress } from "./lib/public-address";

const intl = createMiddleware(routing);

// Next.js 16 renamed middleware.ts to proxy.ts.
/**
 * Picks the language, sets the Content Security Policy (Next.js reads the nonce from the request's copy of it), and
 * sends categories and products with a query to their live page (ADR 0058).
 */
export default function proxy(request: NextRequest) {
  const known = publicPath(request.nextUrl.pathname);
  if (known) {
    const url = request.nextUrl.clone();
    url.pathname = known;
    return NextResponse.redirect(url, 308);
  }
  const nonce = needsNonce(request.nextUrl.pathname)
    ? Buffer.from(crypto.randomUUID()).toString("base64")
    : undefined;
  const csp = contentSecurityPolicy({
    nonce,
    dev: process.env.NODE_ENV === "development",
    imageOrigin: originOf(process.env.STORAGE_PUBLIC_BASE_URL),
    https: publicAddress()?.startsWith("https://"),
  });
  const headers = new Headers(request.headers);
  // Never trust a policy or nonce sent by the browser.
  headers.delete("content-security-policy");
  if (nonce) headers.set("content-security-policy", csp);
  const response = intl(new NextRequest(request, { headers }));
  response.headers.set("content-security-policy", csp);
  const live = livePath(request.nextUrl.pathname, request.nextUrl.searchParams);
  if (live && response.headers.has("x-middleware-next")) {
    const url = request.nextUrl.clone();
    url.pathname = live;
    // What NextResponse.rewrite() does, on the answer that already carries the language and the headers.
    response.headers.delete("x-middleware-next");
    response.headers.set("x-middleware-rewrite", url.toString());
  }
  return response;
}

export const config = {
  // Everything except /api, Next internals and files with an extension (favicon.ico, images, sitemap.xml, ...).
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
