-- Gift cards (ADR 0059): encrypted codes, orders without a parcel, orders paid by transfer, and problem reports.
--
-- Sections: 1 orders, 2 codes, 3 problem reports, 4 stock of gift cards, 5 guards.

-- 1. Orders -------------------------------------------------------------------------------------------------------
-- An order holds either goods or gift cards, never both: gift cards need no address, are always prepaid and arrive at once.
ALTER TABLE "customer_order"
  ADD COLUMN "digital" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "payBefore" TIMESTAMP(3),
  ADD COLUMN "codeTermsAcceptedAt" TIMESTAMP(3),
  ALTER COLUMN "shipName" DROP NOT NULL,
  ALTER COLUMN "shipPhone" DROP NOT NULL,
  ALTER COLUMN "shipGovernorate" DROP NOT NULL,
  ALTER COLUMN "shipCity" DROP NOT NULL,
  ALTER COLUMN "shipArea" DROP NOT NULL,
  ALTER COLUMN "shipStreet" DROP NOT NULL,
  ALTER COLUMN "shipBuilding" DROP NOT NULL,
  ALTER COLUMN "shippingZoneCode" DROP NOT NULL,
  ALTER COLUMN "etaMinDays" DROP NOT NULL,
  ALTER COLUMN "etaMaxDays" DROP NOT NULL;

ALTER TABLE "customer_order" ADD CONSTRAINT "customer_order_kind_check" CHECK (
  CASE WHEN "digital" THEN
    num_nonnulls("shipName", "shipPhone", "shipGovernorate", "shipCity", "shipArea", "shipStreet", "shipBuilding", "shipFloor",
                 "shipApartment", "shipLandmark", "shippingZoneCode", "etaMinDays", "etaMaxDays") = 0
    AND "shippingFee" = 0 AND "paymentMethod" <> 'COD' AND "codeTermsAcceptedAt" IS NOT NULL
    AND "status" IN ('PENDING', 'DELIVERED', 'CANCELLED')
  ELSE
    num_nulls("shipName", "shipPhone", "shipGovernorate", "shipCity", "shipArea", "shipStreet", "shipBuilding",
              "shippingZoneCode", "etaMinDays", "etaMaxDays") = 0
  END);
-- A transfer always says until when it is waited for; nothing else needs it.
ALTER TABLE "customer_order" ADD CONSTRAINT "customer_order_pay_before_check"
  CHECK (("paymentMethod" = 'TRANSFER') = ("payBefore" IS NOT NULL));
CREATE INDEX "customer_order_paymentStatus_payBefore_idx" ON "customer_order"("paymentStatus", "payBefore");

CREATE FUNCTION "order_item_kind_guard"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (NEW."type" = 'GIFT_CARD') IS DISTINCT FROM (SELECT "digital" FROM "customer_order" WHERE "id" = NEW."orderId") THEN
    RAISE EXCEPTION 'an order holds either goods or gift cards' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "order_item_kind_trg" BEFORE INSERT ON "order_item" FOR EACH ROW EXECUTE FUNCTION "order_item_kind_guard"();

-- Staff confirm a transfer with its reference: a payment by "manual". The reference is unique, so one transfer cannot pay twice.
ALTER TABLE "payment" DROP CONSTRAINT "payment_provider_check";
ALTER TABLE "payment" ADD CONSTRAINT "payment_provider_check" CHECK ("provider" IN ('paymob', 'mock', 'manual'));

-- 2. Codes --------------------------------------------------------------------------------------------------------
CREATE TYPE "GiftCodeStatus" AS ENUM ('AVAILABLE', 'SOLD', 'WITHDRAWN');

