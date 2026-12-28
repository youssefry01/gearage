import { randomUUID } from "node:crypto";

/**
 * Optional error reporting to Sentry (free plan) through its plain HTTP "envelope" endpoint: no SDK, nothing in the
 * browser, nothing at all unless SENTRY_DSN is set. Personal data stays out: addresses and long numbers are blanked and
 * only the listed kinds of context are sent.
 */
type Target = { url: string; key: string };

export function parseDsn(dsn: string): Target | null {
  try {
    const u = new URL(dsn);
    const project = u.pathname.replace(/^\/+|\/+$/g, "");
    if (u.protocol !== "https:" || !u.username || !/^\d+$/.test(project)) return null;
    return { url: `https://${u.host}/api/${project}/envelope/`, key: u.username };
  } catch {
    return null;
  }
}

/** Email addresses and runs of 7 or more digits (phones, cards) never leave the server. */
export const scrub = (text: string): string =>
  text
    .replace(/[^\s@"'<>]+@[^\s@"'<>]+/g, "[email]")
    .replace(/\+?\d[\d ()-]{5,}\d/g, "[number]")
    .slice(0, 4000);

const SAFE_FIELDS = ["job", "template", "type", "provider", "digest", "route", "method", "reason"];

export function buildEnvelope(
  msg: string,
  fields: Record<string, unknown>,
  now = new Date(),
): string {
  const found = Object.values(fields).find((v): v is Error => v instanceof Error);
  const event = {
    event_id: randomUUID().replaceAll("-", ""),
    timestamp: now.toISOString(),
    platform: "node",
    level: "error",
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    release: process.env.VERCEL_GIT_COMMIT_SHA,
    logger: msg,
    // Groups by what went wrong, not by the text of one message.
    fingerprint: [msg, found?.name ?? "none"],
    message: { formatted: msg },
    tags: Object.fromEntries(
      SAFE_FIELDS.flatMap((k) => (typeof fields[k] === "string" ? [[k, scrub(fields[k])]] : [])),
    ),
    ...(found
      ? {
          exception: { values: [{ type: found.name, value: scrub(found.message) }] },
          extra: { stack: scrub(found.stack ?? "") },
        }
      : {}),
  };
  return [
    JSON.stringify({ event_id: event.event_id, sent_at: now.toISOString() }),
    JSON.stringify({ type: "event" }),
    JSON.stringify(event),
  ].join("\n");
}

/** At most this many reports a minute per server, so an outage cannot use up the free plan. */
const PER_MINUTE = 20;

export function createReporter(dsn: string, send: typeof fetch = fetch, clock = Date.now) {
  const target = parseDsn(dsn);
  let windowStart = 0;
  let sent = 0;
  return (msg: string, fields: Record<string, unknown>): void => {
    if (!target) return;
    const now = clock();
    if (now - windowStart > 60_000) [windowStart, sent] = [now, 0];
    if (++sent > PER_MINUTE) return;
    // Reporting must never break or slow down what it reports on.
    void send(target.url, {
      method: "POST",
      headers: {
        "content-type": "application/x-sentry-envelope",
        "x-sentry-auth": `Sentry sentry_version=7, sentry_client=store/1.0, sentry_key=${target.key}`,
      },
      body: buildEnvelope(msg, fields),
      signal: AbortSignal.timeout(3000),
    }).catch(() => undefined);
  };
}
