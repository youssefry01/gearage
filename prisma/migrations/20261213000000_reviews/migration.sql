-- M8a-1: reviews and ratings (ADR 0039): two tables, two product counters, indexes, foreign keys, CHECKs and triggers.
--
-- HAND-WRITTEN. The Prisma schema engine cannot be downloaded in the sandbox this was written in, so this file was NOT
-- produced by `prisma migrate dev`. It follows Prisma's DDL and naming conventions so the schema should show no drift.
-- VERIFY LOCALLY (see README "Verifying a hand-written migration"):
--     npx prisma migrate dev
--     npx prisma migrate diff --from-config-datasource --to-schema prisma/schema --exit-code     (0 = identical)
--
-- Sections: 1 enum and tables, 2 product counters, 3 indexes, 4 foreign keys, 5 CHECKs, 6 triggers (not modelled by Prisma).

-- 1. Enum and tables ----------------------------------------------------------------------------------------------
CREATE TYPE "ReviewStatus" AS ENUM ('PUBLISHED', 'HIDDEN');

CREATE TABLE "review" (
    "id" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "rating" INTEGER NOT NULL,
    "title" TEXT,
    "body" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "status" "ReviewStatus" NOT NULL DEFAULT 'PUBLISHED',
    "moderatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "editedAt" TIMESTAMP(3),

    CONSTRAINT "review_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "review_vote" (
    "reviewId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "review_vote_pkey" PRIMARY KEY ("reviewId","userId")
);

-- 2. Product counters ---------------------------------------------------------------------------------------------
ALTER TABLE "product" ADD COLUMN "reviewCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "ratingSum" INTEGER NOT NULL DEFAULT 0;

-- 3. Indexes ------------------------------------------------------------------------------------------------------
CREATE UNIQUE INDEX "review_productId_userId_key" ON "review"("productId", "userId");
CREATE INDEX "review_productId_status_createdAt_idx" ON "review"("productId", "status", "createdAt");
CREATE INDEX "review_userId_createdAt_idx" ON "review"("userId", "createdAt");
CREATE INDEX "review_vote_userId_idx" ON "review_vote"("userId");
CREATE INDEX "product_reviewCount_idx" ON "product"("reviewCount");

-- 4. Foreign keys -------------------------------------------------------------------------------------------------
ALTER TABLE "review" ADD CONSTRAINT "review_productId_fkey" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "review" ADD CONSTRAINT "review_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "review_vote" ADD CONSTRAINT "review_vote_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "review"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "review_vote" ADD CONSTRAINT "review_vote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 5. CHECK constraints --------------------------------------------------------------------------------------------
ALTER TABLE "review"
  ADD CONSTRAINT "review_rating_chk" CHECK ("rating" BETWEEN 1 AND 5),
  ADD CONSTRAINT "review_title_chk" CHECK ("title" IS NULL OR char_length("title") BETWEEN 1 AND 100),
  ADD CONSTRAINT "review_body_chk" CHECK (char_length("body") BETWEEN 10 AND 2000),
  ADD CONSTRAINT "review_language_chk" CHECK ("language" IN ('en', 'ar')),
  ADD CONSTRAINT "review_moderated_chk" CHECK (("status" = 'PUBLISHED') OR ("moderatedAt" IS NOT NULL));

ALTER TABLE "product"
  ADD CONSTRAINT "product_rating_chk" CHECK (
    "reviewCount" >= 0 AND "ratingSum" >= "reviewCount" AND "ratingSum" <= 5 * "reviewCount");

-- 6. Triggers -----------------------------------------------------------------------------------------------------
-- The product counters are DERIVED from the published reviews by this trigger and by nothing else, so they cannot
-- drift (a DB test recomputes them from scratch after random edits).
CREATE FUNCTION "fn_review_refresh_product"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE pid uuid;
BEGIN
  pid := COALESCE(NEW."productId", OLD."productId");
  UPDATE "product" p
     SET "reviewCount" = s."c", "ratingSum" = s."t"
    FROM (SELECT count(*)::int AS "c", COALESCE(sum("rating"), 0)::int AS "t"
            FROM "review" WHERE "productId" = pid AND "status" = 'PUBLISHED') s
   WHERE p."id" = pid;
  RETURN NULL;
END $$;
CREATE TRIGGER "trg_review_refresh_product" AFTER INSERT OR DELETE OR UPDATE OF "rating", "status" ON "review"
  FOR EACH ROW EXECUTE FUNCTION "fn_review_refresh_product"();

-- A review never moves to another product or another author.
CREATE FUNCTION "fn_review_guard"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."productId" IS DISTINCT FROM OLD."productId" OR NEW."userId" IS DISTINCT FROM OLD."userId" THEN
    RAISE EXCEPTION 'A review cannot change its product or its author' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "trg_review_guard" BEFORE UPDATE OF "productId", "userId" ON "review"
  FOR EACH ROW EXECUTE FUNCTION "fn_review_guard"();

-- Nobody votes on their own review.
CREATE FUNCTION "fn_review_vote_guard"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM "review" r WHERE r."id" = NEW."reviewId" AND r."userId" = NEW."userId") THEN
    RAISE EXCEPTION 'Nobody can vote on their own review' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "trg_review_vote_guard" BEFORE INSERT ON "review_vote"
  FOR EACH ROW EXECUTE FUNCTION "fn_review_vote_guard"();
