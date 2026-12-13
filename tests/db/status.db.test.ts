import { beforeEach, describe, expect, it } from "vitest";
import type { EmailOutboxStatus, PaymentAttemptStatus } from "@/generated/prisma/enums";
import { readEmailCounts, readPaymentCounts } from "@/server/repositories/status.repository";
import { getSystemStatus, resetStatusCacheForTests } from "@/server/services/status.service";
import { db, poolOrderId, resetData, seedOrderPool } from "./helpers";

const minutesAgo = (min: number, from = new Date()) => new Date(from.getTime() - min * 60_000);

beforeEach(async () => {
  await resetData();
  await seedOrderPool(20);
  resetStatusCacheForTests();
});

let counter = 0;
async function email(
  status: EmailOutboxStatus,
  opts: { createdMinAgo?: number; nextMinAgo?: number; lockedMinAgo?: number } = {},
) {
  counter += 1;
  const created = minutesAgo(opts.createdMinAgo ?? 5);
  await db().emailOutbox.create({
    data: {
      template: "verify-code",
      locale: "en",
      toEmail: `person${counter}@example.test`,
      payload: {},
      status,
      attempts: 0,
      nextAttemptAt: minutesAgo(opts.nextMinAgo ?? 5),
      expiresAt: minutesAgo(-60),
      lockedUntil: opts.lockedMinAgo === undefined ? null : minutesAgo(opts.lockedMinAgo),
      createdAt: created,
    },
  });
}

async function payment(
  status: PaymentAttemptStatus,
  opts: { providerRef?: string | null; createdMinAgo?: number } = {},
) {
  counter += 1;
  await db().payment.create({
    data: {
      orderId: poolOrderId(),
      provider: "mock",
      status,
      amount: 100,
      expiresAt: minutesAgo(-30),
      providerRef: opts.providerRef === undefined ? `ref-${counter}` : opts.providerRef,
      createdAt: minutesAgo(opts.createdMinAgo ?? 10),
      updatedAt: minutesAgo(opts.createdMinAgo ?? 10),
    },
  });
}

async function paymentEvent(outcome: string, createdMinAgo = 5) {
  counter += 1;
  await db().paymentEvent.create({
    data: {
      provider: "mock",
      eventId: `evt-${counter}`,
      kind: "success",
      outcome,
      createdAt: minutesAgo(createdMinAgo),
    },
  });
}

const since = () => minutesAgo(60);
const overdueBefore = () => minutesAgo(15);
const startedBefore = () => minutesAgo(2);

describe("readEmailCounts", () => {
  it("counts sent and failed (FAILED and EXPIRED) inside the window only", async () => {
    await email("SENT");
    await email("SENT");
    await email("FAILED");
    await email("EXPIRED");
    await email("SENT", { createdMinAgo: 120 });
    await email("FAILED", { createdMinAgo: 120 });
    const c = await readEmailCounts(since(), overdueBefore());
    expect(c).toMatchObject({ sent: 2, failed: 2, oldestOverdueAt: null });
  });

  it("finds the oldest queued message nobody picked up, and ignores ones that are merely scheduled", async () => {
    await email("PENDING", { nextMinAgo: 3 }); // due, but within the grace
    await email("PENDING", { nextMinAgo: -90 }); // a retry scheduled for later
    expect((await readEmailCounts(since(), overdueBefore())).oldestOverdueAt).toBeNull();
    await email("PENDING", { nextMinAgo: 20 });
    await email("PENDING", { nextMinAgo: 45 });
    const c = await readEmailCounts(since(), overdueBefore());
    expect(c.oldestOverdueAt).not.toBeNull();
    const waited = (Date.now() - c.oldestOverdueAt!.getTime()) / 60_000;
    expect(waited).toBeGreaterThan(44);
    expect(waited).toBeLessThan(47);
  });

  it("treats a SENDING message whose lease ran out (a dead worker) as overdue", async () => {
    await email("SENDING", { lockedMinAgo: 30, nextMinAgo: 40 });
    const c = await readEmailCounts(since(), overdueBefore());
    expect(c.oldestOverdueAt).not.toBeNull();
    await db().emailOutbox.deleteMany();
    await email("SENDING", { lockedMinAgo: -5, nextMinAgo: 40 }); // a live lease
    expect((await readEmailCounts(since(), overdueBefore())).oldestOverdueAt).toBeNull();
  });
});

describe("readPaymentCounts", () => {
  it("counts attempts that never opened a gateway session, not ones that opened and timed out or were declined", async () => {
    await payment("EXPIRED", { providerRef: null }); // the gateway call threw
    await payment("CREATED", { providerRef: null, createdMinAgo: 10 }); // died between the two steps
    await payment("CREATED", { providerRef: null, createdMinAgo: 0 }); // still starting
    await payment("EXPIRED"); // opened, then timed out
    await payment("FAILED"); // declined card
    const c = await readPaymentCounts(since(), startedBefore());
    expect(c.sessionFailures).toBe(2);
    expect(c.attempts).toBe(5);
  });

  it("ignores attempts and events outside the window", async () => {
    await payment("EXPIRED", { providerRef: null, createdMinAgo: 180 });
    await paymentEvent("amount_mismatch", 180);
    expect(await readPaymentCounts(since(), startedBefore())).toEqual({
      attempts: 0,
      sessionFailures: 0,
      anomalies: 0,
    });
  });

  it("counts only the callbacks that did not add up", async () => {
    await paymentEvent("applied");
    await paymentEvent("failed_recorded");
    await paymentEvent("duplicate");
    await paymentEvent("amount_mismatch");
    await paymentEvent("unexpected_order");
    expect((await readPaymentCounts(since(), startedBefore())).anomalies).toBe(2);
  });
});

describe("the status service on a real database", () => {
  it("is operational on a quiet store", async () => {
    const s = await getSystemStatus();
    expect(s.overall).toBe("operational");
    expect(Object.keys(s.components).sort()).toEqual(
      ["api", "database", "email", "payments", "website"].sort(),
    );
  });

  it("goes degraded for a failing share of emails and payment starts, and shows nothing else", async () => {
    for (let i = 0; i < 7; i += 1) await email("SENT");
    for (let i = 0; i < 3; i += 1) await email("FAILED");
    for (let i = 0; i < 7; i += 1) await payment("EXPIRED");
    for (let i = 0; i < 3; i += 1) await payment("EXPIRED", { providerRef: null });
    const s = await getSystemStatus();
    expect(s.components.email).toBe("degraded");
    expect(s.components.payments).toBe("degraded");
    expect(s.components.database).toBe("operational");
    expect(s.overall).toBe("degraded");
    const json = JSON.stringify(s);
    expect(json).not.toContain("example.test");
    expect(json).not.toMatch(/ref-\d+/);
  });
});
