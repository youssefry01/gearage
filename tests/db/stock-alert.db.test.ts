import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db, expectDbError, makeBundle, makeProduct, resetData } from "./helpers";

let limiterAllows = true;
vi.mock("@/server/security/rate-limit/limiter", () => ({
  getLimiter: () => ({
    hit: async () => ({ allowed: limiterAllows, retryAfterSec: 60, unavailable: false }),
  }),
}));
// The alert limit is lowered to 2 so the cap and its concurrency need only a few products.
vi.mock("@/domain/wishlist", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  MAX_STOCK_ALERTS: 2,
}));
// Sending after the response is not what is tested here; the queued rows are.
vi.mock("@/server/services/after-response", () => ({ dispatchAfterResponse: vi.fn() }));

const svc = await import("@/server/services/stock-alert.service");
const { ALERT_BATCH_INTERVAL_MS, ALERT_RETENTION_DAYS } = await import("@/domain/wishlist");

/** Products one after another: the shared category helper is not safe under concurrent creation. */
async function makeProducts(count: number, options: Parameters<typeof makeProduct>[0] = {}) {
  const out = [];
  for (let i = 0; i < count; i += 1) out.push(await makeProduct(options));
  return out;
}

let n = 0;
async function makeUser(over: { emailVerified?: boolean } = {}) {
  n += 1;
  const now = new Date();
  return db().user.create({
    data: {
      name: "Mona Hassan",
      email: `alert${n}-${randomUUID().slice(0, 6)}@example.test`,
      emailVerified: over.emailVerified ?? true,
      firstName: "Mona",
      lastName: "Hassan",
      phone: "+201012345678",
      termsAcceptedAt: now,
      termsVersion: "test",
      privacyAcceptedAt: now,
      privacyVersion: "test",
      createdAt: now,
      updatedAt: now,
    },
  });
}

const restock = (productId: string, onHand = 5) =>
  db().inventory.update({ where: { productId }, data: { onHand } });
const mails = () =>
  db().emailOutbox.findMany({
    where: { template: "back-in-stock" },
    orderBy: { createdAt: "asc" },
  });
const alertOf = (userId: string, productId: string) =>
  db().stockAlert.findUnique({ where: { userId_productId: { userId, productId } } });
const T0 = new Date("2026-12-18T10:00:00Z");
const at = (ms: number) => ({ now: () => new Date(T0.getTime() + ms) });

beforeEach(async () => {
  limiterAllows = true;
  await resetData();
});

