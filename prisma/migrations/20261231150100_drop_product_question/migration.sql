-- Shoppers no longer ask on product pages (ADR 0065). Apply this after the release that stops reading the table.
DELETE FROM "email_outbox" WHERE "template" IN ('question-notify', 'question-answered') AND "status" = 'PENDING';
DROP TABLE "product_question";
