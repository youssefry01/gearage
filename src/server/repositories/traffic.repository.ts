import { getDb } from "@/server/db/client";

type Db = Pick<ReturnType<typeof getDb>, "$queryRaw" | "$executeRaw">;
export type TrafficKind = "source" | "page";

/** One more for each of these on this UTC day. One statement, right under any number of visits at once. */
export async function countTraffic(
  day: string,
  entries: readonly { kind: TrafficKind; key: string }[],
  db: Db = getDb(),
): Promise<void> {
  await db.$executeRaw`
    INSERT INTO "traffic_daily" ("day", "kind", "key", "count")
    SELECT ${day}::date, e.kind, e.key, 1
    FROM unnest(${entries.map((e) => e.kind)}::text[], ${entries.map((e) => e.key)}::text[]) AS e(kind, key)
    ORDER BY e.kind, e.key
    ON CONFLICT ("day", "kind", "key") DO UPDATE SET "count" = "traffic_daily"."count" + 1`;
}

export type TrafficDay = { day: string; visitors: number; views: number };

/** Every day from `from` to `to`, also the ones without a visit. */
export const trafficByDay = (
  from: string,
  to: string,
  db: Db = getDb(),
): Promise<TrafficDay[]> => db.$queryRaw<TrafficDay[]>`
    SELECT to_char(d.day, 'YYYY-MM-DD') AS day,
           COALESCE(SUM(t."count") FILTER (WHERE t."kind" = 'source'), 0)::int AS visitors,
           COALESCE(SUM(t."count") FILTER (WHERE t."kind" = 'page'), 0)::int AS views
    FROM generate_series(${from}::date, ${to}::date, interval '1 day') AS d(day)
    LEFT JOIN "traffic_daily" t ON t."day" = d.day::date
    GROUP BY d.day ORDER BY d.day`;

export const topTraffic = (
  kind: TrafficKind,
  from: string,
  take: number,
  db: Db = getDb(),
): Promise<{ key: string; count: number }[]> => db.$queryRaw<{ key: string; count: number }[]>`
    SELECT "key", SUM("count")::int AS count FROM "traffic_daily"
    WHERE "kind" = ${kind} AND "day" >= ${from}::date
    GROUP BY "key" ORDER BY SUM("count") DESC, "key" LIMIT ${take}`;

export const titlesOfSlugs = (slugs: readonly string[]) =>
  getDb().product.findMany({
    where: { slug: { in: [...slugs] }, deletedAt: null },
    select: { slug: true, titleEn: true, titleAr: true },
  });

export const pruneTraffic = (beforeDay: string, db: Db = getDb()): Promise<number> =>
  db.$executeRaw`DELETE FROM "traffic_daily" WHERE "day" < ${beforeDay}::date`;