describe("asking for an alert", () => {
  it("is allowed only for a visible product that is sold out right now", async () => {
    const u = await makeUser();
    const out = await makeProduct({ onHand: 0 });
    const inStock = await makeProduct({ onHand: 4 });
    const hidden = await makeProduct({ onHand: 0, status: "ARCHIVED" });
    const digital = await makeProduct({ type: "GIFT_CARD" });

    expect(await svc.setStockAlert(u.id, out.id, true, "en")).toEqual({
      status: "waiting",
      changed: true,
    });
    await expect(svc.setStockAlert(u.id, inStock.id, true, "en")).rejects.toMatchObject({
      code: "CONFLICT",
      details: { issue: "in_stock" },
    });
    for (const p of [hidden, digital]) {
      await expect(svc.setStockAlert(u.id, p.id, true, "en")).rejects.toMatchObject({
        details: { issue: "alert_unavailable" },
      });
    }
    await expect(svc.setStockAlert(u.id, randomUUID(), true, "en")).rejects.toMatchObject({
      details: { issue: "alert_unavailable" },
    });
    expect(await db().stockAlert.count()).toBe(1);
  });

  it("keeps one alert per person and product, and cancelling twice is harmless", async () => {
    const u = await makeUser();
    const p = await makeProduct({ onHand: 0 });
    await svc.setStockAlert(u.id, p.id, true, "en");
    expect(await svc.setStockAlert(u.id, p.id, true, "ar")).toEqual({
      status: "waiting",
      changed: false,
    });
    expect(await db().stockAlert.count()).toBe(1);
    expect((await alertOf(u.id, p.id))?.locale).toBe("en");
    expect(await svc.setStockAlert(u.id, p.id, false, "en")).toEqual({
      status: "cancelled",
      changed: true,
    });
    expect(await svc.setStockAlert(u.id, p.id, false, "en")).toEqual({
      status: "cancelled",
      changed: false,
    });
  });

  it("holds the cap under concurrent requests and is per person", async () => {
    const u = await makeUser();
    const other = await makeUser();
    const ps = await makeProducts(5, { onHand: 0 });
    const results = await Promise.allSettled(
      ps.map((p) => svc.setStockAlert(u.id, p.id, true, "en")),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(2);
    expect(await db().stockAlert.count({ where: { userId: u.id } })).toBe(2);
    const refused = results.find((r) => r.status === "rejected") as PromiseRejectedResult;
    expect(refused.reason).toMatchObject({ details: { issue: "alert_limit" } });
    expect(await svc.setStockAlert(other.id, ps[0]!.id, true, "en")).toMatchObject({
      changed: true,
    });
  });

  it("is refused before any work when the account's budget is spent", async () => {
    const u = await makeUser();
    const p = await makeProduct({ onHand: 0 });
    limiterAllows = false;
    await expect(svc.setStockAlert(u.id, p.id, true, "en")).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });
    expect(await db().stockAlert.count()).toBe(0);
  });

  it("rejects a language the shop does not have at the database", async () => {
    const u = await makeUser();
    const p = await makeProduct({ onHand: 0 });
    await expectDbError(
      db().stockAlert.create({
        data: { userId: u.id, productId: p.id, locale: "fr", createdAt: new Date() },
      }),
      /stock_alert_locale_check/,
    );
  });
});

