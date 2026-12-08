-- M7a-1: card payments (ADR 0036). HAND-WRITTEN (Prisma's schema engine cannot be downloaded in the authoring sandbox).
-- The owner runs `npx prisma migrate dev` and then the drift check
-- (`npx prisma migrate diff --from-config-datasource --to-schema prisma/schema --exit-code`).
--
-- 1. The order's payment status gains the states of an online payment: AWAITING (a card order waiting for the gateway),
--    ABANDONED (never paid: expired, or cancelled by the shopper before paying) and REFUND_DUE (money arrived for an
--    order that can no longer be fulfilled; staff refund it in M8b/M9).
-- 2. `payment` is one ATTEMPT to pay an order (a retry creates another row); `payment_event` is the append-only record of
--    every verified gateway callback, unique per (provider, eventId), which is what makes a repeated callback harmless.
-- A new enum value cannot be USED in the migration that adds it, so nothing below compares against the new values.

ALTER TYPE "PaymentStatus" ADD VALUE 'AWAITING';
ALTER TYPE "PaymentStatus" ADD VALUE 'ABANDONED';
ALTER TYPE "PaymentStatus" ADD VALUE 'REFUND_DUE';

CREATE TYPE "PaymentAttemptStatus" AS ENUM ('CREATED', 'SUCCEEDED', 'FAILED', 'EXPIRED');

CREATE TABLE "payment" (
    "id" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "provider" TEXT NOT NULL,
    "status" "PaymentAttemptStatus" NOT NULL DEFAULT 'CREATED',
    "amount" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "providerRef" TEXT,
    "transactionId" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "payment_event" (
    "id" UUID NOT NULL,
    "paymentId" UUID,
    "provider" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "outcome" TEXT NOT NULL,
    "amount" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_event_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "payment_provider_providerRef_key" ON "payment"("provider", "providerRef");
CREATE INDEX "payment_orderId_idx" ON "payment"("orderId");
CREATE UNIQUE INDEX "payment_event_provider_eventId_key" ON "payment_event"("provider", "eventId");
CREATE INDEX "payment_event_paymentId_idx" ON "payment_event"("paymentId");

-- RESTRICT: an order that was paid for is never hard-deleted (a trigger on the order also refuses deletes).
ALTER TABLE "payment" ADD CONSTRAINT "payment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "customer_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "payment_event" ADD CONSTRAINT "payment_event_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "payment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CHECK constraints and triggers are not modelled by Prisma, so `migrate diff` ignores them; tests/db/payment.db.test.ts
-- attacks them.
ALTER TABLE "payment" ADD CONSTRAINT "payment_amount_check" CHECK ("amount" > 0);
ALTER TABLE "payment" ADD CONSTRAINT "payment_currency_check" CHECK ("currency" = 'EGP');
ALTER TABLE "payment" ADD CONSTRAINT "payment_provider_check" CHECK ("provider" IN ('paymob', 'mock'));
ALTER TABLE "payment" ADD CONSTRAINT "payment_refs_check" CHECK (
  ("providerRef" IS NULL OR char_length("providerRef") BETWEEN 1 AND 100)
  AND ("transactionId" IS NULL OR char_length("transactionId") BETWEEN 1 AND 100)
);
-- A succeeded attempt always says when and under which gateway transaction.
ALTER TABLE "payment" ADD CONSTRAINT "payment_paid_check" CHECK (
  ("status"::text = 'SUCCEEDED') = ("paidAt" IS NOT NULL AND "transactionId" IS NOT NULL)
);
ALTER TABLE "payment_event" ADD CONSTRAINT "payment_event_text_check" CHECK (
  char_length("eventId") BETWEEN 1 AND 200 AND char_length("kind") BETWEEN 1 AND 40 AND char_length("outcome") BETWEEN 1 AND 60
);

-- What was asked of the gateway never changes: only the attempt's state and gateway references move.
CREATE FUNCTION "payment_guard_update"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (to_jsonb(NEW) - 'status' - 'providerRef' - 'transactionId' - 'paidAt' - 'updatedAt')
     IS DISTINCT FROM (to_jsonb(OLD) - 'status' - 'providerRef' - 'transactionId' - 'paidAt' - 'updatedAt') THEN
    RAISE EXCEPTION 'a payment attempt keeps its order, amount and provider; only its state and gateway references change' USING ERRCODE = '23514';
  END IF;
  -- A succeeded attempt is final: money does not un-arrive. Refunds are recorded as events, not by editing it.
  IF OLD."status"::text = 'SUCCEEDED' AND NEW."status"::text <> 'SUCCEEDED' THEN
    RAISE EXCEPTION 'a succeeded payment cannot change state' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;

CREATE FUNCTION "payment_guard_delete"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'payments are never deleted' USING ERRCODE = '23514';
END $$;

CREATE FUNCTION "payment_event_guard"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'payment events are append-only' USING ERRCODE = '23514';
END $$;

CREATE TRIGGER "payment_guard_update_trg" BEFORE UPDATE ON "payment" FOR EACH ROW EXECUTE FUNCTION "payment_guard_update"();
CREATE TRIGGER "payment_guard_delete_trg" BEFORE DELETE ON "payment" FOR EACH ROW EXECUTE FUNCTION "payment_guard_delete"();
CREATE TRIGGER "payment_event_guard_update_trg" BEFORE UPDATE ON "payment_event" FOR EACH ROW EXECUTE FUNCTION "payment_event_guard"();
CREATE TRIGGER "payment_event_guard_delete_trg" BEFORE DELETE ON "payment_event" FOR EACH ROW EXECUTE FUNCTION "payment_event_guard"();