CREATE TABLE "gift_code" (
    "id" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "sealed" TEXT NOT NULL,
    "fingerprint" TEXT NOT NULL,
    "hint" TEXT NOT NULL,
    "status" "GiftCodeStatus" NOT NULL DEFAULT 'AVAILABLE',
    "orderItemId" UUID,
    "soldAt" TIMESTAMP(3),
    "firstViewedAt" TIMESTAMP(3),
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "withdrawnReason" TEXT,
    "addedById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gift_code_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "gift_code_fingerprint_key" ON "gift_code"("fingerprint");
CREATE UNIQUE INDEX "gift_code_productId_reference_key" ON "gift_code"("productId", "reference");
CREATE INDEX "gift_code_productId_status_createdAt_idx" ON "gift_code"("productId", "status", "createdAt");
CREATE INDEX "gift_code_orderItemId_idx" ON "gift_code"("orderItemId");
ALTER TABLE "gift_code" ADD CONSTRAINT "gift_code_productId_fkey" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "gift_code" ADD CONSTRAINT "gift_code_orderItemId_fkey" FOREIGN KEY ("orderItemId") REFERENCES "order_item"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- A code belongs to a buyer exactly while it is sold; only a buyer's code can have been seen.
ALTER TABLE "gift_code" ADD CONSTRAINT "gift_code_state_check" CHECK (
  ("status" = 'SOLD') = ("orderItemId" IS NOT NULL) AND ("status" = 'SOLD') = ("soldAt" IS NOT NULL)
  AND ("status" = 'SOLD' OR "firstViewedAt" IS NULL) AND ("firstViewedAt" IS NULL) = ("viewCount" = 0) AND "viewCount" >= 0
  AND ("status" = 'WITHDRAWN') = ("withdrawnReason" IS NOT NULL));
ALTER TABLE "gift_code" ADD CONSTRAINT "gift_code_text_check" CHECK (
  char_length(btrim("reference")) BETWEEN 1 AND 80 AND "fingerprint" ~ '^[0-9a-f]{64}$' AND "sealed" ~ '^v[0-9]+\.'
  AND char_length("hint") BETWEEN 1 AND 4);

-- 3. Problem reports ----------------------------------------------------------------------------------------------
CREATE TYPE "CodeProblemReason" AS ENUM ('ALREADY_USED', 'INVALID', 'WRONG_REGION', 'WRONG_VALUE', 'OTHER');
CREATE TYPE "CodeProblemStatus" AS ENUM ('OPEN', 'WAITING', 'REPLACED', 'REFUNDED', 'REJECTED');

CREATE TABLE "code_problem" (
    "id" UUID NOT NULL,
    "number" SERIAL NOT NULL,
    "codeId" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "userId" UUID,
    "reason" "CodeProblemReason" NOT NULL,
    "details" TEXT NOT NULL,
    "videoUrl" TEXT,
    "status" "CodeProblemStatus" NOT NULL DEFAULT 'OPEN',
    "reply" TEXT,
    "replacementId" UUID,
    "refundAmount" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "closedAt" TIMESTAMP(3),

    CONSTRAINT "code_problem_pkey" PRIMARY KEY ("id")
);
ALTER SEQUENCE "code_problem_number_seq" START WITH 1001 RESTART;
CREATE UNIQUE INDEX "code_problem_number_key" ON "code_problem"("number");
CREATE UNIQUE INDEX "code_problem_replacementId_key" ON "code_problem"("replacementId");
CREATE INDEX "code_problem_codeId_idx" ON "code_problem"("codeId");
CREATE INDEX "code_problem_orderId_idx" ON "code_problem"("orderId");
CREATE INDEX "code_problem_userId_idx" ON "code_problem"("userId");
CREATE INDEX "code_problem_status_createdAt_idx" ON "code_problem"("status", "createdAt");
-- One open report per code (not modelled by Prisma).
CREATE UNIQUE INDEX "code_problem_open_uq" ON "code_problem"("codeId") WHERE "status" IN ('OPEN', 'WAITING');
ALTER TABLE "code_problem" ADD CONSTRAINT "code_problem_codeId_fkey" FOREIGN KEY ("codeId") REFERENCES "gift_code"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "code_problem" ADD CONSTRAINT "code_problem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "customer_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "code_problem" ADD CONSTRAINT "code_problem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "code_problem" ADD CONSTRAINT "code_problem_replacementId_fkey" FOREIGN KEY ("replacementId") REFERENCES "gift_code"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "code_problem" ADD CONSTRAINT "code_problem_state_check" CHECK (
  ("status" = 'REPLACED') = ("replacementId" IS NOT NULL) AND ("status" = 'REFUNDED') = ("refundAmount" IS NOT NULL)
  AND ("status" IN ('OPEN', 'WAITING')) = ("closedAt" IS NULL) AND ("refundAmount" IS NULL OR "refundAmount" >= 1)
  AND ("videoUrl" IS NULL OR "videoUrl" LIKE 'https://%') AND char_length("details") <= 2000);

