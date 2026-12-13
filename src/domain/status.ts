/**
 * Public system status. Deliberately COARSE: three states and a fixed component list. No versions, hostnames,
 * latencies or error text ever leave the server (the /status page and footer dot only show these values).
 * Email and payments (M7b) are DERIVED from our own records (the outbox and the payment tables), never from a live call to
 * Brevo or the gateway, so a visit to /status costs no third-party request and cannot burn their quota.
 */
export const COMPONENT_STATES = ["operational", "degraded", "down"] as const;
export type ComponentState = (typeof COMPONENT_STATES)[number];

export const STATUS_COMPONENTS = ["website", "api", "database", "email", "payments"] as const;
export type StatusComponent = (typeof STATUS_COMPONENTS)[number];

export type SystemStatus = {
  overall: ComponentState;
  components: Record<StatusComponent, ComponentState>;
  /** ISO timestamp of the underlying check (the response may be a few seconds older due to caching). */
  checkedAt: string;
};

const RANK: Record<ComponentState, number> = { operational: 0, degraded: 1, down: 2 };

export const worstState = (states: readonly ComponentState[]): ComponentState =>
  states.reduce<ComponentState>((worst, s) => (RANK[s] > RANK[worst] ? s : worst), "operational");

/** Overall = the worst component. */
export const deriveOverall = (
  components: Record<StatusComponent, ComponentState>,
): ComponentState => worstState(Object.values(components));

/** A slow-but-answering dependency is "degraded"; no answer is "down". */
export const SLOW_PROBE_MS = 1500;

export function stateFromProbe(probe: { up: boolean; latencyMs: number }): ComponentState {
  if (!probe.up) return "down";
  return probe.latencyMs > SLOW_PROBE_MS ? "degraded" : "operational";
}

// --- Derived components (M7b, ADR 0038) -----------------------------------------------------------------------------

/** How far back the derived components look. Long enough to see a pattern, short enough to recover within the hour. */
export const SIGNAL_WINDOW_MINUTES = 60;
/** A share of 3 or fewer samples says nothing: below this many, the component stays operational. */
export const MIN_SAMPLE = 3;
/** Failure shares: at or above DEGRADED_SHARE is degraded, at or above DOWN_SHARE is down. */
export const DEGRADED_SHARE = 0.3;
export const DOWN_SHARE = 0.7;
/** A queued email overdue by more than this is degraded, by more than the second value is down. */
export const EMAIL_OVERDUE_DEGRADED_MIN = 15;
export const EMAIL_OVERDUE_DOWN_MIN = 60;
/** A payment attempt with no gateway session after this long counts as a failed start. */
export const PAYMENT_START_GRACE_SECONDS = 120;

const stateFromShare = (bad: number, total: number): ComponentState => {
  if (total < MIN_SAMPLE) return "operational";
  const share = bad / total;
  if (share >= DOWN_SHARE) return "down";
  return share >= DEGRADED_SHARE ? "degraded" : "operational";
};

export type EmailSignals = {
  /** Messages sent in the window. */
  sent: number;
  /** Messages that failed for good or expired unsent in the window. */
  failed: number;
  /** Minutes the oldest queued message has been overdue (past its next attempt, nobody picked it up), or null. */
  oldestOverdueMinutes: number | null;
};

/** Email is judged on what we SENT, not on a live call: a failure share and a queue nobody is working. */
export function emailState(signals: EmailSignals): ComponentState {
  const byFailures = stateFromShare(signals.failed, signals.sent + signals.failed);
  const overdue = signals.oldestOverdueMinutes;
  const byQueue: ComponentState =
    overdue === null || overdue <= EMAIL_OVERDUE_DEGRADED_MIN
      ? "operational"
      : overdue > EMAIL_OVERDUE_DOWN_MIN
        ? "down"
        : "degraded";
  return worstState([byFailures, byQueue]);
}

export type PaymentSignals = {
  /** Card payment is switched on (a gateway is configured). Cash on delivery needs none. */
  configured: boolean;
  /** Payment attempts started in the window. */
  attempts: number;
  /** Attempts that never got a gateway session (the gateway call failed). */
  sessionFailures: number;
  /** Verified callbacks we refused to act on (wrong amount, unknown order) in the window. */
  anomalies: number;
};

/**
 * Payments: operational when card payment is off (Cash on Delivery works and the gateway is not mentioned), otherwise
 * judged on how many attempts could not even open a gateway session, plus any verified callback that did not add up.
 * A declined card is the shopper's business and never counts.
 */
export function paymentsState(signals: PaymentSignals): ComponentState {
  if (!signals.configured) return "operational";
  const byStarts = stateFromShare(signals.sessionFailures, signals.attempts);
  const byAnomalies: ComponentState = signals.anomalies > 0 ? "degraded" : "operational";
  return worstState([byStarts, byAnomalies]);
}

/** Runtime guard for data read from the network (the footer dot parses /api/status). */
export function parseSystemStatus(value: unknown): SystemStatus | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  const state = (x: unknown): x is ComponentState => COMPONENT_STATES.some((s) => s === x);
  const comps = v["components"];
  if (!state(v["overall"]) || typeof comps !== "object" || comps === null) return null;
  const c = comps as Record<string, unknown>;
  if (!STATUS_COMPONENTS.every((k) => state(c[k]))) return null;
  return {
    overall: v["overall"],
    components: Object.fromEntries(
      STATUS_COMPONENTS.map((k) => [k, c[k]]),
    ) as SystemStatus["components"],
    checkedAt: typeof v["checkedAt"] === "string" ? v["checkedAt"] : "",
  };
}
