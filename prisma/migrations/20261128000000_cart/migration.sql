-- M6a-2: the signed-in cart (ADR 0031): two tables, their indexes and foreign keys, and CHECK constraints.
--
-- HAND-WRITTEN. The Prisma schema engine cannot be downloaded in the sandbox this was written in, so this file was NOT
-- produced by `prisma migrate dev`. It follows Prisma's DDL and naming conventions so the schema should show no drift.
-- VERIFY LOCALLY (see README "Verifying a hand-written migration"):
--     npx prisma migrate dev
--     npx prisma migrate diff --from-config-datasource --to-schema prisma/schema --exit-code     (0 = identical)
--
-- Sections: 1 tables, 2 indexes, 3 foreign keys, 4 CHECK constraints (not modelled by Prisma).

-- 1. Tables -------------------------------------------------------------------------------------------------------
CREATE TABLE "cart" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cart_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "cart_item" (
    "id" UUID NOT NULL,
    "cartId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,
    "seenPrice" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cart_item_pkey" PRIMARY KEY ("id")
);

-- 2. Indexes ------------------------------------------------------------------------------------------------------
-- One cart per person; one line per product per cart.
CREATE UNIQUE INDEX "cart_userId_key" ON "cart"("userId");
CREATE UNIQUE INDEX "cart_item_cartId_productId_key" ON "cart_item"("cartId", "productId");
CREATE INDEX "cart_item_productId_idx" ON "cart_item"("productId");

-- 3. Foreign keys -------------------------------------------------------------------------------------------------
ALTER TABLE "cart" ADD CONSTRAINT "cart_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "cart_item" ADD CONSTRAINT "cart_item_cartId_fkey" FOREIGN KEY ("cartId") REFERENCES "cart"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "cart_item" ADD CONSTRAINT "cart_item_productId_fkey" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 4. CHECK constraints (not modelled by Prisma) -------------------------------------------------------------------
-- The per-line cap is 10 units (domain/stock MAX_LINE_QUANTITY); a line with 0 units does not exist (it is deleted).
ALTER TABLE "cart_item" ADD CONSTRAINT "cart_item_quantity_check" CHECK ("quantity" BETWEEN 1 AND 10);
-- A price is never negative.
ALTER TABLE "cart_item" ADD CONSTRAINT "cart_item_seen_price_check" CHECK ("seenPrice" IS NULL OR "seenPrice" >= 0);
