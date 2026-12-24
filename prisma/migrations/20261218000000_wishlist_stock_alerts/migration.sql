-- M8a-2b: wishlist and back-in-stock alerts (ADR 0042): three tables, their indexes and foreign keys, three CHECKs.
--
-- HAND-WRITTEN. The Prisma schema engine cannot be downloaded in the sandbox this was written in, so this file was NOT
-- produced by `prisma migrate dev`. It follows Prisma's DDL and naming conventions so the schema should show no drift.
-- VERIFY LOCALLY (see README "Verifying a hand-written migration"):
--     npx prisma migrate dev
--     npx prisma migrate diff --from-config-datasource --to-schema prisma/schema --exit-code     (0 = identical)
--
-- Sections: 1 tables, 2 indexes, 3 foreign keys, 4 CHECK constraints and one partial index (not modelled by Prisma).

-- 1. Tables -------------------------------------------------------------------------------------------------------
CREATE TABLE "wishlist_item" (
    "userId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "wishlist_item_pkey" PRIMARY KEY ("userId","productId")
);

CREATE TABLE "stock_alert" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "locale" TEXT NOT NULL DEFAULT 'en',
    "createdAt" TIMESTAMP(3) NOT NULL,
    "notifiedAt" TIMESTAMP(3),

    CONSTRAINT "stock_alert_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "stock_alert_dispatch" (
    "productId" UUID NOT NULL,
    "lastSentAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stock_alert_dispatch_pkey" PRIMARY KEY ("productId")
);

-- 2. Indexes ------------------------------------------------------------------------------------------------------
CREATE INDEX "wishlist_item_userId_createdAt_idx" ON "wishlist_item"("userId", "createdAt");
CREATE INDEX "wishlist_item_productId_idx" ON "wishlist_item"("productId");
CREATE UNIQUE INDEX "stock_alert_userId_productId_key" ON "stock_alert"("userId", "productId");
CREATE INDEX "stock_alert_productId_idx" ON "stock_alert"("productId");

-- 3. Foreign keys -------------------------------------------------------------------------------------------------
ALTER TABLE "wishlist_item" ADD CONSTRAINT "wishlist_item_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "wishlist_item" ADD CONSTRAINT "wishlist_item_productId_fkey" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "stock_alert" ADD CONSTRAINT "stock_alert_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "stock_alert" ADD CONSTRAINT "stock_alert_productId_fkey" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "stock_alert_dispatch" ADD CONSTRAINT "stock_alert_dispatch_productId_fkey" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 4. CHECK constraints and a partial index (not modelled by Prisma) ------------------------------------------------
-- The email goes out in one of the two shop languages (adding a locale means widening this list with its message file).
ALTER TABLE "stock_alert" ADD CONSTRAINT "stock_alert_locale_check" CHECK ("locale" IN ('en', 'ar'));
-- notifiedAt NULL means the alert is waiting; when set it can never be earlier than the request (guards the order of times).
ALTER TABLE "stock_alert" ADD CONSTRAINT "stock_alert_notified_after_created_check" CHECK ("notifiedAt" IS NULL OR "notifiedAt" >= "createdAt");
-- The job looks for products that have waiting alerts; this keeps that scan small however many finished rows exist.
CREATE INDEX "stock_alert_waiting_idx" ON "stock_alert" ("productId") WHERE "notifiedAt" IS NULL;
