-- Questions about a product, answered by staff (ADR 0061). A question is public only together with its answer.
CREATE TABLE "product_question" (
    "id" UUID NOT NULL,
    "number" SERIAL NOT NULL,
    "productId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "locale" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT,
    "answeredAt" TIMESTAMP(3),
    "answeredById" UUID,
    "hidden" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_question_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "product_question_number_key" ON "product_question"("number");
CREATE INDEX "product_question_productId_hidden_answeredAt_idx" ON "product_question"("productId", "hidden", "answeredAt");
CREATE INDEX "product_question_userId_createdAt_idx" ON "product_question"("userId", "createdAt");
ALTER TABLE "product_question" ADD CONSTRAINT "product_question_productId_fkey" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "product_question" ADD CONSTRAINT "product_question_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "product_question" ADD CONSTRAINT "product_question_text_check" CHECK (
  char_length("question") BETWEEN 10 AND 500 AND ("answer" IS NULL OR char_length("answer") BETWEEN 1 AND 2000)
  AND ("answer" IS NULL) = ("answeredAt" IS NULL));
