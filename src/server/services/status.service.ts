import {
  deriveOverall,
  emailState,
  paymentsState,
  PAYMENT_START_GRACE_SECONDS,
  SIGNAL_WINDOW_MINUTES,
  stateFromProbe,
  EMAIL_OVERDUE_DEGRADED_MIN,
  type ComponentState,
  type SystemStatus,
} from "@/domain/status";
import { logger } from "@/lib/logger";
import { cardPaymentsEnabled } from "@/server/payments";
import { readEmailCounts, readPaymentCounts } from "@/server/repositories/status.repository";
import { checkReadiness } from "@/server/services/health.service";

/** One real database probe (and its three small counts) at most every TTL per server instance, however much traffic hits /api/status. */
export const STATUS_TTL_MS = 60_000;
/** A hung database must not hang the endpoint: no answer within this window means "down". */
export const PROBE_TIMEOUT_MS = 2_500;

let cache: { value: SystemStatus; expiresAt: number } | null = null;
let inflight: Promise<SystemStatus> | null = null;

export function resetStatusCacheForTests(): void {
  cache = null;
  inflight = null;
}

async function probeDatabase(): Promise<ComponentState> {
  const timeout = new Promise<"timeout">((resolve) =>
    setTimeout(() => resolve("timeout"), PROBE_TIMEOUT_MS).unref?.(),
  );
  try {
    const result = await Promise.race([checkReadiness(), timeout]);
    if (result === "timeout") return "down";
    return stateFromProbe({ up: result.db === "up", latencyMs: result.latencyMs });
  } catch {
    return "down";
  }
}

/** Rejects after the probe window, so a slow count cannot hang the endpoint either. */
function withTimeout<T>(work: Promise<T>): Promise<T> {
  return Promise.race([
    work,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("status_timeout")), PROBE_TIMEOUT_MS).unref?.(),
    ),
  ]);
}

/**
 * Email and payments come from our own records, never from a call to Brevo or the gateway (ADR 0038). With the database
 * down neither can be used (the outbox and the orders live there), so both are down. If the counts themselves fail
 * while the probe passed, the honest answer is "degraded": something is wrong but we cannot say what.
 */
async function deriveFromRecords(
  database: ComponentState,
  now: Date,
): Promise<{ email: ComponentState; payments: ComponentState }> {
  if (database === "down") return { email: "down", payments: "down" };
  const since = new Date(now.getTime() - SIGNAL_WINDOW_MINUTES * 60_000);
  const overdueBefore = new Date(now.getTime() - EMAIL_OVERDUE_DEGRADED_MIN * 60_000);
  const startedBefore = new Date(now.getTime() - PAYMENT_START_GRACE_SECONDS * 1000);
  const [email, payments] = await Promise.all([
    withTimeout(readEmailCounts(since, overdueBefore))
      .then((c): ComponentState =>
        emailState({
          sent: c.sent,
          failed: c.failed,
          oldestOverdueMinutes: c.oldestOverdueAt
            ? Math.floor((now.getTime() - c.oldestOverdueAt.getTime()) / 60_000)
            : null,
        }),
      )
      .catch((): ComponentState => {
        logger.warn("status_signal_failed", { component: "email" });
        return "degraded";
      }),
    withTimeout(readPaymentCounts(since, startedBefore))
      .then((c): ComponentState => paymentsState({ configured: cardPaymentsEnabled(), ...c }))
      .catch((): ComponentState => {
        logger.warn("status_signal_failed", { component: "payments" });
        return "degraded";
      }),
  ]);
  return { email, payments };
}

async function compute(): Promise<SystemStatus> {
  const database = await probeDatabase();
  const derived = await deriveFromRecords(database, new Date());
  const components = {
    // If this code is running, the website and API are serving requests.
    website: "operational",
    api: "operational",
    database,
    ...derived,
  } as const;
  const value: SystemStatus = {
    overall: deriveOverall(components),
    components,
    checkedAt: new Date().toISOString(),
  };
  cache = { value, expiresAt: Date.now() + STATUS_TTL_MS };
  return value;
}

/**
 * Coarse public status. Cached in memory with single-flight: concurrent callers share one probe, and nothing
 * touches the database more than once per TTL. Never throws and never includes error details.
 */
export async function getSystemStatus(): Promise<SystemStatus> {
  if (cache && cache.expiresAt > Date.now()) return cache.value;
  inflight ??= compute().finally(() => {
    inflight = null;
  });
  return inflight;
}
