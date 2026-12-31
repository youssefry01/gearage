import { z } from "zod";
import { paymobKeyMode } from "../domain/paymob-mode";
import { publicAddress } from "./public-address";

/** An empty value in .env (`EMAIL_REPLY_TO=`) means "not set", never "set to the empty string". */
const blankIsUnset = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const optional = <T extends z.ZodType>(schema: T) => z.preprocess(blankIsUnset, schema.optional());
const withDefault = <T extends z.ZodType>(schema: T, value: z.output<T>) =>
  z.preprocess(blankIsUnset, schema.default(value as never));

const serverSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_URL: z.url().default("http://localhost:3000"),
  /** Pooled connection (pgbouncer/Supabase pooler) used at runtime. */
  DATABASE_URL: z.string().min(1),
  /** Direct connection used only by Prisma migrations. */
  DIRECT_URL: optional(z.string().min(1)),
  /** Shared secret for /api/cron/*; min 32 chars. */
  CRON_SECRET: z.string().min(32, "CRON_SECRET must be at least 32 characters"),
  LOG_LEVEL: withDefault(z.enum(["debug", "info", "warn", "error"]), "info"),
  /** Where product images live (src/server/storage): the local disk, or Supabase Storage in production. */
  STORAGE_PROVIDER: withDefault(z.enum(["local", "supabase"]), "local"),
  /** With `supabase`: the project address, its service key (server only, it can write) and a public bucket. */
  SUPABASE_URL: optional(z.url()),
  SUPABASE_SERVICE_KEY: optional(z.string().min(20)),
  SUPABASE_BUCKET: withDefault(z.string().regex(/^[a-z0-9-]{3,63}$/), "images"),
  STORAGE_LOCAL_DIR: withDefault(z.string().min(1), "public/uploads"),
  STORAGE_PUBLIC_BASE_URL: withDefault(z.string().min(1), "/uploads"),
  /** "false" hides the illustrative-catalog banner. Launch only, after prices and specs are verified (HANDOFF). */
  CATALOG_DEMO_NOTICE: z.string().optional(),
  /** "1" exposes /{locale}/styleguide outside `next dev` (e2e on a production build). Keep "0" in production. */
  ENABLE_STYLEGUIDE: withDefault(z.enum(["0", "1"]), "0"),

  // --- Authentication and security ---
  /** Signs sessions and derives the keys that hash identifiers for rate limits and view counts. `openssl rand -hex 32`. */
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
  /**
   * Pepper VERSION 1, used as the Argon2 secret. LOSING OR CHANGING IT INVALIDATES EVERY STORED PASSWORD (ADR 0003).
   * To rotate, add PASSWORD_PEPPER_V2 and set PASSWORD_PEPPER_CURRENT_VERSION=2; never edit or delete an old one.
   */
  PASSWORD_PEPPER: z.string().min(32, "PASSWORD_PEPPER must be at least 32 characters"),
  PASSWORD_PEPPER_CURRENT_VERSION: withDefault(z.coerce.number().int().min(1).max(9999), 1),
  /**
   * Encrypts gift card codes (ADR 0059). LOSING IT LOSES EVERY CODE. Without it the hosted store refuses to store codes. To
   * change it, add GIFT_CODE_KEY_V2 and set GIFT_CODE_KEY_CURRENT_VERSION=2; keep the old one.
   */
  GIFT_CODE_KEY: optional(z.string().min(32, "GIFT_CODE_KEY must be at least 32 characters")),
  GIFT_CODE_KEY_CURRENT_VERSION: withDefault(z.coerce.number().int().min(1).max(9999), 1),
  /** "1" when the app runs behind exactly one proxy that sets the client IP (Vercel is detected by itself). */
  TRUST_PROXY_HEADERS: withDefault(z.enum(["0", "1"]), "0"),

  // --- Email (ADR 0022) ---
  /** `brevo` sends real email; `log` writes it to EMAIL_LOG_DIR. Default: brevo when BREVO_API_KEY is set, else log. */
  EMAIL_PROVIDER: optional(z.enum(["brevo", "log"])),
  BREVO_API_KEY: optional(z.string().min(10)),
  /** The verified sender address in Brevo. */
  EMAIL_FROM: optional(z.email()),
  /** Display name of the sender; defaults to the store name from the brand config. */
  EMAIL_FROM_NAME: optional(z.string().max(80)),
  EMAIL_REPLY_TO: optional(z.email()),
  /** Emails the plan sends in a day (Brevo free: 300). People without a proved address may cause half of them (ADR 0063). */
  EMAIL_DAILY_LIMIT: withDefault(z.coerce.number().int().min(20).max(10_000_000), 300),
  /** Where the `log` provider writes emails. Gitignored. */
  EMAIL_LOG_DIR: withDefault(z.string().min(1), ".emails"),

  // --- Card payments (ADR 0036) ---
  /**
   * `paymob` charges cards through Paymob (sandbox keys give a sandbox); `mock` is a fake gateway for development and
   * tests; `none` (the default) turns card payment off and the store takes Cash on Delivery only. Test mode ALWAYS
   * means `mock`: a test run can never reach a real gateway. `mock` is refused in production.
   */
  PAYMENT_PROVIDER: optional(z.enum(["none", "paymob", "mock"])),
  /** Paymob "Secret Key" (Dashboard > Settings > Account Info / API keys). Server only: creates payment sessions. */
  PAYMOB_SECRET_KEY: optional(z.string().min(10)),
  /** Paymob "Public Key": identifies the merchant on the hosted checkout page. */
  PAYMOB_PUBLIC_KEY: optional(z.string().min(10)),
  /** Paymob "HMAC secret": verifies every callback. Never leaves the server. */
  PAYMOB_HMAC_SECRET: optional(z.string().min(10)),
  /** The id of the CARD integration (Developers > Payment Integrations); the sandbox and live ids differ. */
  PAYMOB_INTEGRATION_ID: optional(z.coerce.number().int().positive()),
  PAYMOB_BASE_URL: withDefault(z.url(), "https://accept.paymob.com"),

  // --- Rate limiting (ADR 0021) ---
  /** Cloudflare Turnstile, a bot check on the sign-up form (ADR 0063). Both or neither. */
  TURNSTILE_SITE_KEY: optional(z.string().min(10).max(100)),
  TURNSTILE_SECRET_KEY: optional(z.string().min(10).max(100)),

  UPSTASH_REDIS_REST_URL: optional(z.url()),
  UPSTASH_REDIS_REST_TOKEN: optional(z.string().min(10)),

  // --- Monitoring and statistics (ADR 0049) ---
  /** Sentry project address. Set = server errors are also reported there, without personal data. */
  SENTRY_DSN: optional(z.url()),
  /** "vercel" = page statistics by Vercel Web Analytics, only for visitors who allowed them. */
  NEXT_PUBLIC_ANALYTICS: optional(z.enum(["none", "vercel"])),

  // --- Test safety (set by vitest and Playwright, never by hand) ---
  /** "1" forces the log email provider, disables Upstash and Brevo, whatever .env contains. */
  TEST_MODE: withDefault(z.enum(["0", "1"]), "0"),
  /** Test-only: multiplies every rate-limit maximum so parallel e2e workers sharing one IP are not throttled. */
  RATE_LIMIT_SCALE: withDefault(z.coerce.number().int().min(1).max(1000), 1),
  /** Set by Vercel ("production" | "preview" | "development"). */
  VERCEL_ENV: optional(z.string()),
});