describe("the alert job", () => {
  it("sends nothing while the product is still sold out", async () => {
    const u = await makeUser();
    const p = await makeProduct({ onHand: 0 });
    await svc.setStockAlert(u.id, p.id, true, "en");
    expect(await svc.sendStockAlerts(at(0))).toEqual({ products: 0, emails: 0 });
    expect(await mails()).toHaveLength(0);
    expect((await alertOf(u.id, p.id))?.notifiedAt).toBeNull();
  });

  it("queues one email in the person's language when stock returns, finishes the alert, and never sends twice", async () => {
    const en = await makeUser();
    const ar = await makeUser();
    const p = await makeProduct({ onHand: 0 });
    await svc.setStockAlert(en.id, p.id, true, "en", at(0));
    await svc.setStockAlert(ar.id, p.id, true, "ar", at(1000));
    await restock(p.id);

    expect(await svc.sendStockAlerts(at(60_000))).toEqual({ products: 1, emails: 2 });
    const rows = await mails();
    expect(rows.map((m) => m.locale).sort()).toEqual(["ar", "en"]);
    expect(rows.map((m) => m.toEmail).sort()).toEqual([en.email, ar.email].sort());
    const enRow = rows.find((m) => m.locale === "en")!;
    expect(enRow.payload).toMatchObject({
      productTitle: p.titleEn,
      productUrl: expect.stringContaining(`/en/p/${p.slug}`),
      alertsUrl: expect.stringContaining("/en/account/notifications"),
    });
    expect(rows.find((m) => m.locale === "ar")?.payload).toMatchObject({ productTitle: p.titleAr });
    expect(enRow.expiresAt.getTime() - enRow.createdAt.getTime()).toBe(24 * 3_600_000);
    expect((await alertOf(en.id, p.id))?.notifiedAt).toEqual(new Date(T0.getTime() + 60_000));

    expect(await svc.sendStockAlerts(at(120_000))).toEqual({ products: 0, emails: 0 });
    expect(await mails()).toHaveLength(2);
  });

  it("two overlapping runs send each email exactly once", async () => {
    const users = await Promise.all(Array.from({ length: 6 }, () => makeUser()));
    const p = await makeProduct({ onHand: 0 });
    for (const u of users) await svc.setStockAlert(u.id, p.id, true, "en", at(0));
    await restock(p.id);
    await Promise.all([
      svc.sendStockAlerts(at(1000)),
      svc.sendStockAlerts(at(1000)),
      svc.sendStockAlerts(at(1000)),
    ]);
    const rows = await mails();
    expect(rows).toHaveLength(6);
    expect(new Set(rows.map((m) => m.toEmail)).size).toBe(6);
  });

  it("sends at most one batch a day per product: a second wave waits out the window", async () => {
    const first = await makeUser();
    const second = await makeUser();
    const p = await makeProduct({ onHand: 0 });
    await svc.setStockAlert(first.id, p.id, true, "en", at(0));
    await restock(p.id);
    expect(await svc.sendStockAlerts(at(1000))).toMatchObject({ emails: 1 });

    // Sold out again, a new person asks, stock returns within the same day: not sent yet.
    await restock(p.id, 0);
    await svc.setStockAlert(second.id, p.id, true, "en", at(2000));
    await restock(p.id, 3);
    expect(await svc.sendStockAlerts(at(3_600_000))).toEqual({ products: 0, emails: 0 });
    expect((await alertOf(second.id, p.id))?.notifiedAt).toBeNull();

    // Just inside the window: still waiting. At the end of it: sent.
    expect(await svc.sendStockAlerts(at(1000 + ALERT_BATCH_INTERVAL_MS - 1))).toMatchObject({
      emails: 0,
    });
    expect(await svc.sendStockAlerts(at(1000 + ALERT_BATCH_INTERVAL_MS))).toMatchObject({
      emails: 1,
    });
    expect((await mails()).map((m) => m.toEmail)).toEqual([first.email, second.email]);
  });

  it("does not use up the day's slot when there was nothing to send", async () => {
    const u = await makeUser();
    const p = await makeProduct({ onHand: 0 });
    await restock(p.id);
    await svc.sendStockAlerts(at(0)); // in stock but nobody waiting
    await restock(p.id, 0);
    await svc.setStockAlert(u.id, p.id, true, "en", at(1000));
    await restock(p.id, 2);
    expect(await svc.sendStockAlerts(at(2000))).toMatchObject({ emails: 1 });
  });

  it("does not alert for a product that is hidden, or for an unverified account", async () => {
    const verified = await makeUser();
    const unverified = await makeUser({ emailVerified: false });
    const hidden = await makeProduct({ onHand: 0 });
    const visible = await makeProduct({ onHand: 0 });
    await svc.setStockAlert(verified.id, hidden.id, true, "en", at(0));
    await svc.setStockAlert(verified.id, visible.id, true, "en", at(0));
    await db().stockAlert.create({
      data: { userId: unverified.id, productId: visible.id, locale: "en", createdAt: T0 },
    });
    await restock(hidden.id);
    await restock(visible.id);
    await db().product.update({ where: { id: hidden.id }, data: { status: "ARCHIVED" } });
    await svc.sendStockAlerts(at(1000));
    expect((await mails()).map((m) => m.toEmail)).toEqual([verified.email]);
    expect((await alertOf(verified.id, hidden.id))?.notifiedAt).toBeNull();
    expect((await alertOf(unverified.id, visible.id))?.notifiedAt).toBeNull();
  });

  it("works for a bundle: it is back when its missing part is", async () => {
    const u = await makeUser();
    const cpu = await makeProduct({ onHand: 5 });
    const gpu = await makeProduct({ onHand: 0 });
    const bundle = await makeBundle({ components: [{ product: cpu }, { product: gpu }] });
    await svc.setStockAlert(u.id, bundle.id, true, "en", at(0));
    expect(await svc.sendStockAlerts(at(1000))).toMatchObject({ emails: 0 });
    await restock(gpu.id, 1);
    expect(await svc.sendStockAlerts(at(2000))).toMatchObject({ emails: 1 });
  });

  it("lets the same person ask again after an alert was sent (same row reopened)", async () => {
    const u = await makeUser();
    const p = await makeProduct({ onHand: 0 });
    await svc.setStockAlert(u.id, p.id, true, "en", at(0));
    await restock(p.id);
    await svc.sendStockAlerts(at(1000));
    await restock(p.id, 0);
    const before = await alertOf(u.id, p.id);
    expect(await svc.setStockAlert(u.id, p.id, true, "ar", at(5000))).toEqual({
      status: "waiting",
      changed: true,
    });
    const after = await alertOf(u.id, p.id);
    expect(after?.id).toBe(before?.id);
    expect(after).toMatchObject({ notifiedAt: null, locale: "ar" });
  });

  it("rolls back whole: a failure while queueing leaves the alert waiting and no email behind", async () => {
    const u = await makeUser();
    const p = await makeProduct({ onHand: 0 });
    await svc.setStockAlert(u.id, p.id, true, "en", at(0));
    await restock(p.id);
    // A title the email schema refuses (over 300 characters) makes enqueueEmail throw inside the transaction.
    await db().product.update({ where: { id: p.id }, data: { titleEn: "x".repeat(301) } });
    await expect(svc.sendStockAlerts(at(1000))).rejects.toThrow();
    expect(await mails()).toHaveLength(0);
    expect((await alertOf(u.id, p.id))?.notifiedAt).toBeNull();
    expect(await db().stockAlertDispatch.count()).toBe(0);
  });
});

