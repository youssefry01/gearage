-- Baseline: extensions + store settings.
-- Hand-written SQL that follows Prisma's DDL and naming conventions. Drift check: see README, "Migrations".
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- CreateTable
CREATE TABLE "store_setting" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "store_setting_pkey" PRIMARY KEY ("key")
);
