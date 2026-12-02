-- M6a-3: promo codes (ADR 0032): one enum, three tables, their indexes and foreign keys, and CHECK constraints.
--
-- HAND-WRITTEN. The Prisma schema engine cannot be downloaded in the sandbox this was written in, so this file was NOT
-- produced by `prisma migrate dev`. It follows Prisma's DDL and naming conventions so the schema should show no drift.
-- VERIFY LOCALLY (see README "Verifying a hand-written migration"):
--     npx prisma migrate dev
--     npx prisma migrate diff --from-config-datasource --to-schema prisma/schema --exit-code     (0 = identical)
--
-- Sections: 1 enum, 2 tables, 3 indexes, 4 foreign keys, 5 CHECK constraints (not modelled by Prisma).

-- 1. Enum ---------------------------------------------------------------------------------------------------------
CREATE TYPE "PromoKind" AS ENUM ('PERCENT', 'FIXED');

-- 2. Tables -------------------------------------------------------------------------------------------------------
CREATE TABLE "promo_code" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "kind" "PromoKind" NOT NULL,
    "value" INTEGER NOT NULL,
    "minOrder" INTEGER,
    "maxDiscount" INTEGER,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3),
    "usageLimit" INTEGER,
    "perUserLimit" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "promo_code_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "promo_code_category" (
    "promoCodeId" UUID NOT NULL,
    "categoryId" UUID NOT NULL,

    CONSTRAINT "promo_code_category_pkey" PRIMARY KEY ("promoCodeId","categoryId")
);

CREATE TABLE "promo_redemption" (
    "id" UUID NOT NULL,
    "promoCodeId" UUID NOT NULL,
    "userId" UUID,
    "orderId" UUID NOT NULL,
    "amount" INTEGER NOT NULL,
    "redeemedAt" TIMESTAMP(3) NOT NULL,
    "releasedAt" TIMESTAMP(3),

    CONSTRAINT "promo_redemption_pkey" PRIMARY KEY ("id")
);

-- 3. Indexes ------------------------------------------------------------------------------------------------------
CREATE UNIQUE INDEX "promo_code_code_key" ON "promo_code"("code");
CREATE INDEX "promo_code_category_categoryId_idx" ON "promo_code_category"("categoryId");
CREATE UNIQUE INDEX "promo_redemption_orderId_key" ON "promo_redemption"("orderId");
CREATE INDEX "promo_redemption_promoCodeId_userId_idx" ON "promo_redemption"("promoCodeId", "userId");

-- 4. Foreign keys -------------------------------------------------------------------------------------------------
ALTER TABLE "promo_code_category" ADD CONSTRAINT "promo_code_category_promoCodeId_fkey" FOREIGN KEY ("promoCodeId") REFERENCES "promo_code"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- RESTRICT: a category cannot vanish from under a restricted code (it would silently become a store-wide code).
ALTER TABLE "promo_code_category" ADD CONSTRAINT "promo_code_category_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- RESTRICT: a code that has been used is deactivated, never deleted.
ALTER TABLE "promo_redemption" ADD CONSTRAINT "promo_redemption_promoCodeId_fkey" FOREIGN KEY ("promoCodeId") REFERENCES "promo_code"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- SET NULL: deleting an account keeps the global count right.
ALTER TABLE "promo_redemption" ADD CONSTRAINT "promo_redemption_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- 5. CHECK constraints (not modelled by Prisma) -------------------------------------------------------------------
-- The code is stored upper-case: 3 to 32 of A-Z, 0-9, "_" and "-", starting with a letter or digit.
ALTER TABLE "promo_code" ADD CONSTRAINT "promo_code_code_check" CHECK ("code" ~ '^[A-Z0-9][A-Z0-9_-]{2,31}$');
ALTER TABLE "promo_code" ADD CONSTRAINT "promo_code_description_check" CHECK (char_length(btrim("description")) BETWEEN 1 AND 200);
-- A percentage is 1..10000 basis points; a fixed amount is at least one piastre.
ALTER TABLE "promo_code" ADD CONSTRAINT "promo_code_value_check" CHECK (("kind" = 'PERCENT' AND "value" BETWEEN 1 AND 10000) OR ("kind" = 'FIXED' AND "value" >= 1));
ALTER TABLE "promo_code" ADD CONSTRAINT "promo_code_min_order_check" CHECK ("minOrder" IS NULL OR "minOrder" >= 0);
-- A cap only makes sense on a percentage.
ALTER TABLE "promo_code" ADD CONSTRAINT "promo_code_max_discount_check" CHECK ("maxDiscount" IS NULL OR ("kind" = 'PERCENT' AND "maxDiscount" >= 1));
ALTER TABLE "promo_code" ADD CONSTRAINT "promo_code_window_check" CHECK ("expiresAt" IS NULL OR "expiresAt" > "startsAt");
ALTER TABLE "promo_code" ADD CONSTRAINT "promo_code_limits_check" CHECK (("usageLimit" IS NULL OR "usageLimit" >= 1) AND ("perUserLimit" IS NULL OR "perUserLimit" >= 1));
ALTER TABLE "promo_redemption" ADD CONSTRAINT "promo_redemption_amount_check" CHECK ("amount" >= 0);
ALTER TABLE "promo_redemption" ADD CONSTRAINT "promo_redemption_released_check" CHECK ("releasedAt" IS NULL OR "releasedAt" >= "redeemedAt");
