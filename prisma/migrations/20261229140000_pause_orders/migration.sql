-- Staff can stop orders for one product without taking it out of the store (ADR 0055).
ALTER TABLE "product" ADD COLUMN "ordersPaused" BOOLEAN NOT NULL DEFAULT false;

-- Same view as before with one more column. A paused product counts as 0 available, and so does every bundle with it, so
-- the cart, the checkout, the lists and the stock emails follow by themselves; "ordersPaused" lets them say why.
CREATE OR REPLACE VIEW "product_availability" AS
WITH reserved AS (
  SELECT "productId", SUM("quantity")::BIGINT AS qty
  FROM "stock_reservation"
  WHERE "status" = 'ACTIVE' AND "expiresAt" > timezone('UTC', now())
  GROUP BY "productId"
),
stock AS (
  SELECT p."id" AS "productId",
         (p."status" = 'ACTIVE' AND p."deletedAt" IS NULL) AS sellable,
         p."ordersPaused" AS paused,
         CASE WHEN p."ordersPaused" THEN 0
              ELSE GREATEST(COALESCE(i."onHand", 0) - COALESCE(r.qty, 0), 0) END::BIGINT AS available
  FROM "product" p
  LEFT JOIN "inventory" i ON i."productId" = p."id"
  LEFT JOIN reserved r ON r."productId" = p."id"
  WHERE p."type" = 'PHYSICAL'
)
SELECT s."productId", s.available, s.paused AS "ordersPaused" FROM stock s
UNION ALL
SELECT b."id",
       CASE WHEN b."ordersPaused" THEN 0
            ELSE COALESCE(MIN(CASE WHEN s.sellable THEN s.available / bi."quantity" ELSE 0 END), 0) END::BIGINT,
       b."ordersPaused" OR BOOL_OR(s.paused)
FROM "product" b
JOIN "bundle_item" bi ON bi."bundleId" = b."id"
JOIN stock s ON s."productId" = bi."componentId"
WHERE b."type" = 'BUNDLE'
GROUP BY b."id", b."ordersPaused"
UNION ALL
SELECT b."id", 0::BIGINT, b."ordersPaused"
FROM "product" b
WHERE b."type" = 'BUNDLE' AND NOT EXISTS (SELECT 1 FROM "bundle_item" x WHERE x."bundleId" = b."id")
UNION ALL
SELECT p."id", CASE WHEN p."ordersPaused" THEN 0::BIGINT END, p."ordersPaused"
FROM "product" p WHERE p."type" IN ('GIFT_CARD', 'DIGITAL');
