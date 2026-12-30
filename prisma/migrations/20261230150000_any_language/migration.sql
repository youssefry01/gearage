-- The languages of the store are listed in the code (src/i18n/locales.ts) and checked there. The database only checks that a
-- stored language looks like one, so that a new language needs no migration (ADR 0060).
ALTER TABLE "customer_order" DROP CONSTRAINT "customer_order_locale_check";
ALTER TABLE "customer_order" ADD CONSTRAINT "customer_order_locale_check" CHECK ("locale" ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$');
ALTER TABLE "stock_alert" DROP CONSTRAINT "stock_alert_locale_check";
ALTER TABLE "stock_alert" ADD CONSTRAINT "stock_alert_locale_check" CHECK ("locale" ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$');