-- 4. Stock of gift cards ------------------------------------------------------------------------------------------
-- A gift card's stock is its free codes. It uses the same rows as goods, so holding, selling and giving back work the same.
CREATE OR REPLACE FUNCTION "fn_inventory_guard"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (SELECT "type" FROM "product" WHERE "id" = NEW."productId") NOT IN ('PHYSICAL', 'GIFT_CARD') THEN
    RAISE EXCEPTION 'inventory rows are only allowed for PHYSICAL products and gift cards' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;

-- Same columns as before; gift cards count like goods.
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
  WHERE p."type" IN ('PHYSICAL', 'GIFT_CARD')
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
FROM "product" p WHERE p."type" = 'DIGITAL';

-- 5. Guards -------------------------------------------------------------------------------------------------------
-- Checked when a transaction commits: the stock number of a gift card IS the number of its free codes. The store can
-- therefore never sell a code it does not have, whatever a mistake in the code or a hand-made correction does.
CREATE FUNCTION "gift_code_check_stock"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  stock BIGINT;
  free BIGINT;
BEGIN
  IF (SELECT "type" FROM "product" WHERE "id" = NEW."productId") IS DISTINCT FROM 'GIFT_CARD' THEN
    IF TG_TABLE_NAME = 'gift_code' THEN
      RAISE EXCEPTION 'only gift cards have codes' USING ERRCODE = '23514';
    END IF;
    RETURN NULL;
  END IF;
  SELECT COALESCE((SELECT "onHand" FROM "inventory" WHERE "productId" = NEW."productId"), 0) INTO stock;
  SELECT COUNT(*) INTO free FROM "gift_code" WHERE "productId" = NEW."productId" AND "status" = 'AVAILABLE';
  IF stock <> free THEN
    RAISE EXCEPTION 'gift card % has % in stock but % free codes', NEW."productId", stock, free USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER "gift_code_stock_trg" AFTER INSERT OR UPDATE ON "gift_code"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "gift_code_check_stock"();
CREATE CONSTRAINT TRIGGER "inventory_gift_code_trg" AFTER INSERT OR UPDATE ON "inventory"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "gift_code_check_stock"();

-- What a code is never changes, a seen code never goes back on sale, and codes are kept as the proof of what was sold.
CREATE FUNCTION "gift_code_guard"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'codes are never deleted; withdraw them' USING ERRCODE = '23514';
  END IF;
  IF (NEW."id", NEW."productId", NEW."fingerprint", NEW."hint", NEW."createdAt")
     IS DISTINCT FROM (OLD."id", OLD."productId", OLD."fingerprint", OLD."hint", OLD."createdAt") THEN
    RAISE EXCEPTION 'a code never changes' USING ERRCODE = '23514';
  END IF;
  IF OLD."firstViewedAt" IS NOT NULL
     AND (NEW."firstViewedAt" IS DISTINCT FROM OLD."firstViewedAt" OR NEW."orderItemId" IS DISTINCT FROM OLD."orderItemId") THEN
    RAISE EXCEPTION 'a code its buyer has seen stays theirs' USING ERRCODE = '23514';
  END IF;
  IF OLD."status" = 'WITHDRAWN' AND NEW."status" <> 'WITHDRAWN' THEN
    RAISE EXCEPTION 'a withdrawn code stays withdrawn' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "gift_code_guard_trg" BEFORE UPDATE OR DELETE ON "gift_code" FOR EACH ROW EXECUTE FUNCTION "gift_code_guard"();

CREATE FUNCTION "code_problem_guard"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'reports are never deleted' USING ERRCODE = '23514';
  END IF;
  IF (NEW."id", NEW."number", NEW."codeId", NEW."orderId", NEW."reason", NEW."createdAt")
     IS DISTINCT FROM (OLD."id", OLD."number", OLD."codeId", OLD."orderId", OLD."reason", OLD."createdAt")
     OR (OLD."closedAt" IS NOT NULL AND (NEW."status", NEW."replacementId", NEW."refundAmount")
         IS DISTINCT FROM (OLD."status", OLD."replacementId", OLD."refundAmount")) THEN
    RAISE EXCEPTION 'a closed report stays as it was decided' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "code_problem_guard_trg" BEFORE UPDATE OR DELETE ON "code_problem" FOR EACH ROW EXECUTE FUNCTION "code_problem_guard"();
