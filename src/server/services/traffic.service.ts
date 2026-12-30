import type { LocalText } from "@/i18n/text";
import { routes } from "@/config/routes";
import { policies } from "@/domain/rate-limit";
import { pageKey, visitSource } from "@/domain/traffic";
import { isLikelyBot, utcDay } from "@/domain/visitor";
import { topZeroResults } from "@/server/repositories/search.repository";
import * as repo from "@/server/repositories/traffic.repository";
import { hmacHex } from "@/server/security/keys";
import { getLimiter, type Limiter } from "@/server/security/rate-limit/limiter";
import { getCategory } from "./category.service";
import { sitemapPaths } from "./sitemap.service";

export type VisitInput = {
  /** Without the language. */
  path: string;
  /** The address of the page before ours; only with the first page of a visit. */
  referrer: string | null;
  ownHost: string;
  ip: string;
  userAgent: string | null;
  now?: Date;
};

/** The store's pages: what the sitemap lists, and its fixed addresses. */
async function knownPages(): Promise<ReadonlySet<string>> {
  const { value } = await sitemapPaths();
  return new Set([...Object.values(routes), ...value.map((p) => p.path || "/")]);
}

/**
 * Counts a page view, and the person once a day (ADR 0057). The person is recognized as for product views (ADR 0023): a
 * keyed hash that changes every day and is only the key of a short-lived counter, never part of the numbers. Bots are
 * skipped, and whatever goes wrong only means that a visit is not counted.
 */
export async function recordVisit(
  input: VisitInput,
  deps: { limiter?: Limiter } = {},
): Promise<"counted" | "ignored"> {
  if (isLikelyBot(input.userAgent)) return "ignored";
  const day = utcDay(input.now ?? new Date());
  const visitor = hmacHex("traffic-visitor", `${input.ip}|${input.userAgent ?? ""}`, day);
  const first = await (deps.limiter ?? getLimiter()).hit(policies.visitorDaily, visitor);
  const entries: { kind: repo.TrafficKind; key: string }[] = [
    { kind: "page", key: pageKey(input.path, await knownPages()) },
  ];
  if (first.allowed && !first.unavailable)
    entries.push({ kind: "source", key: visitSource(input.referrer, input.ownHost) });
  await repo.countTraffic(day, entries);
  return "counted";
}

const DAY = 86_400_000;
/** Long enough to compare a season with the one a year before. */
const KEPT_DAYS = 400;
export const pruneOldTraffic = (now = new Date()) =>
  repo.pruneTraffic(utcDay(new Date(now.getTime() - KEPT_DAYS * DAY)));

type Bilingual = LocalText;
export type TrafficPage = { path: string; count: number; title: Bilingual | null };

/** Products and categories by name; the page itself names the fixed ones. */
async function withTitles(rows: { key: string; count: number }[]): Promise<TrafficPage[]> {
  const slug = (path: string) => (path.startsWith("/p/") ? path.slice(3) : null);
  const products = new Map(
    (await repo.titlesOfSlugs(rows.flatMap((r) => slug(r.key) ?? []))).map((p) => [
      p.slug,
      { en: p.titleEn, ar: p.titleAr },
    ]),
  );
  return Promise.all(
    rows.map(async ({ key: path, count }) => {
      const s = slug(path);
      const category = path.startsWith("/c/") ? await getCategory(path.slice(3).split("/")) : null;
      return { path, count, title: (s && products.get(s)) || category?.node.name || null };
    }),
  );
}

/** The numbers of the last `days` days next to the ones before them. */
export async function getTraffic(days: number, now = new Date()) {
  const at = (back: number) => utcDay(new Date(now.getTime() - back * DAY));
  const from = at(days - 1);
  const [all, sources, pages, searches] = await Promise.all([
    repo.trafficByDay(at(2 * days - 1), at(0)),
    repo.topTraffic("source", from, 10),
    repo.topTraffic("page", from, 10),
    topZeroResults(from, 10),
  ]);
  const series = all.slice(-days);
  const sum = (rows: readonly repo.TrafficDay[]) => {
    const visitors = rows.reduce((n, r) => n + r.visitors, 0);
    const views = rows.reduce((n, r) => n + r.views, 0);
    return { visitors, views, perVisitor: visitors ? views / visitors : 0 };
  };
  return {
    series,
    totals: sum(series),
    before: sum(all.slice(0, -days)),
    sources,
    pages: await withTitles(pages),
    searches,
  };
}
