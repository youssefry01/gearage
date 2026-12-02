-- M6b-1: orders (ADR 0033): three enums, four tables, indexes, foreign keys (including the three that were waiting for the
-- order table: promo_redemption, stock_reservation, inventory_adjustment), CHECK constraints, a deferred totals check and
-- a snapshot-immutability guard.
--
-- HAND-WRITTEN. The Prisma schema engine cannot be downloaded in the sandbox this was written in, so this file was NOT
-- produced by `prisma migrate dev`. It follows Prisma's DDL and naming conventions so the schema should show no drift.
-- VERIFY LOCALLY (see README "Verifying a hand-written migration"):
--     npx prisma migrate dev
--     npx prisma migrate diff --from-config-datasource --to-schema prisma/schema --exit-code     (0 = identical)
-- CHECK constraints and triggers are not modelled by Prisma, so `migrate diff` ignores them; tests/db/order.db.test.ts attacks them.
--
-- Sections: 1 enums, 2 tables, 3 indexes, 4 foreign keys, 5 CHECK constraints, 6 totals check, 7 immutability guard.

-- 1. Enums --------------------------------------------------------------------------------------------------------
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED');
CREATE TYPE "PaymentMethod" AS ENUM ('COD', 'CARD');
CREATE TYPE "PaymentStatus" AS ENUM ('UNPAID', 'PAID');

