-- The owner: one administrator whose access nobody else can change (ADR 0064).
ALTER TABLE "user" ADD COLUMN "isOwner" BOOLEAN NOT NULL DEFAULT false;
-- At most one, and always an administrator: the database refuses to take the role away while someone is the owner.
CREATE UNIQUE INDEX "user_one_owner_key" ON "user" ("isOwner") WHERE "isOwner";
ALTER TABLE "user" ADD CONSTRAINT "user_owner_is_admin_chk" CHECK (NOT "isOwner" OR "role" = 'ADMIN');
-- A store with one administrator already has its owner.
UPDATE "user" SET "isOwner" = true
WHERE "role" = 'ADMIN' AND (SELECT count(*) FROM "user" WHERE "role" = 'ADMIN') = 1;