export type Env = z.infer<typeof serverSchema>;

/** True under vitest (NODE_ENV=test) and whenever TEST_MODE=1 (Playwright). */
export function isTestMode(env: Pick<Env, "NODE_ENV" | "TEST_MODE">): boolean {
  return env.NODE_ENV === "test" || env.TEST_MODE === "1";
}

/** Which email provider runs. Test mode ALWAYS means `log`: a test run can never send real email. */
export function resolveEmailProvider(
  env: Pick<Env, "NODE_ENV" | "TEST_MODE" | "EMAIL_PROVIDER" | "BREVO_API_KEY">,
): "brevo" | "log" {
  if (isTestMode(env)) return "log";
  return env.EMAIL_PROVIDER ?? (env.BREVO_API_KEY ? "brevo" : "log");
}

/** Which card gateway runs. Test mode ALWAYS means `mock`: a test run can never charge a real card. */
export function resolvePaymentProvider(
  env: Pick<Env, "NODE_ENV" | "TEST_MODE" | "PAYMENT_PROVIDER">,
): "none" | "paymob" | "mock" {
  if (isTestMode(env)) return "mock";
  return env.PAYMENT_PROVIDER ?? "none";
}

/** Upstash is used only with both REST values present and never in test mode. */
export function upstashConfig(
  env: Pick<Env, "NODE_ENV" | "TEST_MODE" | "UPSTASH_REDIS_REST_URL" | "UPSTASH_REDIS_REST_TOKEN">,
): { url: string; token: string } | null {
  if (isTestMode(env)) return null;
  if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) return null;
  return { url: env.UPSTASH_REDIS_REST_URL, token: env.UPSTASH_REDIS_REST_TOKEN };
}

