import { beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/visit/route";
import { countTraffic } from "@/server/repositories/traffic.repository";
import { createLimiter, defaultKeyFor } from "@/server/security/rate-limit/limiter";
import { postgresStore } from "@/server/security/rate-limit/stores";
import { clearCategoryCaches } from "@/server/services/category.service";
import { recordZeroResult } from "@/server/repositories/search.repository";
import { resetSitemapService } from "@/server/services/sitemap.service";
import { getTraffic, pruneOldTraffic, recordVisit } from "@/server/services/traffic.service";
import { db, makeProduct, resetData } from "./helpers";

const BROWSER = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140";
const NOW = new Date("2026-12-29T12:00:00Z");
// A new one for each test: it remembers who it refused, and the counters are wiped in between.
const freshLimiter = () =>
  createLimiter({ primary: null, fallback: postgresStore, keyFor: defaultKeyFor });
let limiter = freshLimiter();
const visit = (over: Partial<Parameters<typeof recordVisit>[0]> = {}) =>
  recordVisit(
    {
      path: "/",
      referrer: null,
      ownHost: "shop.example",
      ip: "203.0.113.9",
      userAgent: BROWSER,
      now: NOW,
      ...over,
    },
    { limiter },
  );
const rows = async () =>
  (await db().trafficDaily.findMany({ orderBy: [{ kind: "asc" }, { key: "asc" }] })).map((r) => [
    r.kind,
    r.key,
    r.count,
  ]);

beforeEach(async () => {
  await resetData();
  limiter = freshLimiter();
  clearCategoryCaches();
  resetSitemapService();
});

describe("counting a visit", () => {
  it("counts every page, and the person once a day with the site they came from", async () => {
    await makeProduct({ slug: "rtx-4060" });
    await visit({ referrer: "www.google.com.eg" });
    await visit({ path: "/p/rtx-4060" });
    await visit({ path: "/p/rtx-4060", referrer: "bing.com" });
    await visit({ path: "/p/made-up", ip: "203.0.113.10" });
    expect(await rows()).toEqual([
      ["page", "/", 1],
      ["page", "/p/rtx-4060", 2],
      ["page", "other", 1],
      ["source", "direct", 1],
      ["source", "google", 1],
    ]);
  });

  it("counts the same person again the next day", async () => {
    await visit();
    await visit({ now: new Date("2026-12-30T00:30:00Z") });
    expect(await db().trafficDaily.count({ where: { kind: "source" } })).toBe(2);
  });

  it("leaves robots out, and keeps nothing about a person", async () => {
    for (const userAgent of ["Googlebot/2.1", null])
      expect(await visit({ userAgent })).toBe("ignored");
    expect(await rows()).toEqual([]);
    await visit({ path: "/account/orders/0193-secret" });
    const kept = JSON.stringify([
      await db().trafficDaily.findMany(),
      await db().rateLimitCounter.findMany(),
    ]);
    for (const secret of ["203.0.113.9", "Mozilla", "0193-secret"])
      expect(kept).not.toContain(secret);
    expect(await rows()).toContainEqual(["page", "/account", 1]);
  });

  it("is right when many arrive at the same moment", async () => {
    const entry = [
      { kind: "page" as const, key: "/" },
      { kind: "source" as const, key: "direct" },
    ];
    await Promise.all(Array.from({ length: 25 }, () => countTraffic("2026-12-29", entry)));
    expect(await rows()).toEqual([
      ["page", "/", 25],
      ["source", "direct", 25],
    ]);
  });
});

describe("the numbers for the back office", () => {
  it("shows every day, the period before, names, and what people did not find", async () => {
    await makeProduct({ slug: "rtx-4060" });
    const on = (day: string, key: string, kind: "page" | "source" = "page") =>
      countTraffic(day, [{ kind, key }]);
    await on("2026-12-29", "/p/rtx-4060");
    await on("2026-12-29", "/p/rtx-4060");
    await on("2026-12-29", "google", "source");
    await on("2026-12-23", "/"); // the first of seven days
    await on("2026-12-22", "direct", "source"); // the last day of the period before
    await on("2026-12-22", "/");
    await recordZeroResult("steam deck", NOW);
    const t = await getTraffic(7, NOW);
    expect(t.series.map((d) => d.day)).toEqual(
      [23, 24, 25, 26, 27, 28, 29].map((d) => `2026-12-${d}`),
    );
    expect(t.totals).toEqual({ visitors: 1, views: 3, perVisitor: 3 });
    expect(t.before).toEqual({ visitors: 1, views: 1, perVisitor: 1 });
    expect(t.pages.map((p) => [p.path, p.count, p.title !== null])).toEqual([
      ["/p/rtx-4060", 2, true],
      ["/", 1, false],
    ]);
    expect(t.sources).toEqual([{ key: "google", count: 1 }]);
    expect(t.searches).toEqual([{ term: "steam deck", count: 1 }]);
  });

  it("forgets days older than a year and a bit", async () => {
    await countTraffic("2025-11-01", [{ kind: "page", key: "/" }]);
    await countTraffic("2026-01-01", [{ kind: "page", key: "/" }]);
    expect(await pruneOldTraffic(NOW)).toBe(1);
    expect(await db().trafficDaily.count()).toBe(1);
  });
});

describe("POST /api/visit", () => {
  const post = (body: unknown, headers: Record<string, string> = {}) =>
    POST(
      new Request("http://localhost/api/visit", {
        method: "POST",
        headers: { "content-type": "application/json", "user-agent": BROWSER, ...headers },
        body: JSON.stringify(body),
      }),
    );
  it("answers 204 whatever it counted, and refuses what is not a visit", async () => {
    expect((await post({ path: "/", referrer: "t.co" })).status).toBe(204);
    expect(
      (await post({ path: "/", referrer: null }, { origin: "https://evil.example" })).status,
    ).toBe(204);
    expect(await rows()).toEqual([
      ["page", "/", 1],
      ["source", "x", 1],
    ]);
    for (const bad of [
      { path: "https://evil.example", referrer: null },
      { path: "/?q=mona@x.com", referrer: null },
      {},
    ])
      expect((await post(bad)).status).toBe(422);
  });
});
