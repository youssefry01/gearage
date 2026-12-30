-- Money sent outside the site (InstaPay, a wallet, a bank) that staff confirm by hand (ADR 0059). A new enum value cannot be
-- used in the migration that adds it, so its rules are in the next one.
ALTER TYPE "PaymentMethod" ADD VALUE 'TRANSFER';
