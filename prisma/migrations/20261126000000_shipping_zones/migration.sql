-- M6a-1: shipping zones (ADR 0030): two tables, their index and foreign key, and CHECK constraints.
--
-- HAND-WRITTEN. The Prisma schema engine cannot be downloaded in the sandbox this was written in, so this file was NOT
-- produced by `prisma migrate dev`. It follows Prisma's DDL and naming conventions so the schema should show no drift.
-- VERIFY LOCALLY (see README "Verifying a hand-written migration"):
--     npx prisma migrate dev
--     npx prisma migrate diff --from-config-datasource --to-schema prisma/schema --exit-code     (0 = identical)
--
-- Sections: 1 tables, 2 indexes, 3 foreign key, 4 CHECK constraints (not modelled by Prisma).

-- 1. Tables -------------------------------------------------------------------------------------------------------
CREATE TABLE "shipping_zone" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameAr" TEXT NOT NULL,
    "fee" INTEGER NOT NULL,
    "etaMinDays" INTEGER NOT NULL,
    "etaMaxDays" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shipping_zone_pkey" PRIMARY KEY ("id")
);

-- The governorate code is the primary key: a governorate can be in only one zone.
CREATE TABLE "shipping_zone_governorate" (
    "governorate" TEXT NOT NULL,
    "zoneId" UUID NOT NULL,

    CONSTRAINT "shipping_zone_governorate_pkey" PRIMARY KEY ("governorate")
);

-- 2. Indexes ------------------------------------------------------------------------------------------------------
CREATE UNIQUE INDEX "shipping_zone_code_key" ON "shipping_zone"("code");
CREATE INDEX "shipping_zone_governorate_zoneId_idx" ON "shipping_zone_governorate"("zoneId");

-- 3. Foreign key --------------------------------------------------------------------------------------------------
ALTER TABLE "shipping_zone_governorate" ADD CONSTRAINT "shipping_zone_governorate_zoneId_fkey" FOREIGN KEY ("zoneId") REFERENCES "shipping_zone"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 4. CHECK constraints (not modelled by Prisma) -------------------------------------------------------------------
-- Machine key: lower-case words and digits joined by hyphens.
ALTER TABLE "shipping_zone" ADD CONSTRAINT "shipping_zone_code_check" CHECK ("code" ~ '^[a-z][a-z0-9]*(-[a-z0-9]+)*$' AND char_length("code") <= 40);
ALTER TABLE "shipping_zone" ADD CONSTRAINT "shipping_zone_name_check" CHECK (char_length(btrim("nameEn")) BETWEEN 1 AND 80 AND char_length(btrim("nameAr")) BETWEEN 1 AND 80);
-- A fee is never negative. The delivery estimate is at least one working day, max is not below min, and at most 60 days.
ALTER TABLE "shipping_zone" ADD CONSTRAINT "shipping_zone_fee_check" CHECK ("fee" >= 0);
ALTER TABLE "shipping_zone" ADD CONSTRAINT "shipping_zone_eta_check" CHECK ("etaMinDays" >= 1 AND "etaMaxDays" >= "etaMinDays" AND "etaMaxDays" <= 60);
-- Same shape rule as address.governorate: which codes exist is application data, the database checks the shape only.
ALTER TABLE "shipping_zone_governorate" ADD CONSTRAINT "shipping_zone_governorate_check" CHECK ("governorate" ~ '^[a-z]+(-[a-z]+)*$' AND char_length("governorate") <= 24);
