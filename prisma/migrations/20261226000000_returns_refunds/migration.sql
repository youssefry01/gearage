-- M8b-2: returns and refunds (ADR 0044). HAND-WRITTEN (Prisma's schema engine cannot be downloaded in the authoring
-- sandbox). Run `npx prisma migrate dev`, then the drift check
-- (`npx prisma migrate diff --from-config-datasource --to-schema prisma/schema --exit-code`).
-- A new enum value cannot be USED in the migration that adds it, so nothing below compares against 'REFUNDED'.

ALTER TYPE "PaymentStatus" ADD VALUE 'REFUNDED';

CREATE TYPE "ReturnStatus" AS ENUM ('REQUESTED', 'APPROVED', 'REJECTED', 'CANCELLED', 'RECEIVED');
CREATE TYPE "ReturnReason" AS ENUM ('CHANGE_OF_MIND', 'DEFECTIVE', 'DAMAGED', 'WRONG_ITEM');
CREATE TYPE "RefundMethod" AS ENUM ('CARD_REVERSAL', 'BANK_TRANSFER', 'MOBILE_WALLET', 'CASH');

CREATE TABLE "return_request" (
    "id" UUID NOT NULL,
    "number" SERIAL NOT NULL,
    "orderId" UUID NOT NULL,
    "userId" UUID,
    "status" "ReturnStatus" NOT NULL DEFAULT 'REQUESTED',
    "reason" "ReturnReason" NOT NULL,
    "note" TEXT,
    "staffNote" TEXT,
    "itemsRefund" INTEGER NOT NULL,
    "shippingRefund" INTEGER NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "restocked" BOOLEAN,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "decidedAt" TIMESTAMP(3),
    "receivedAt" TIMESTAMP(3),

    CONSTRAINT "return_request_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "return_item" (
    "id" UUID NOT NULL,
    "returnId" UUID NOT NULL,
    "componentId" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,

    CONSTRAINT "return_item_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "refund" (
    "id" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "returnId" UUID,
    "amount" INTEGER NOT NULL,
    "method" "RefundMethod" NOT NULL,
    "reference" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "refund_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "return_request_number_key" ON "return_request"("number");
CREATE INDEX "return_request_userId_idx" ON "return_request"("userId");
CREATE INDEX "return_request_status_createdAt_idx" ON "return_request"("status", "createdAt");
CREATE UNIQUE INDEX "return_request_orderId_idempotencyKey_key" ON "return_request"("orderId", "idempotencyKey");
CREATE INDEX "return_item_componentId_idx" ON "return_item"("componentId");
CREATE UNIQUE INDEX "return_item_returnId_componentId_key" ON "return_item"("returnId", "componentId");
CREATE INDEX "refund_returnId_idx" ON "refund"("returnId");
CREATE UNIQUE INDEX "refund_orderId_reference_key" ON "refund"("orderId", "reference");

ALTER TABLE "return_request" ADD CONSTRAINT "return_request_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "customer_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "return_request" ADD CONSTRAINT "return_request_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "return_item" ADD CONSTRAINT "return_item_returnId_fkey" FOREIGN KEY ("returnId") REFERENCES "return_request"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "return_item" ADD CONSTRAINT "return_item_componentId_fkey" FOREIGN KEY ("componentId") REFERENCES "order_item_component"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "refund" ADD CONSTRAINT "refund_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "customer_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "refund" ADD CONSTRAINT "refund_returnId_fkey" FOREIGN KEY ("returnId") REFERENCES "return_request"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CHECK constraints and triggers are not modelled by Prisma; tests/db/returns.db.test.ts attacks them.
ALTER TABLE "return_request" ADD CONSTRAINT "return_request_money_check" CHECK ("itemsRefund" >= 0 AND "shippingRefund" >= 0);
ALTER TABLE "return_request" ADD CONSTRAINT "return_request_text_check" CHECK (
  ("note" IS NULL OR char_length("note") <= 500) AND ("staffNote" IS NULL OR char_length("staffNote") <= 300)
  AND char_length("idempotencyKey") BETWEEN 8 AND 80
);
ALTER TABLE "return_item" ADD CONSTRAINT "return_item_values_check" CHECK ("quantity" > 0 AND "amount" >= 0);
ALTER TABLE "refund" ADD CONSTRAINT "refund_amount_check" CHECK ("amount" > 0);
ALTER TABLE "refund" ADD CONSTRAINT "refund_reference_check" CHECK (char_length("reference") BETWEEN 1 AND 100);

-- What was asked for never changes: only the state, the notes and the account link (to NULL) move.
CREATE FUNCTION "return_request_guard_update"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (to_jsonb(NEW) - 'status' - 'staffNote' - 'note' - 'userId' - 'restocked' - 'updatedAt' - 'decidedAt' - 'receivedAt')
     IS DISTINCT FROM (to_jsonb(OLD) - 'status' - 'staffNote' - 'note' - 'userId' - 'restocked' - 'updatedAt' - 'decidedAt' - 'receivedAt') THEN
    RAISE EXCEPTION 'a return keeps its order, reason and amounts' USING ERRCODE = '23514';
  END IF;
  IF NEW."userId" IS DISTINCT FROM OLD."userId" AND NEW."userId" IS NOT NULL THEN
    RAISE EXCEPTION 'a return cannot move to another account' USING ERRCODE = '23514';
  END IF;
  IF NEW."note" IS DISTINCT FROM OLD."note" AND NEW."note" IS NOT NULL THEN
    RAISE EXCEPTION 'a return note can only be cleared' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;

CREATE FUNCTION "return_guard_frozen"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'returns and refunds are a record: they are not edited or deleted' USING ERRCODE = '23514';
END $$;

CREATE TRIGGER "return_request_guard_update_trg" BEFORE UPDATE ON "return_request" FOR EACH ROW EXECUTE FUNCTION "return_request_guard_update"();
CREATE TRIGGER "return_request_guard_delete_trg" BEFORE DELETE ON "return_request" FOR EACH ROW EXECUTE FUNCTION "return_guard_frozen"();
CREATE TRIGGER "return_item_guard_update_trg" BEFORE UPDATE ON "return_item" FOR EACH ROW EXECUTE FUNCTION "return_guard_frozen"();
CREATE TRIGGER "return_item_guard_delete_trg" BEFORE DELETE ON "return_item" FOR EACH ROW EXECUTE FUNCTION "return_guard_frozen"();
CREATE TRIGGER "refund_guard_update_trg" BEFORE UPDATE ON "refund" FOR EACH ROW EXECUTE FUNCTION "return_guard_frozen"();
CREATE TRIGGER "refund_guard_delete_trg" BEFORE DELETE ON "refund" FOR EACH ROW EXECUTE FUNCTION "return_guard_frozen"();