const PEPPER_NAME = /^PASSWORD_PEPPER_V(\d{1,4})$/;
const CODE_KEY_NAME = /^GIFT_CODE_KEY_V(\d{1,4})$/;
const PEPPER_MIN_LENGTH = 32;

/** Versions of one secret: version 1 is NAME, later ones NAME_V2, NAME_V3... */
function versionsOf(name: string, later: RegExp, source: NodeJS.ProcessEnv): Map<number, string> {
  const found = new Map<number, string>();
  if (source[name]) found.set(1, source[name]);
  for (const [key, value] of Object.entries(source)) {
    const m = later.exec(key);
    if (m && value) found.set(Number(m[1]), value);
  }
  return found;
}
export const loadPeppers = (source: NodeJS.ProcessEnv): Map<number, string> =>
  versionsOf("PASSWORD_PEPPER", PEPPER_NAME, source);
export const loadCodeKeys = (source: NodeJS.ProcessEnv): Map<number, string> =>
  versionsOf("GIFT_CODE_KEY", CODE_KEY_NAME, source);

/**
 * What is wrong with the hosted store's database address, or null. The driver reads anything it does not understand as
 * "the database on this machine", so without this a mistyped address only shows up as a failed connection.
 */
function hostedDatabaseProblem(address: string): string | null {
  const url = URL.canParse(address) ? new URL(address) : null;
  if (!url || !/^postgres(ql)?:$/.test(url.protocol) || !url.hostname)
    return "DATABASE_URL must start with postgresql:// and name the server (not the JDBC or psql form)";
  if (/^(localhost|127\.[\d.]+|\[::1\])$/i.test(url.hostname))
    return "DATABASE_URL points at this machine; the hosted store needs the hosted database";
  return null;
}

