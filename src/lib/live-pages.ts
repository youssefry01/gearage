/**
 * Categories and products are cached under their address without a query (ADR 0058). A query that changes the page is
 * answered by the same page under `/live`, which nobody sees. Marks that ads and newsletters add change nothing, so
 * those visitors get the cached page too.
 */
const PAGE = /^\/[a-z]{2,3}(?:-[a-z]{2,4})?\/(c|p)\/./i;
const LIVE = /^(\/[^/]+)\/live(\/.*)$/;
const REVIEWS = new Set(["rsort", "rpage"]);
const TRACKING = /^(utm_|mc_|_)|^(gclid|gbraid|wbraid|fbclid|msclkid|ttclid|igshid|srsltid|ref)$/;

/** Where to answer this address from, or null for the page itself. */
export function livePath(pathname: string, query: URLSearchParams): string | null {
  const kind = PAGE.exec(pathname)?.[1];
  if (!kind) return null;
  const changes = [...query.keys()].some((k) =>
    kind === "p" ? REVIEWS.has(k) : !TRACKING.test(k),
  );
  return changes ? pathname.replace(/^(\/[^/]+)/, "$1/live") : null;
}

/** The address shoppers know, for someone who typed the inner one; null for every other address. */
export function publicPath(pathname: string): string | null {
  const m = LIVE.exec(pathname);
  return m ? `${m[1]}${m[2]}` : null;
}
