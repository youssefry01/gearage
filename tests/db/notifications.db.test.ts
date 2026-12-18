import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db, expectDbError, resetData } from "./helpers";

vi.mock("@/server/security/rate-limit/limiter", () => ({
  getLimiter: () => ({
    hit: async () => ({ allowed: true, retryAfterSec: 60, unavailable: false }),
  }),
}));

const account = await import("@/server/services/account.service");

const T0 = new Date("2026-12-16T10:00:00Z");
let n = 0;

async function makeUser(marketing = false) {
  n += 1;
  return db().user.create({
    data: {
      name: "Mona Hassan",
      email: `consent${n}-${randomUUID().slice(0, 6)}@example.test`,
      emailVerified: true,
      firstName: "Mona",
      lastName: "Hassan",
      phone: "+201012345678",
      termsAcceptedAt: T0,
      termsVersion: "test",
      privacyAcceptedAt: T0,
      privacyVersion: "test",
      marketingConsent: marketing,
      marketingConsentAt: marketing ? T0 : null,
      createdAt: T0,
      updatedAt: T0,
    },
  });
}

const events = (userId: string) =>
  db().consentEvent.findMany({ where: { userId }, orderBy: { createdAt: "asc" } });

describe("marketing consent history (trigger-kept)", () => {
  beforeEach(resetData);

  it("a new account records the choice it made at registration, granted or not", async () => {
    const yes = await makeUser(true);
    const no = await makeUser(false);
    expect(await events(yes.id)).toMatchObject([
      { granted: true, source: "REGISTER", kind: "MARKETING" },
    ]);
    expect(await events(no.id)).toMatchObject([{ granted: false, source: "REGISTER" }]);
  });

  it("giving and withdrawing consent changes the flag and the date and adds one row each", async () => {
    const u = await makeUser(false);
    const t1 = new Date("2026-12-16T11:00:00Z");
    const t2 = new Date("2026-12-16T12:00:00Z");
    expect(await account.setMarketingConsent(u.id, true, { now: () => t1 })).toEqual({
      status: "saved",
      marketing: true,
      changed: true,
    });
    expect(await db().user.findUniqueOrThrow({ where: { id: u.id } })).toMatchObject({
      marketingConsent: true,
      marketingConsentAt: t1,
    });
    await account.setMarketingConsent(u.id, false, { now: () => t2 });
    expect(await db().user.findUniqueOrThrow({ where: { id: u.id } })).toMatchObject({
      marketingConsent: false,
      marketingConsentAt: null,
    });
    expect((await events(u.id)).map((e) => [e.granted, e.source])).toEqual([
      [false, "REGISTER"],
      [true, "ACCOUNT"],
      [false, "ACCOUNT"],
    ]);
  });

  it("saving the same choice twice is not a change: no write, no history row", async () => {
    const u = await makeUser(true);
    expect(await account.setMarketingConsent(u.id, true)).toMatchObject({ changed: false });
    expect(await account.setMarketingConsent(u.id, true)).toMatchObject({ changed: false });
    expect(await events(u.id)).toHaveLength(1);
    expect((await db().user.findUniqueOrThrow({ where: { id: u.id } })).marketingConsentAt).toEqual(
      T0,
    );
  });

  it("two saves at once record one change", async () => {
    const u = await makeUser(false);
    await Promise.all([
      account.setMarketingConsent(u.id, true),
      account.setMarketingConsent(u.id, true),
    ]);
    expect((await events(u.id)).filter((e) => e.source === "ACCOUNT")).toHaveLength(1);
  });

  it("a write that bypasses the service still lands in the history (the trigger, not the code, keeps it)", async () => {
    const u = await makeUser(false);
    await db()
      .$executeRaw`UPDATE "user" SET "marketingConsent" = true, "marketingConsentAt" = now() AT TIME ZONE 'UTC' WHERE "id" = ${u.id}::uuid`;
    expect((await events(u.id)).map((e) => e.granted)).toEqual([false, true]);
  });

  it("the flag and its date cannot disagree (CHECK)", async () => {
    const u = await makeUser(false);
    await expectDbError(
      db().$executeRaw`UPDATE "user" SET "marketingConsent" = true WHERE "id" = ${u.id}::uuid`,
      /user_marketing_consent_at_check/,
    );
    await expectDbError(
      db()
        .$executeRaw`UPDATE "user" SET "marketingConsentAt" = now() AT TIME ZONE 'UTC' WHERE "id" = ${u.id}::uuid`,
      /user_marketing_consent_at_check/,
    );
  });

  it("reads newest first, only the person's own rows, at most the limit", async () => {
    const u = await makeUser(false);
    const other = await makeUser(true);
    for (let i = 0; i < 12; i++) await account.setMarketingConsent(u.id, i % 2 === 0);
    const s = await account.getNotificationSettings(u.id);
    expect(s.history).toHaveLength(10);
    expect(s.history[0]?.at.getTime()).toBeGreaterThanOrEqual(s.history[9]!.at.getTime());
    expect(s.marketing).toBe(false);
    expect((await account.getNotificationSettings(other.id)).history).toHaveLength(1);
  });

  it("an unknown account is NOT_FOUND and nothing is written", async () => {
    await expect(account.setMarketingConsent(randomUUID(), true)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(account.getNotificationSettings(randomUUID())).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect(await db().consentEvent.count()).toBe(0);
  });

  it("history goes with the account (cascade)", async () => {
    const u = await makeUser(true);
    await db().user.delete({ where: { id: u.id } });
    expect(await db().consentEvent.count({ where: { userId: u.id } })).toBe(0);
  });
});