/** Cross-field rules that one field's schema cannot express. Returns readable problems (empty when fine). */
function crossChecks(source: NodeJS.ProcessEnv, env: Env): string[] {
  const problems: string[] = [];
  const hasUrl = Boolean(env.UPSTASH_REDIS_REST_URL);
  const hasToken = Boolean(env.UPSTASH_REDIS_REST_TOKEN);
  if (hasUrl !== hasToken) {
    problems.push(
      "UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN must be set together (or both left empty)",
    );
  }
  if (resolveEmailProvider(env) === "brevo") {
    if (!env.BREVO_API_KEY) problems.push("BREVO_API_KEY is required when EMAIL_PROVIDER=brevo");
    if (!env.EMAIL_FROM) problems.push("EMAIL_FROM is required when EMAIL_PROVIDER=brevo");
  }
  if (env.STORAGE_PROVIDER === "supabase") {
    if (!env.SUPABASE_URL) problems.push("SUPABASE_URL is required when STORAGE_PROVIDER=supabase");
    if (!env.SUPABASE_SERVICE_KEY)
      problems.push("SUPABASE_SERVICE_KEY is required when STORAGE_PROVIDER=supabase");
    if (!env.STORAGE_PUBLIC_BASE_URL.startsWith("https://"))
      problems.push(
        "STORAGE_PUBLIC_BASE_URL must be the bucket's public https address when STORAGE_PROVIDER=supabase",
      );
    // Supabase shows several addresses for one bucket (S3, signed, public); browsers can only read the public one.
    // Another host is fine: a CDN may stand in front.
    else if (
      env.SUPABASE_URL &&
      /^https:\/\/[^/]+\.supabase\.co(\/|$)/i.test(env.STORAGE_PUBLIC_BASE_URL)
    ) {
      const expected = `${env.SUPABASE_URL.replace(/\/+$/, "")}/storage/v1/object/public/${env.SUPABASE_BUCKET}`;
      if (env.STORAGE_PUBLIC_BASE_URL.replace(/\/+$/, "") !== expected)
        problems.push(`STORAGE_PUBLIC_BASE_URL must be ${expected}`);
    }
  }
  if (Boolean(env.TURNSTILE_SITE_KEY) !== Boolean(env.TURNSTILE_SECRET_KEY))
    problems.push("TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY must be set together");
  const gateway = resolvePaymentProvider(env);
  if (gateway === "paymob") {
    const missing = (
      [
        ["PAYMOB_SECRET_KEY", env.PAYMOB_SECRET_KEY],
        ["PAYMOB_PUBLIC_KEY", env.PAYMOB_PUBLIC_KEY],
        ["PAYMOB_HMAC_SECRET", env.PAYMOB_HMAC_SECRET],
        ["PAYMOB_INTEGRATION_ID", env.PAYMOB_INTEGRATION_ID],
      ] as const
    )
      .filter(([, v]) => v === undefined)
      .map(([name]) => name);
    if (missing.length > 0)
      problems.push(
        `${missing.join(", ")} ${missing.length === 1 ? "is" : "are"} required when PAYMENT_PROVIDER=paymob`,
      );
  }
  if (gateway === "paymob") {
    const modes = [paymobKeyMode(env.PAYMOB_SECRET_KEY), paymobKeyMode(env.PAYMOB_PUBLIC_KEY)];
    if (modes.includes("test") && modes.includes("live"))
      problems.push("PAYMOB_SECRET_KEY and PAYMOB_PUBLIC_KEY must both be test keys or both live");
    // Sample prices and products must never take real money.
    if (modes.includes("live") && env.CATALOG_DEMO_NOTICE !== "false")
      problems.push("Live Paymob keys need the real catalog (CATALOG_DEMO_NOTICE=false)");
  }
  if (gateway === "mock" && env.NODE_ENV === "production" && !isTestMode(env))
    problems.push(
      "PAYMENT_PROVIDER=mock is not allowed in production (use paymob, or none for Cash on Delivery only)",
    );
  const peppers = loadPeppers(source);
  for (const [version, value] of peppers) {
    if (value.length < PEPPER_MIN_LENGTH) {
      problems.push(
        `${version === 1 ? "PASSWORD_PEPPER" : `PASSWORD_PEPPER_V${version}`} must be at least ${PEPPER_MIN_LENGTH} characters`,
      );
    }
  }
  if (!peppers.has(env.PASSWORD_PEPPER_CURRENT_VERSION)) {
    problems.push(
      `PASSWORD_PEPPER_CURRENT_VERSION=${env.PASSWORD_PEPPER_CURRENT_VERSION} has no matching pepper (set PASSWORD_PEPPER${env.PASSWORD_PEPPER_CURRENT_VERSION === 1 ? "" : `_V${env.PASSWORD_PEPPER_CURRENT_VERSION}`})`,
    );
  }
  const codeKeys = loadCodeKeys(source);
  for (const [version, value] of codeKeys)
    if (value.length < PEPPER_MIN_LENGTH)
      problems.push(
        `GIFT_CODE_KEY version ${version} must be at least ${PEPPER_MIN_LENGTH} characters`,
      );
  if (codeKeys.size > 0 && !codeKeys.has(env.GIFT_CODE_KEY_CURRENT_VERSION))
    problems.push(
      `GIFT_CODE_KEY_CURRENT_VERSION=${env.GIFT_CODE_KEY_CURRENT_VERSION} has no matching key`,
    );
  if (env.VERCEL_ENV === "production") {
    const database = hostedDatabaseProblem(env.DATABASE_URL);
    if (database) problems.push(database);
    if (env.STORAGE_PROVIDER === "local")
      problems.push("STORAGE_PROVIDER=local is not allowed on Vercel (its disk is read-only)");
    if (!env.APP_URL.startsWith("https://"))
      problems.push("APP_URL must be the store's https address in production");
    if (env.TEST_MODE === "1") problems.push("TEST_MODE must not be 1 in production");
    if (env.RATE_LIMIT_SCALE !== 1) problems.push("RATE_LIMIT_SCALE must be 1 in production");
    if (resolveEmailProvider(env) === "log")
      problems.push("EMAIL_PROVIDER=log is not allowed in production (set BREVO_API_KEY)");
  }
  return problems;
}

let cached: Env | undefined;

/** Parse and cache server env. Throws a readable error listing every invalid variable. */
export function getEnv(source: NodeJS.ProcessEnv = process.env): Env {
  if (source === process.env && cached) return cached;
  const result = serverSchema.safeParse({ ...source, APP_URL: publicAddress(source) });
  const lines: string[] = result.success
    ? crossChecks(source, result.data).map((p) => `  - ${p}`)
    : result.error.issues.map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`);
  if (!result.success || lines.length > 0) {
    throw new Error(`Invalid environment variables:\n${lines.join("\n")}`);
  }
  if (source === process.env) cached = result.data;
  return result.data;
}

/** Called once at boot from instrumentation.ts. CI builds set SKIP_ENV_VALIDATION=1. */
export function validateEnvAtBoot(): void {
  if (process.env.SKIP_ENV_VALIDATION === "1") return;
  getEnv();
}
