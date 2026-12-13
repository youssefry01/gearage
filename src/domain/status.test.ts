import { describe, expect, it } from "vitest";
import {
  deriveOverall,
  emailState,
  EMAIL_OVERDUE_DEGRADED_MIN,
  EMAIL_OVERDUE_DOWN_MIN,
  MIN_SAMPLE,
  parseSystemStatus,
  paymentsState,
  SLOW_PROBE_MS,
  stateFromProbe,
  worstState,
} from "./status";

const ALL_UP = {
  website: "operational",
  api: "operational",
  database: "operational",
  email: "operational",
  payments: "operational",
} as const;

describe("status domain", () => {
  it("worstState picks the most severe", () => {
    expect(worstState([])).toBe("operational");
    expect(worstState(["operational", "degraded"])).toBe("degraded");
    expect(worstState(["degraded", "down", "operational"])).toBe("down");
  });
  it("overall is the worst component", () => {
    expect(deriveOverall(ALL_UP)).toBe("operational");
    expect(deriveOverall({ ...ALL_UP, database: "degraded" })).toBe("degraded");
    expect(deriveOverall({ ...ALL_UP, payments: "down" })).toBe("down");
  });
  it("a slow answer is degraded, no answer is down", () => {
    expect(stateFromProbe({ up: true, latencyMs: 20 })).toBe("operational");
    expect(stateFromProbe({ up: true, latencyMs: SLOW_PROBE_MS })).toBe("operational");
    expect(stateFromProbe({ up: true, latencyMs: SLOW_PROBE_MS + 1 })).toBe("degraded");
    expect(stateFromProbe({ up: false, latencyMs: 1 })).toBe("down");
  });
  it("parseSystemStatus accepts the contract and rejects anything else", () => {
    const good = {
      overall: "degraded",
      components: { ...ALL_UP, database: "degraded" },
      checkedAt: "2026-10-11T10:00:00.000Z",
    };
    expect(parseSystemStatus(good)?.overall).toBe("degraded");
    expect(parseSystemStatus({ ...good, overall: "on fire" })).toBeNull();
    expect(parseSystemStatus({ ...good, components: { website: "operational" } })).toBeNull();
    expect(parseSystemStatus(null)).toBeNull();
    expect(parseSystemStatus("up")).toBeNull();
  });
  it("parseSystemStatus drops unknown fields (nothing extra can leak through)", () => {
    const parsed = parseSystemStatus({
      overall: "operational",
      components: { ...ALL_UP, secret: "x" },
      checkedAt: "t",
      host: "db.internal",
    });
    expect(JSON.stringify(parsed)).not.toContain("db.internal");
    expect(JSON.stringify(parsed)).not.toContain("secret");
  });
});

describe("emailState (derived from the outbox, never a live call)", () => {
  const base = { sent: 0, failed: 0, oldestOverdueMinutes: null };
  it("is operational with no traffic, and with too few samples to judge", () => {
    expect(emailState(base)).toBe("operational");
    expect(emailState({ ...base, failed: MIN_SAMPLE - 1 })).toBe("operational");
  });
  it("judges the failure share once there are enough samples", () => {
    expect(emailState({ ...base, sent: 9, failed: 1 })).toBe("operational");
    expect(emailState({ ...base, sent: 7, failed: 3 })).toBe("degraded");
    expect(emailState({ ...base, sent: 2, failed: 8 })).toBe("down");
    expect(emailState({ ...base, failed: MIN_SAMPLE })).toBe("down");
  });
  it("judges a queue nobody is working by how long the oldest message has waited", () => {
    expect(emailState({ ...base, oldestOverdueMinutes: EMAIL_OVERDUE_DEGRADED_MIN })).toBe(
      "operational",
    );
    expect(emailState({ ...base, oldestOverdueMinutes: EMAIL_OVERDUE_DEGRADED_MIN + 1 })).toBe(
      "degraded",
    );
    expect(emailState({ ...base, oldestOverdueMinutes: EMAIL_OVERDUE_DOWN_MIN })).toBe("degraded");
    expect(emailState({ ...base, oldestOverdueMinutes: EMAIL_OVERDUE_DOWN_MIN + 1 })).toBe("down");
  });
  it("takes the worse of the two signals", () => {
    expect(emailState({ sent: 7, failed: 3, oldestOverdueMinutes: 90 })).toBe("down");
  });
});

describe("paymentsState", () => {
  const on = { configured: true, attempts: 0, sessionFailures: 0, anomalies: 0 };
  it("is operational when card payment is off, whatever the numbers say (cash on delivery works)", () => {
    expect(
      paymentsState({ configured: false, attempts: 10, sessionFailures: 10, anomalies: 5 }),
    ).toBe("operational");
  });
  it("is operational with no attempts or too few to judge", () => {
    expect(paymentsState(on)).toBe("operational");
    expect(
      paymentsState({ ...on, attempts: MIN_SAMPLE - 1, sessionFailures: MIN_SAMPLE - 1 }),
    ).toBe("operational");
  });
  it("judges the share of attempts that could not open a gateway session", () => {
    expect(paymentsState({ ...on, attempts: 10, sessionFailures: 2 })).toBe("operational");
    expect(paymentsState({ ...on, attempts: 10, sessionFailures: 3 })).toBe("degraded");
    expect(paymentsState({ ...on, attempts: 10, sessionFailures: 7 })).toBe("down");
  });
  it("a verified callback that did not add up is degraded, never down by itself", () => {
    expect(paymentsState({ ...on, anomalies: 1 })).toBe("degraded");
    expect(paymentsState({ ...on, attempts: 10, sessionFailures: 8, anomalies: 1 })).toBe("down");
  });
});
