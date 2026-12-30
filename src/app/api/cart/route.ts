import { parseLines } from "@/domain/cart";
import { policies } from "@/domain/rate-limit";
import { handle, ok } from "@/lib/api-response";
import { getSession } from "@/server/auth/session";
import { hasSessionCookie } from "@/server/auth/session-cookie";
import { catchUpAfterResponse } from "@/server/jobs/catch-up";
import { getLimiter } from "@/server/security/rate-limit/limiter";
import { clientSubject, limitRequest } from "@/server/security/rate-limit/http";
import { getCartView, type CartView } from "@/server/services/cart.service";

export const dynamic = "force-dynamic";

/** Per visitor and never shared: a CDN or the browser cache must not hand one person's cart to another. */
const PRIVATE = { "Cache-Control": "private, no-store", Vary: "Cookie" } as const;
const GOVERNORATE = /^[a-z]+(-[a-z]+)*$/;

/**
 * The priced cart (ADR 0031), fresh on every call: prices and stock are read now, never cached.
 *  - signed in: the account's own cart; `lines` is ignored (the browser's list is never trusted over the account);
 *  - guest: the cart in the query string (`lines=<id>.<qty>[.<seenPrice>],...`, product ids only, at most 50, parsed
 *    strictly), priced and thrown away; nothing about a guest is stored.
 * `promo` is the code the shopper typed (at most 64 characters; evaluated, never stored, and answered with ONE generic
 * failure for every reason, ADR 0032). Every request that carries one counts against a per-IP budget (`cart.promo.ip`);
 * over it the cart still loads and only the code check is refused.
 * `only` is `goods` or `codes`: the lines one checkout is about (ADR 0059).
 * `gov` is the governorate code the shopper chose for the delivery estimate; anything that is not a code shape is
 * ignored. Per-IP rate limited, fail open (ADR 0021).
 */
export const GET = handle(async (request: Request) => {
  const limited = await limitRequest(request, policies.cartRead);
  if (limited) return limited;
  catchUpAfterResponse();
  const params = new URL(request.url).searchParams;
  const gov = params.get("gov");
  const only = params.get("only");
  const session = hasSessionCookie(request.headers.get("cookie")) ? await getSession() : null;
  const rawPromo = params.get("promo");
  const promoCode = rawPromo !== null && rawPromo.length <= 64 ? rawPromo : rawPromo ? "!" : null;
  const promoIpLimited =
    promoCode !== null && promoCode !== ""
      ? !(await getLimiter().hit(policies.promoCheckIp, clientSubject(request.headers))).allowed
      : false;
  const view = await getCartView({
    promoCode,
    promoIpLimited,
    userId: session ? session.user.id : null,
    guestLines: parseLines(params.get("lines")),
    kind: only === "codes" || only === "goods" ? only : undefined,
    governorate: gov && gov.length <= 24 && GOVERNORATE.test(gov) ? gov : null,
  });
  return ok<CartView>(view, { headers: PRIVATE });
});
