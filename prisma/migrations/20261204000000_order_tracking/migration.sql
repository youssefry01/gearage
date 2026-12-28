-- M6b-2b: tracking details on an order.
-- Hand-written SQL that follows Prisma's DDL and naming conventions. Drift check: see README, "Migrations".
--
-- The order page shows the courier and the tracking number "when present". Staff will write them in M9 when they mark a
-- parcel SHIPPED; until then they are NULL. They are part of the order's LIFE, not of what was bought, so the snapshot
-- guard (migration 20261201000000_orders) now lets them change, and still refuses every other column.

ALTER TABLE "customer_order" ADD COLUMN "trackingCarrier" TEXT;
ALTER TABLE "customer_order" ADD COLUMN "trackingNumber" TEXT;

-- A number is 1 to 64 characters, a courier name is 1 to 64, and a courier without a number makes no sense.
ALTER TABLE "customer_order" ADD CONSTRAINT "customer_order_tracking_check" CHECK (
  ("trackingNumber" IS NULL OR char_length("trackingNumber") BETWEEN 1 AND 64)
  AND ("trackingCarrier" IS NULL OR char_length("trackingCarrier") BETWEEN 1 AND 64)
  AND ("trackingCarrier" IS NULL OR "trackingNumber" IS NOT NULL)
);

CREATE OR REPLACE FUNCTION "order_guard_update"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (to_jsonb(NEW) - 'status' - 'paymentStatus' - 'cancelledAt' - 'updatedAt' - 'userId' - 'trackingCarrier' - 'trackingNumber')
     IS DISTINCT FROM (to_jsonb(OLD) - 'status' - 'paymentStatus' - 'cancelledAt' - 'updatedAt' - 'userId' - 'trackingCarrier' - 'trackingNumber') THEN
    RAISE EXCEPTION 'an order is a snapshot: only its status, payment status, cancellation time and tracking may change' USING ERRCODE = '23514';
  END IF;
  IF NEW."userId" IS DISTINCT FROM OLD."userId" AND NEW."userId" IS NOT NULL THEN
    RAISE EXCEPTION 'an order cannot move to another account' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