-- 2. Tables -------------------------------------------------------------------------------------------------------
CREATE TABLE "customer_order" (
    "id" UUID NOT NULL,
    "number" SERIAL NOT NULL,
    "userId" UUID,
    "customerName" TEXT NOT NULL,
    "customerEmail" TEXT NOT NULL,
    "customerPhone" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "status" "OrderStatus" NOT NULL DEFAULT 'PENDING',
    "paymentMethod" "PaymentMethod" NOT NULL,
    "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'UNPAID',
    "shipName" TEXT NOT NULL,
    "shipPhone" TEXT NOT NULL,
    "shipGovernorate" TEXT NOT NULL,
    "shipCity" TEXT NOT NULL,
    "shipArea" TEXT NOT NULL,
    "shipStreet" TEXT NOT NULL,
    "shipBuilding" TEXT NOT NULL,
    "shipFloor" TEXT,
    "shipApartment" TEXT,
    "shipLandmark" TEXT,
    "shippingZoneCode" TEXT NOT NULL,
    "shippingBaseFee" INTEGER NOT NULL,
    "shippingFee" INTEGER NOT NULL,
    "shippingWaived" BOOLEAN NOT NULL,
    "etaMinDays" INTEGER NOT NULL,
    "etaMaxDays" INTEGER NOT NULL,
    "subtotal" INTEGER NOT NULL,
    "promoCode" TEXT,
    "promoDiscount" INTEGER NOT NULL DEFAULT 0,
    "total" INTEGER NOT NULL,
    "vatTotal" INTEGER NOT NULL,
    "termsVersion" TEXT NOT NULL,
    "termsAcceptedAt" TIMESTAMP(3) NOT NULL,
    "idempotencyKey" TEXT,
    "placedAt" TIMESTAMP(3) NOT NULL,
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_order_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "order_item" (
    "id" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "productId" UUID,
    "type" "ProductType" NOT NULL,
    "sku" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL,
    "titleAr" TEXT NOT NULL,
    "brandEn" TEXT,
    "brandAr" TEXT,
    "quantity" INTEGER NOT NULL,
    "unitPrice" INTEGER NOT NULL,
    "lineSubtotal" INTEGER NOT NULL,
    "promoShare" INTEGER NOT NULL,
    "lineTotal" INTEGER NOT NULL,
    "vatAmount" INTEGER NOT NULL,
    "warrantyMonths" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "order_item_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "order_item_component" (
    "id" UUID NOT NULL,
    "orderItemId" UUID NOT NULL,
    "productId" UUID,
    "sku" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL,
    "titleAr" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "allocatedSubtotal" INTEGER NOT NULL,
    "promoShare" INTEGER NOT NULL,
    "allocatedTotal" INTEGER NOT NULL,
    "vatAmount" INTEGER NOT NULL,
    "costTotal" INTEGER,
    "warrantyMonths" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "order_item_component_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "order_status_event" (
    "id" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "fromStatus" "OrderStatus",
    "toStatus" "OrderStatus" NOT NULL,
    "actorId" UUID,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "order_status_event_pkey" PRIMARY KEY ("id")
);

-- The order number is a sequence the shopper can quote. It starts at 100001 (Prisma does not model a sequence's start).
-- START WITH (not only RESTART WITH) so that TRUNCATE ... RESTART IDENTITY, used by the test reset, returns to 100001 too.
ALTER SEQUENCE "customer_order_number_seq" START WITH 100001 RESTART;

-- 3. Indexes ------------------------------------------------------------------------------------------------------
CREATE UNIQUE INDEX "customer_order_number_key" ON "customer_order"("number");
CREATE UNIQUE INDEX "customer_order_userId_idempotencyKey_key" ON "customer_order"("userId", "idempotencyKey");
CREATE INDEX "customer_order_userId_placedAt_idx" ON "customer_order"("userId", "placedAt");
CREATE INDEX "customer_order_status_placedAt_idx" ON "customer_order"("status", "placedAt");
CREATE INDEX "order_item_orderId_idx" ON "order_item"("orderId");
CREATE INDEX "order_item_productId_idx" ON "order_item"("productId");
CREATE INDEX "order_item_component_orderItemId_idx" ON "order_item_component"("orderItemId");
CREATE INDEX "order_item_component_productId_idx" ON "order_item_component"("productId");
CREATE INDEX "order_status_event_orderId_createdAt_idx" ON "order_status_event"("orderId", "createdAt");

-- 4. Foreign keys -------------------------------------------------------------------------------------------------
-- SET NULL: deleting an account (M8b) or a product keeps the order whole; it carries its own copy of everything.
ALTER TABLE "customer_order" ADD CONSTRAINT "customer_order_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "order_item" ADD CONSTRAINT "order_item_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "customer_order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "order_item" ADD CONSTRAINT "order_item_productId_fkey" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "order_item_component" ADD CONSTRAINT "order_item_component_orderItemId_fkey" FOREIGN KEY ("orderItemId") REFERENCES "order_item"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "order_item_component" ADD CONSTRAINT "order_item_component_productId_fkey" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "order_status_event" ADD CONSTRAINT "order_status_event_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "customer_order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- RESTRICT: an order that used a promo code or moved stock is never hard-deleted (a trigger below also refuses deletes).
ALTER TABLE "promo_redemption" ADD CONSTRAINT "promo_redemption_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "customer_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "stock_reservation" ADD CONSTRAINT "stock_reservation_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "customer_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "inventory_adjustment" ADD CONSTRAINT "inventory_adjustment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "customer_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 5. CHECK constraints (not modelled by Prisma) -------------------------------------------------------------------
ALTER TABLE "customer_order" ADD CONSTRAINT "customer_order_locale_check" CHECK ("locale" IN ('en', 'ar'));
ALTER TABLE "customer_order" ADD CONSTRAINT "customer_order_text_check" CHECK (
  char_length(btrim("customerName")) >= 1 AND char_length(btrim("customerEmail")) >= 3 AND char_length(btrim("customerPhone")) >= 5
  AND char_length(btrim("shipName")) >= 1 AND char_length(btrim("shipPhone")) >= 5 AND char_length(btrim("shipGovernorate")) >= 1
  AND char_length(btrim("shipCity")) >= 1 AND char_length(btrim("shipArea")) >= 1 AND char_length(btrim("shipStreet")) >= 1
  AND char_length(btrim("shipBuilding")) >= 1 AND char_length(btrim("termsVersion")) >= 1 AND char_length(btrim("shippingZoneCode")) >= 1);
ALTER TABLE "customer_order" ADD CONSTRAINT "customer_order_idempotency_key_check" CHECK ("idempotencyKey" IS NULL OR char_length("idempotencyKey") BETWEEN 8 AND 80);
-- The money adds up: goods - promo + delivery = total; the promo never exceeds the goods; the code and the discount go together.
ALTER TABLE "customer_order" ADD CONSTRAINT "customer_order_money_check" CHECK (
  "subtotal" >= 0 AND "promoDiscount" >= 0 AND "promoDiscount" <= "subtotal" AND "shippingFee" >= 0 AND "shippingBaseFee" >= 0
  AND "total" = "subtotal" - "promoDiscount" + "shippingFee"
  AND "vatTotal" >= 0 AND "vatTotal" <= "subtotal" - "promoDiscount"
  AND (("promoCode" IS NULL AND "promoDiscount" = 0) OR ("promoCode" IS NOT NULL AND "promoDiscount" >= 1)));
-- A waived fee is 0 and only exists when the zone's fee was above 0; otherwise the shopper pays the zone's fee.
ALTER TABLE "customer_order" ADD CONSTRAINT "customer_order_shipping_check" CHECK (
  ("shippingWaived" AND "shippingFee" = 0 AND "shippingBaseFee" > 0) OR (NOT "shippingWaived" AND "shippingFee" = "shippingBaseFee"));
ALTER TABLE "customer_order" ADD CONSTRAINT "customer_order_eta_check" CHECK ("etaMinDays" >= 1 AND "etaMaxDays" >= "etaMinDays" AND "etaMaxDays" <= 60);
-- cancelledAt exists exactly when the order is cancelled.
ALTER TABLE "customer_order" ADD CONSTRAINT "customer_order_cancelled_check" CHECK (("status" = 'CANCELLED') = ("cancelledAt" IS NOT NULL));

ALTER TABLE "order_item" ADD CONSTRAINT "order_item_quantity_check" CHECK ("quantity" BETWEEN 1 AND 10);
ALTER TABLE "order_item" ADD CONSTRAINT "order_item_money_check" CHECK (
  "unitPrice" >= 0 AND "lineSubtotal" = "unitPrice" * "quantity" AND "promoShare" >= 0 AND "promoShare" <= "lineSubtotal"
  AND "lineTotal" = "lineSubtotal" - "promoShare" AND "vatAmount" >= 0 AND "vatAmount" <= "lineTotal" AND "warrantyMonths" >= 0);
ALTER TABLE "order_item" ADD CONSTRAINT "order_item_text_check" CHECK (char_length(btrim("sku")) >= 1 AND char_length(btrim("titleEn")) >= 1 AND char_length(btrim("titleAr")) >= 1);

ALTER TABLE "order_item_component" ADD CONSTRAINT "order_item_component_quantity_check" CHECK ("quantity" >= 1);
ALTER TABLE "order_item_component" ADD CONSTRAINT "order_item_component_money_check" CHECK (
  "allocatedSubtotal" >= 0 AND "promoShare" >= 0 AND "promoShare" <= "allocatedSubtotal" AND "allocatedTotal" = "allocatedSubtotal" - "promoShare"
  AND "vatAmount" >= 0 AND "vatAmount" <= "allocatedTotal" AND ("costTotal" IS NULL OR "costTotal" >= 0) AND "warrantyMonths" >= 0);
ALTER TABLE "order_item_component" ADD CONSTRAINT "order_item_component_text_check" CHECK (char_length(btrim("sku")) >= 1);
ALTER TABLE "order_status_event" ADD CONSTRAINT "order_status_event_change_check" CHECK ("fromStatus" IS NULL OR "fromStatus" <> "toStatus");

-- 6. Totals check (deferred to COMMIT) ----------------------------------------------------------------------------
-- What a CHECK cannot see: the order's figures must equal the sum of its lines, and each line's figures the sum of its
-- components, and every line needs at least one component. Checked once per order when the transaction commits, so the
-- rows can be inserted in any order inside it. A bug in the order code can therefore never commit a wrong total.
CREATE FUNCTION "order_check_totals"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  oid UUID;
  o RECORD;
  s RECORD;
  bad_item UUID;
BEGIN
  IF TG_TABLE_NAME = 'customer_order' THEN oid := NEW."id";
  ELSIF TG_TABLE_NAME = 'order_item' THEN oid := NEW."orderId";
  ELSE SELECT i."orderId" INTO oid FROM "order_item" i WHERE i."id" = NEW."orderItemId";
  END IF;
  IF oid IS NULL THEN RETURN NULL; END IF;
  SELECT * INTO o FROM "customer_order" WHERE "id" = oid;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT COUNT(*) AS n, COALESCE(SUM("lineSubtotal"), 0) AS sub, COALESCE(SUM("promoShare"), 0) AS promo, COALESCE(SUM("vatAmount"), 0) AS vat
    INTO s FROM "order_item" WHERE "orderId" = oid;
  IF s.n = 0 THEN RAISE EXCEPTION 'order % has no lines', oid USING ERRCODE = '23514'; END IF;
  IF s.sub <> o."subtotal" OR s.promo <> o."promoDiscount" OR s.vat <> o."vatTotal" THEN
    RAISE EXCEPTION 'order % totals do not match its lines', oid USING ERRCODE = '23514';
  END IF;
  SELECT i."id" INTO bad_item
  FROM "order_item" i
  LEFT JOIN "order_item_component" c ON c."orderItemId" = i."id"
  WHERE i."orderId" = oid
  GROUP BY i."id", i."lineSubtotal", i."promoShare", i."vatAmount"
  HAVING COUNT(c."id") = 0
      OR COALESCE(SUM(c."allocatedSubtotal"), 0) <> i."lineSubtotal"
      OR COALESCE(SUM(c."promoShare"), 0) <> i."promoShare"
      OR COALESCE(SUM(c."vatAmount"), 0) <> i."vatAmount"
  LIMIT 1;
  IF bad_item IS NOT NULL THEN
    RAISE EXCEPTION 'order line % does not match its parts', bad_item USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END $$;

CREATE CONSTRAINT TRIGGER "customer_order_totals_trg" AFTER INSERT ON "customer_order"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "order_check_totals"();
CREATE CONSTRAINT TRIGGER "order_item_totals_trg" AFTER INSERT ON "order_item"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "order_check_totals"();
CREATE CONSTRAINT TRIGGER "order_item_component_totals_trg" AFTER INSERT ON "order_item_component"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "order_check_totals"();

-- 7. Snapshot immutability ----------------------------------------------------------------------------------------
-- An order is what was bought. After insert, only the status, payment status, cancellation time, update time and the
-- account link (set to NULL when an account is deleted) may change; items, parts and events never change at all except
-- the product link going NULL. Orders are never deleted. This is what makes "later catalog edits never change past
-- orders" a database fact instead of a promise.
CREATE FUNCTION "order_guard_update"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (to_jsonb(NEW) - 'status' - 'paymentStatus' - 'cancelledAt' - 'updatedAt' - 'userId')
     IS DISTINCT FROM (to_jsonb(OLD) - 'status' - 'paymentStatus' - 'cancelledAt' - 'updatedAt' - 'userId') THEN
    RAISE EXCEPTION 'an order is a snapshot: only its status, payment status and cancellation time may change' USING ERRCODE = '23514';
  END IF;
  IF NEW."userId" IS DISTINCT FROM OLD."userId" AND NEW."userId" IS NOT NULL THEN
    RAISE EXCEPTION 'an order cannot move to another account' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;

CREATE FUNCTION "order_guard_part_update"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (to_jsonb(NEW) - 'productId') IS DISTINCT FROM (to_jsonb(OLD) - 'productId')
     OR (NEW."productId" IS DISTINCT FROM OLD."productId" AND NEW."productId" IS NOT NULL) THEN
    RAISE EXCEPTION 'order lines and parts are a snapshot and cannot be changed' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;

CREATE FUNCTION "order_guard_delete"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'orders are never deleted' USING ERRCODE = '23514';
END $$;

CREATE FUNCTION "order_guard_event_change"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'order history is append-only' USING ERRCODE = '23514';
END $$;

CREATE TRIGGER "customer_order_guard_update_trg" BEFORE UPDATE ON "customer_order" FOR EACH ROW EXECUTE FUNCTION "order_guard_update"();
CREATE TRIGGER "customer_order_guard_delete_trg" BEFORE DELETE ON "customer_order" FOR EACH ROW EXECUTE FUNCTION "order_guard_delete"();
CREATE TRIGGER "order_item_guard_update_trg" BEFORE UPDATE ON "order_item" FOR EACH ROW EXECUTE FUNCTION "order_guard_part_update"();
CREATE TRIGGER "order_item_component_guard_update_trg" BEFORE UPDATE ON "order_item_component" FOR EACH ROW EXECUTE FUNCTION "order_guard_part_update"();
CREATE TRIGGER "order_status_event_guard_update_trg" BEFORE UPDATE ON "order_status_event" FOR EACH ROW EXECUTE FUNCTION "order_guard_event_change"();
CREATE TRIGGER "order_status_event_guard_delete_trg" BEFORE DELETE ON "order_status_event" FOR EACH ROW WHEN (pg_trigger_depth() = 0) EXECUTE FUNCTION "order_guard_event_change"();
