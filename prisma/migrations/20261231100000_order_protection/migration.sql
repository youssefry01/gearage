-- Protection against mass fake orders (ADR 0063).
ALTER TABLE "user" ADD COLUMN "ordersBlockedAt" TIMESTAMP(3);
-- Open orders by delivery phone, and the newest orders, are counted before each unpaid order.
CREATE INDEX "customer_order_shipPhone_idx" ON "customer_order" ("shipPhone");
