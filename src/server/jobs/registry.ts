import { logger } from "@/lib/logger";
import { SECURITY_EVENT_RETENTION_DAYS } from "@/domain/account";
import { UNVERIFIED_ACCOUNT_DAYS } from "@/domain/auth";
import { pruneAuthData } from "@/server/repositories/auth.repository";
import { pruneCounters } from "@/server/repositories/rate-limit.repository";
import { sendLowStockDigest } from "@/server/services/admin-stock.service";
import { pruneContactData } from "@/server/services/contact.service";
import { sendLegalNotices } from "@/server/services/legal.service";
import { dispatchDueEmails, pruneEmailOutbox } from "@/server/services/email.service";
import { expireReservations } from "@/server/services/inventory.service";
import { expireUnpaidCardOrders } from "@/server/services/order.service";
import { pruneOldZeroResults, runSearchIndexRebuild } from "@/server/services/search.service";
import { pruneStockAlerts, sendStockAlerts } from "@/server/services/stock-alert.service";
import { pruneOldTraffic } from "@/server/services/traffic.service";

export type JobCadence = "tick" | "daily";
export type Job = { name: string; cadence: JobCadence; run: () => Promise<void> };

/**
 * Every job MUST be idempotent and safe to run twice (ADR 0007): Vercel cron is best-effort and may double-fire.
 * Later milestones register more here (low-stock digest, abandoned-cart email...).
 */
const jobs: Job[] = [
  {
    // Housekeeping only: availability already ignores expired reservations, so correctness never depends on this job.
    name: "expire-stock-reservations",
    cadence: "tick",
    run: async () => {
      await expireReservations();
    },
  },
  {
    // Closes card orders that were never paid, once the payment window and a grace period have passed: releases the held
    // stock and the promo use and cancels the order (ADR 0036). Idempotent; a payment that lands later is owed back.
    name: "expire-unpaid-card-orders",
    cadence: "tick",
    run: async () => {
      await expireUnpaidCardOrders();
    },
  },
  {
    // Safety net only: triggers keep the search index current (ADR 0019).
    name: "rebuild-search-index",
    cadence: "daily",
    run: runSearchIndexRebuild,
  },
  {
    name: "prune-search-zero-results",
    cadence: "daily",
    run: async () => {
      await pruneOldZeroResults();
    },
  },
  {
    // Sends queued emails that were not dispatched inline and retries failures with backoff (ADR 0022).
    name: "dispatch-email-outbox",
    cadence: "tick",
    run: async () => {
      await dispatchDueEmails();
    },
  },
  {
    // Housekeeping only: the counter SQL already ignores expired windows (ADR 0021).
    name: "prune-rate-limit-counters",
    cadence: "daily",
    run: async () => {
      await pruneCounters(new Date());
    },
  },
  {
    name: "prune-email-outbox",
    cadence: "daily",
    run: async () => {
      await pruneEmailOutbox();
    },
  },
  {
    // Deletes accounts never verified within a week (so a squatted address is freed), expired codes and reset tokens,
    // expired sessions, old lockout rows (ADR 0024) and security events older than about 12 months (
    // ADR 0025). Safe to run twice.
    name: "prune-auth-data",
    cadence: "daily",
    run: async () => {
      const now = new Date();
      const result = await pruneAuthData(
        now,
        new Date(now.getTime() - UNVERIFIED_ACCOUNT_DAYS * 86_400_000),
        new Date(now.getTime() - SECURITY_EVENT_RETENTION_DAYS * 86_400_000),
      );
      logger.info("auth_pruned", result);
    },
  },
  {
    // Queues "back in stock" emails for waiting alerts whose product is available again; at most one batch a day per
    // product (ADR 0042). Idempotent: an alert is finished in the same transaction that queues its email.
    name: "send-stock-alerts",
    cadence: "tick",
    run: async () => {
      await sendStockAlerts();
    },
  },
  {
    name: "prune-stock-alerts",
    cadence: "daily",
    run: async () => {
      await pruneStockAlerts();
    },
  },
  {
    // Advance notice of a material change to the terms, a few hundred emails a day (ADR 0047).
    name: "send-legal-notices",
    cadence: "daily",
    run: async () => {
      await sendLegalNotices();
    },
  },
  {
    name: "prune-contact-data",
    cadence: "daily",
    run: async () => {
      await pruneContactData();
    },
  },
  {
    // One email when more products reach their warning level; nothing while the list stays the same.
    name: "low-stock-digest",
    cadence: "daily",
    run: async () => {
      await sendLowStockDigest();
    },
  },
  {
    name: "prune-traffic",
    cadence: "daily",
    run: async () => {
      await pruneOldTraffic();
    },
  },
  {
    name: "noop-heartbeat",
    cadence: "tick",
    run: async () => {
      logger.debug("job_heartbeat");
    },
  },
];

export type JobResult = { name: string; ok: boolean; ms: number };

export async function runJobs(cadence: JobCadence): Promise<JobResult[]> {
  const results: JobResult[] = [];
  for (const job of jobs.filter((j) => j.cadence === cadence)) {
    const start = performance.now();
    try {
      await job.run();
      results.push({ name: job.name, ok: true, ms: Math.round(performance.now() - start) });
    } catch (err) {
      logger.error("job_failed", { job: job.name, err });
      results.push({ name: job.name, ok: false, ms: Math.round(performance.now() - start) });
    }
  }
  return results;
}
