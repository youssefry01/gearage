import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cardPaymentsEnabled } from "@/server/payments";
import { readEmailCounts, readPaymentCounts } from "@/server/repositories/status.repository";
import { checkReadiness } from "@/server/services/health.service";
import {
  getSystemStatus,
  PROBE_TIMEOUT_MS,
  resetStatusCacheForTests,
  STATUS_TTL_MS,
} from "./status.service";

vi.mock("@/server/services/health.service", () => ({ checkReadiness: vi.fn() }));
vi.mock("@/server/repositories/status.repository", () => ({
  readEmailCounts: vi.fn(),
  readPaymentCounts: vi.fn(),
}));
vi.mock("@/server/payments", () => ({ cardPaymentsEnabled: vi.fn() }));
const readiness = vi.mocked(checkReadiness);
const emailCounts = vi.mocked(readEmailCounts);
const paymentCounts = vi.mocked(readPaymentCounts);
const cardOn = vi.mocked(cardPaymentsEnabled);

describe("getSystemStatus", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetStatusCacheForTests();
    readiness.mockReset();
    emailCounts.mockReset().mockResolvedValue({ sent: 0, failed: 0, oldestOverdueAt: null });
    paymentCounts.mockReset().mockResolvedValue({ attempts: 0, sessionFailures: 0, anomalies: 0 });
    cardOn.mockReset().mockReturnValue(true);
  });
  afterEach(() => vi.useRealTimers());

  it("is operational when the database answers quickly", async () => {
    readiness.mockResolvedValue({ db: "up", latencyMs: 12 });
    const s = await getSystemStatus();
    expect(s.overall).toBe("operational");
    expect(s.components).toEqual({
      website: "operational",
      api: "operational",
      database: "operational",
      email: "operational",
      payments: "operational",
    });
  });

  it("is degraded when the database is slow, down when it is not reachable", async () => {
    readiness.mockResolvedValue({ db: "up", latencyMs: 4000 });
    expect((await getSystemStatus()).components.database).toBe("degraded");
    resetStatusCacheForTests();
    readiness.mockResolvedValue({ db: "down", latencyMs: 5 });
    const s = await getSystemStatus();
    expect(s.components.database).toBe("down");
    expect(s.overall).toBe("down");
  });

  it("treats a hung probe as down instead of hanging", async () => {
    readiness.mockReturnValue(new Promise(() => undefined));
    const pending = getSystemStatus();
    await vi.advanceTimersByTimeAsync(PROBE_TIMEOUT_MS + 1);
    expect((await pending).components.database).toBe("down");
  });

  it("treats a throwing probe as down", async () => {
    readiness.mockRejectedValue(new Error("boom: password=hunter2"));
    const s = await getSystemStatus();
    expect(s.components.database).toBe("down");
    expect(JSON.stringify(s)).not.toContain("hunter2");
  });

  it("caches for the TTL, then refreshes", async () => {
    readiness.mockResolvedValue({ db: "up", latencyMs: 1 });
    await getSystemStatus();
    await getSystemStatus();
    expect(readiness).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(STATUS_TTL_MS + 1);
    await getSystemStatus();
    expect(readiness).toHaveBeenCalledTimes(2);
  });

  it("shares ONE probe between concurrent callers (single-flight)", async () => {
    readiness.mockResolvedValue({ db: "up", latencyMs: 1 });
    await Promise.all(Array.from({ length: 25 }, () => getSystemStatus()));
    expect(readiness).toHaveBeenCalledTimes(1);
  });

  it("exposes only coarse fields: no latency, host or error text", async () => {
    readiness.mockResolvedValue({ db: "up", latencyMs: 777 });
    const json = JSON.stringify(await getSystemStatus());
    expect(json).not.toContain("777");
    expect(Object.keys(JSON.parse(json) as object).sort()).toEqual([
      "checkedAt",
      "components",
      "overall",
    ]);
  });

  it("derives email and payments from our own records (no third-party call is even importable here)", async () => {
    readiness.mockResolvedValue({ db: "up", latencyMs: 1 });
    emailCounts.mockResolvedValue({ sent: 2, failed: 8, oldestOverdueAt: null });
    paymentCounts.mockResolvedValue({ attempts: 10, sessionFailures: 4, anomalies: 0 });
    const s = await getSystemStatus();
    expect(s.components.email).toBe("down");
    expect(s.components.payments).toBe("degraded");
    expect(s.overall).toBe("down");
  });

  it("measures how long the oldest queued email has waited", async () => {
    vi.setSystemTime(new Date("2026-12-12T12:00:00Z"));
    readiness.mockResolvedValue({ db: "up", latencyMs: 1 });
    emailCounts.mockResolvedValue({
      sent: 0,
      failed: 0,
      oldestOverdueAt: new Date("2026-12-12T11:30:00Z"),
    });
    expect((await getSystemStatus()).components.email).toBe("degraded");
  });

  it("keeps payments operational when card payment is off", async () => {
    readiness.mockResolvedValue({ db: "up", latencyMs: 1 });
    cardOn.mockReturnValue(false);
    paymentCounts.mockResolvedValue({ attempts: 10, sessionFailures: 10, anomalies: 3 });
    expect((await getSystemStatus()).components.payments).toBe("operational");
  });

  it("marks email and payments down when the database is down, without querying it", async () => {
    readiness.mockResolvedValue({ db: "down", latencyMs: 1 });
    const s = await getSystemStatus();
    expect(s.components.email).toBe("down");
    expect(s.components.payments).toBe("down");
    expect(emailCounts).not.toHaveBeenCalled();
    expect(paymentCounts).not.toHaveBeenCalled();
  });

  it("says degraded, not down, when the counts fail while the probe passed, and leaks no text", async () => {
    readiness.mockResolvedValue({ db: "up", latencyMs: 1 });
    emailCounts.mockRejectedValue(new Error("relation email_outbox: password=hunter2"));
    paymentCounts.mockRejectedValue(new Error("boom"));
    const s = await getSystemStatus();
    expect(s.components.email).toBe("degraded");
    expect(s.components.payments).toBe("degraded");
    expect(JSON.stringify(s)).not.toContain("hunter2");
  });
});
