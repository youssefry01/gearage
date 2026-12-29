import { after } from "next/server";
import { getEnv, isTestMode } from "@/lib/env";
import { logger } from "@/lib/logger";
import { claimJobRun } from "@/server/repositories/job-run.repository";
import { runJobs, type JobResult } from "./registry";

/** How often the frequent jobs run while the store is in use. The outside schedule aims for the same. */
const EVERY_MS = 10 * 60_000;
/** One server asks the database at most this often. */
const ASK_EVERY_MS = 60_000;

/** A scheduled run: always runs, and counts, so visits do not repeat it straight away. */
export async function runScheduledTick(now = new Date()): Promise<JobResult[]> {
  await claimJobRun("tick", now, 0);
  return runJobs("tick");
}

/** Runs the frequent jobs when none started in the last ten minutes. */
export async function runOverdueTick(now = new Date()): Promise<boolean> {
  if (!(await claimJobRun("tick", now, EVERY_MS))) return false;
  await runJobs("tick");
  return true;
}

let askedAt = 0;

/**
 * Called on requests that reach the server anyway. The jobs run after the answer was sent, so nobody waits for them, and
 * the store does not depend on an outside schedule being on time. Off in test runs, which start the jobs themselves.
 */
export function catchUpAfterResponse(): void {
  if (isTestMode(getEnv()) || Date.now() - askedAt < ASK_EVERY_MS) return;
  askedAt = Date.now();
  after(async () => {
    try {
      if (await runOverdueTick()) logger.info("jobs_caught_up");
    } catch (err) {
      logger.warn("jobs_catch_up_failed", { err });
    }
  });
}
