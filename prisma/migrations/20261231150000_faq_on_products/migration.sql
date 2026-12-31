-- The store's own questions also stand on product pages (ADR 0065). Gift cards have questions of their own.
ALTER TYPE "FaqTopic" ADD VALUE IF NOT EXISTS 'GIFT_CARDS';
ALTER TABLE "faq_entry" ADD COLUMN "showOnProducts" BOOLEAN NOT NULL DEFAULT false;
-- A store that already edits its questions starts with the same ones on its product pages.
UPDATE "faq_entry" SET "showOnProducts" = true WHERE "seedKey" IN ('delivery-cost', 'payment-methods', 'return-how');
