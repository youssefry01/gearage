-- Visits as plain numbers per UTC day (ADR 0057). 'source': people, by where they came from (their sum is the visitors of
-- the day). 'page': page views, by page. Nothing about a person is stored.
CREATE TABLE "traffic_daily" (
  "day" DATE NOT NULL,
  "kind" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "count" INTEGER NOT NULL DEFAULT 1,
  CONSTRAINT "traffic_daily_pkey" PRIMARY KEY ("day", "kind", "key"),
  CONSTRAINT "traffic_daily_kind_check" CHECK ("kind" IN ('source', 'page')),
  CONSTRAINT "traffic_daily_key_check" CHECK (char_length("key") BETWEEN 1 AND 200),
  CONSTRAINT "traffic_daily_count_check" CHECK ("count" > 0)
);