describe("listing and pruning", () => {
  it("lists waiting alerts first, then recently sent ones, only for the caller", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const [p1, p2] = await makeProducts(2, { onHand: 0 });
    await svc.setStockAlert(a.id, p1!.id, true, "en", at(0));
    await restock(p1!.id);
    await svc.sendStockAlerts(at(1000));
    await svc.setStockAlert(a.id, p2!.id, true, "en", at(2000));
    await svc.setStockAlert(b.id, p2!.id, true, "en", at(2000));
    const list = await svc.listAlertsFor(a.id);
    expect(list.map((x) => [x.productId, x.notifiedAt === null])).toEqual([
      [p2!.id, true],
      [p1!.id, false],
    ]);
    expect((await svc.listAlertsFor(b.id)).map((x) => x.productId)).toEqual([p2!.id]);
  });

  it("prunes finished alerts older than the retention window and keeps waiting and recent ones", async () => {
    const u = await makeUser();
    const [old, recent, waiting] = await makeProducts(3, { onHand: 0 });
    const day = 86_400_000;
    const sent = (productId: string, daysAgo: number) =>
      db().stockAlert.create({
        data: {
          userId: u.id,
          productId,
          createdAt: new Date(T0.getTime() - (daysAgo + 1) * day),
          notifiedAt: new Date(T0.getTime() - daysAgo * day),
        },
      });
    await sent(old!.id, ALERT_RETENTION_DAYS + 1);
    await sent(recent!.id, ALERT_RETENTION_DAYS - 1);
    await db().stockAlert.create({
      data: { userId: u.id, productId: waiting!.id, createdAt: new Date(T0.getTime() - 90 * day) },
    });
    await db().stockAlertDispatch.create({
      data: { productId: old!.id, lastSentAt: new Date(T0.getTime() - 40 * day) },
    });
    expect(await svc.pruneStockAlerts(at(0))).toEqual({ alerts: 1, dispatches: 1 });
    expect((await db().stockAlert.findMany()).map((r) => r.productId).sort()).toEqual(
      [recent!.id, waiting!.id].sort(),
    );
  });

  it("goes with the account", async () => {
    const u = await makeUser();
    const p = await makeProduct({ onHand: 0 });
    await svc.setStockAlert(u.id, p.id, true, "en");
    await db().user.delete({ where: { id: u.id } });
    expect(await db().stockAlert.count()).toBe(0);
  });
});
