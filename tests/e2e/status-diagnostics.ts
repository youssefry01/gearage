import type { Page } from "@playwright/test";
import { withLocalDb } from "./restock";

const COMPONENTS = ["website", "api", "database", "email", "payments"] as const;

/** What the board shows right now: the overall state and each row's state, as one readable line. */
export async function readBoardStates(page: Page): Promise<string> {
  const overall = await page.getByTestId("status-overall").getAttribute("data-state");
  const rows = await page
    .getByTestId("status-row")
    .evaluateAll((els) =>
      els.map((e) => `${e.getAttribute("data-component")}=${e.getAttribute("data-state")}`),
    );
  const missing = COMPONENTS.filter((c) => !rows.some((r) => r.startsWith(`${c}=`)));
  return `overall=${overall} | ${rows.join(" ")}${missing.length ? ` | missing rows: ${missing.join(",")}` : ""}`;
}

/**
 * The same counts the page derives its email and payments rows from (src/server/repositories/status.repository.ts), read
 * straight from the LOCAL database, so a failed status test names the data behind the state instead of only the state.
 * Counts only: no address, no row content. Does nothing (returns a note) without DATABASE_URL, e.g. against a remote
 * server.
 */
export async function readStatusSignals(): Promise<string> {
  const text = await withLocalDb(async (client) => {
    const one = async (sql: string) => (await client.query(sql)).rows as Record<string, unknown>[];
    const emails = await one(
      `SELECT "status", count(*)::int AS n, min(coalesce("lockedUntil","nextAttemptAt")) FILTER (
         WHERE ("status"='PENDING' AND "nextAttemptAt" <= now() AT TIME ZONE 'UTC' - interval '15 minutes')
            OR ("status"='SENDING' AND "lockedUntil" <= now() AT TIME ZONE 'UTC' - interval '15 minutes')) AS oldest_overdue
       FROM "email_outbox" WHERE "createdAt" >= now() AT TIME ZONE 'UTC' - interval '60 minutes'
          OR "status" IN ('PENDING','SENDING') GROUP BY 1 ORDER BY 1`,
    );
    const pendingByTemplate = await one(
      `SELECT "template", "status", count(*)::int AS n FROM "email_outbox"
        WHERE "status" IN ('PENDING','SENDING','FAILED','EXPIRED')
          AND "createdAt" >= now() AT TIME ZONE 'UTC' - interval '60 minutes' GROUP BY 1,2 ORDER BY 3 DESC LIMIT 8`,
    );
    const payments = await one(
      `SELECT "status", ("providerRef" IS NULL) AS no_session, count(*)::int AS n FROM "payment"
        WHERE "createdAt" >= now() AT TIME ZONE 'UTC' - interval '60 minutes' GROUP BY 1,2 ORDER BY 1,2`,
    );
    const events = await one(
      `SELECT "outcome", count(*)::int AS n FROM "payment_event"
        WHERE "createdAt" >= now() AT TIME ZONE 'UTC' - interval '60 minutes' GROUP BY 1 ORDER BY 1`,
    );
    return { emails, pendingByTemplate, payments, events };
  });
  return text === undefined
    ? "signals: no DATABASE_URL, so the data behind the states was not read"
    : `signals (last 60 min): ${JSON.stringify(text)}`;
}

/**
 * The message for an assertion on the overall state: when it is not "operational" the failure names every row and the
 * data behind email and payments. Costs nothing when everything is operational.
 */
export async function explainStatus(page: Page): Promise<string> {
  const states = await readBoardStates(page);
  if (/overall=operational /.test(`${states} `)) return states;
  return `${states}\n${await readStatusSignals()}\nThe server log has a "status_not_operational" line with the reason codes.`;
}
