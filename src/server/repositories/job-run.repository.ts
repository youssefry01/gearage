import { getDb } from "@/server/db";
import { utc } from "@/server/repositories/inventory.repository";

/** Takes the next run when the last one started at least `everyMs` ago. Only one of many simultaneous callers gets it. */
export async function claimJobRun(cadence: string, now: Date, everyMs: number): Promise<boolean> {
  const due = new Date(now.getTime() - everyMs);
  const rows = await getDb().$queryRaw<{ cadence: string }[]>`
    INSERT INTO "job_run" ("cadence", "startedAt") VALUES (${cadence}, ${utc(now)})
    ON CONFLICT ("cadence") DO UPDATE SET "startedAt" = EXCLUDED."startedAt"
    WHERE "job_run"."startedAt" <= ${utc(due)}
    RETURNING "cadence"`;
  return rows.length === 1;
}
