-- M8b-3: invoices and credit notes (ADR 0045). HAND-WRITTEN (Prisma's schema engine cannot be downloaded in the
-- authoring sandbox). Run `npx prisma migrate dev`, then the drift check
-- (`npx prisma migrate diff --from-config-datasource --to-schema prisma/schema --exit-code`).

CREATE TABLE "invoice" (
    "id" UUID NOT NULL,
    "number" SERIAL NOT NULL,
    "orderId" UUID NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL,
    "seller" JSONB,

    CONSTRAINT "invoice_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "credit_note" (
    "id" UUID NOT NULL,
    "number" SERIAL NOT NULL,
    "invoiceId" UUID NOT NULL,
    "returnId" UUID NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL,
    "seller" JSONB,

    CONSTRAINT "credit_note_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "invoice_number_key" ON "invoice"("number");
CREATE UNIQUE INDEX "invoice_orderId_key" ON "invoice"("orderId");
CREATE UNIQUE INDEX "credit_note_number_key" ON "credit_note"("number");
CREATE UNIQUE INDEX "credit_note_returnId_key" ON "credit_note"("returnId");
CREATE INDEX "credit_note_invoiceId_idx" ON "credit_note"("invoiceId");

ALTER TABLE "invoice" ADD CONSTRAINT "invoice_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "customer_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "credit_note" ADD CONSTRAINT "credit_note_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "invoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "credit_note" ADD CONSTRAINT "credit_note_returnId_fkey" FOREIGN KEY ("returnId") REFERENCES "return_request"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- An issued document never changes and is never removed; a correction is a new credit note.
CREATE FUNCTION "billing_document_guard"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'an issued document is never changed or deleted' USING ERRCODE = '23514';
END $$;

CREATE TRIGGER "invoice_guard_trg" BEFORE UPDATE OR DELETE ON "invoice" FOR EACH ROW EXECUTE FUNCTION "billing_document_guard"();
CREATE TRIGGER "credit_note_guard_trg" BEFORE UPDATE OR DELETE ON "credit_note" FOR EACH ROW EXECUTE FUNCTION "billing_document_guard"();
