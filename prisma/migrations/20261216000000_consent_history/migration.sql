-- M8a-2a: marketing consent history (ADR 0041): one enum pair, one table, indexes, a foreign key, a CHECK and a trigger.
--
-- HAND-WRITTEN. The Prisma schema engine cannot be downloaded in the sandbox this was written in, so this file was NOT
-- produced by `prisma migrate dev`. It follows Prisma's DDL and naming conventions so the schema should show no drift.
-- VERIFY LOCALLY (see README "Verifying a hand-written migration"):
--     npx prisma migrate dev
--     npx prisma migrate diff --from-config-datasource --to-schema prisma/schema --exit-code     (0 = identical)
--
-- Sections: 1 enums and table, 2 indexes, 3 foreign key, 4 CHECK, 5 trigger (not modelled by Prisma), 6 backfill.

-- 1. Enums and table ----------------------------------------------------------------------------------------------
CREATE TYPE "ConsentKind" AS ENUM ('MARKETING');
CREATE TYPE "ConsentSource" AS ENUM ('REGISTER', 'ACCOUNT');

CREATE TABLE "consent_event" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "kind" "ConsentKind" NOT NULL,
    "granted" BOOLEAN NOT NULL,
    "source" "ConsentSource" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "consent_event_pkey" PRIMARY KEY ("id")
);

-- 2. Indexes ------------------------------------------------------------------------------------------------------
CREATE INDEX "consent_event_userId_createdAt_idx" ON "consent_event"("userId", "createdAt");

-- 3. Foreign key --------------------------------------------------------------------------------------------------
ALTER TABLE "consent_event" ADD CONSTRAINT "consent_event_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 4. CHECK constraints (not modelled by Prisma) -------------------------------------------------------------------
-- Existing rows are made to agree first (registration already wrote them this way; this only repairs hand-made rows).
UPDATE "user" SET "marketingConsentAt" = COALESCE("marketingConsentAt", "createdAt") WHERE "marketingConsent" AND "marketingConsentAt" IS NULL;
UPDATE "user" SET "marketingConsentAt" = NULL WHERE NOT "marketingConsent" AND "marketingConsentAt" IS NOT NULL;
-- The "marketingConsentAt" column means "when consent was last GRANTED": set while consent is on, empty while it is off.
ALTER TABLE "user" ADD CONSTRAINT "user_marketing_consent_at_check" CHECK (("marketingConsent" AND "marketingConsentAt" IS NOT NULL) OR (NOT "marketingConsent" AND "marketingConsentAt" IS NULL));

-- 5. Trigger (not modelled by Prisma) -----------------------------------------------------------------------------
-- The history cannot drift from the flag, whatever code path changes it: a new account records the choice it made at
-- registration (granted or not), and every later change of the flag records one row. A write that leaves the flag as it
-- was records nothing, so saving the same choice twice is not a second event.
CREATE FUNCTION "consent_event_from_user"() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO "consent_event" ("id", "userId", "kind", "granted", "source", "createdAt")
    VALUES (gen_random_uuid(), NEW."id", 'MARKETING', NEW."marketingConsent", 'REGISTER', timezone('UTC', now()));
  ELSIF NEW."marketingConsent" IS DISTINCT FROM OLD."marketingConsent" THEN
    INSERT INTO "consent_event" ("id", "userId", "kind", "granted", "source", "createdAt")
    VALUES (gen_random_uuid(), NEW."id", 'MARKETING', NEW."marketingConsent", 'ACCOUNT', timezone('UTC', now()));
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "user_consent_event_insert" AFTER INSERT ON "user"
  FOR EACH ROW EXECUTE FUNCTION "consent_event_from_user"();
CREATE TRIGGER "user_consent_event_update" AFTER UPDATE OF "marketingConsent" ON "user"
  FOR EACH ROW EXECUTE FUNCTION "consent_event_from_user"();

-- 6. Backfill -----------------------------------------------------------------------------------------------------
-- Existing accounts get the one row their registration produced, dated from what the account recorded.
INSERT INTO "consent_event" ("id", "userId", "kind", "granted", "source", "createdAt")
SELECT gen_random_uuid(), "id", 'MARKETING', "marketingConsent", 'REGISTER', COALESCE("marketingConsentAt", "createdAt")
FROM "user";
