import { randomBytes } from "node:crypto";
import { parse } from "dotenv";

/** The settings file for the hosted store. Not `.env.production`: Next.js would load that into every local build. */
export const SETTINGS_FILE = ".env.hosting";
export const BUCKET = "images";

const secret = () => randomBytes(32).toString("hex");

/** A new settings file: fresh secrets are filled in, everything that comes from an account is left blank. */
export function newSettings(): string {
  return `# Settings of the hosted store. SECRET: never commit, send or paste this file anywhere except Vercel.
# Keep a copy in a password manager. Losing PASSWORD_PEPPER makes every customer's password stop working.

# ---- Fill in these five ----
# Supabase: Connect > Transaction pooler (port 6543). Replace [YOUR-PASSWORD] with the database password.
DATABASE_URL=
# Supabase: https://<project>.supabase.co
SUPABASE_URL=
# Supabase: Settings > API Keys > Secret keys (starts with sb_secret_)
SUPABASE_SERVICE_KEY=
# Brevo: SMTP & API > API Keys
BREVO_API_KEY=
# The sender address verified in Brevo
EMAIL_FROM=

# ---- Filled in for you ----
DIRECT_URL=
STORAGE_PUBLIC_BASE_URL=
STORAGE_PROVIDER=supabase
SUPABASE_BUCKET=${BUCKET}
EMAIL_PROVIDER=brevo
CATALOG_DEMO_NOTICE=true
AUTH_SECRET=${secret()}
PASSWORD_PEPPER=${secret()}
CRON_SECRET=${secret()}${giftCodeKey()}`;
}

/** Stores that were set up before gift cards existed get their key the next time the file is read. */
const giftCodeKey = () => `
# Encrypts gift card codes. Losing it loses every code: keep it in the password manager too.
GIFT_CODE_KEY=${secret()}
`;

/** Card payments are optional. Added to an existing file on request; the values already in it stay as they are. */
export const CARD_SETTINGS = `
# ---- Card payments (Paymob, test mode: no real money) ----
# Paymob dashboard, switched to Test: Settings > API Keys, and Settings > Payment Integrations for the last one
PAYMENT_PROVIDER=paymob
PAYMOB_SECRET_KEY=
PAYMOB_PUBLIC_KEY=
PAYMOB_HMAC_SECRET=
PAYMOB_INTEGRATION_ID=
`;

const setLine = (text: string, name: string, value: string): string =>
  text.replace(new RegExp(`^${name}=.*$`, "m"), () => `${name}=${value}`);

/** Works out what follows from the values given, and says in plain words what is still missing or wrong. */
export function completeSettings(text: string): {
  text: string;
  values: Record<string, string>;
  problems: string[];
} {
  const problems: string[] = [];
  const given = parse(text);
  let out = given.GIFT_CODE_KEY ? text : `${text.trimEnd()}\n${giftCodeKey()}`;
  for (const name of [
    "DATABASE_URL",
    "SUPABASE_URL",
    "SUPABASE_SERVICE_KEY",
    "BREVO_API_KEY",
    "EMAIL_FROM",
  ])
    if (!given[name]) problems.push(`${name} is empty`);

  if (given.DATABASE_URL) {
    // The dashboard shows [YOUR-PASSWORD] or similar; people also type the password between the brackets.
    if (/:\[[^\]]*\]@/.test(given.DATABASE_URL))
      problems.push(
        "DATABASE_URL still has square brackets: replace them and the text inside with the database password",
      );
    else {
      const pooled = pooledAddress(given.DATABASE_URL);
      if ("problem" in pooled) problems.push(pooled.problem);
      else {
        out = setLine(out, "DATABASE_URL", pooled.app);
        out = setLine(out, "DIRECT_URL", pooled.migrations);
      }
    }
  }
  if (given.SUPABASE_URL) {
    const origin = URL.canParse(given.SUPABASE_URL) ? new URL(given.SUPABASE_URL) : null;
    if (origin?.protocol !== "https:")
      problems.push("SUPABASE_URL must look like https://<project>.supabase.co");
    else {
      out = setLine(out, "SUPABASE_URL", origin.origin);
      out = setLine(
        out,
        "STORAGE_PUBLIC_BASE_URL",
        `${origin.origin}/storage/v1/object/public/${given.SUPABASE_BUCKET || BUCKET}`,
      );
    }
  }
  if (given.PAYMENT_PROVIDER === "paymob") {
    for (const name of [
      "PAYMOB_SECRET_KEY",
      "PAYMOB_PUBLIC_KEY",
      "PAYMOB_HMAC_SECRET",
      "PAYMOB_INTEGRATION_ID",
    ])
      if (!given[name]) problems.push(`${name} is empty`);
    if (given.PAYMOB_SECRET_KEY && !/_?sk_/i.test(given.PAYMOB_SECRET_KEY))
      problems.push("PAYMOB_SECRET_KEY is not the secret key (it contains sk_)");
    if (given.PAYMOB_PUBLIC_KEY && !/_?pk_/i.test(given.PAYMOB_PUBLIC_KEY))
      problems.push("PAYMOB_PUBLIC_KEY is not the public key (it contains pk_)");
    if (given.PAYMOB_INTEGRATION_ID && !/^\d+$/.test(given.PAYMOB_INTEGRATION_ID))
      problems.push("PAYMOB_INTEGRATION_ID is a number, from Payment Integrations");
  }
  if (given.SUPABASE_SERVICE_KEY?.startsWith("sb_publishable_"))
    problems.push(
      "SUPABASE_SERVICE_KEY is the publishable key: use the secret one (sb_secret_...)",
    );
  return { text: out, values: parse(out), problems };
}

function pooledAddress(address: string): { app: string; migrations: string } | { problem: string } {
  // The dashboard offers several formats of the same address.
  if (/^(jdbc:|psql\b)/i.test(address))
    return {
      problem:
        "DATABASE_URL is in another program's format: in Connect, choose the URI type (it starts with postgresql://)",
    };
  if (!URL.canParse(address))
    return {
      problem:
        "DATABASE_URL cannot be read. A password with symbols such as @ / # breaks it: use one with letters and digits only",
    };
  const url = new URL(address);
  if (/^db\..+\.supabase\.co$/i.test(url.hostname))
    return {
      problem:
        "DATABASE_URL is the direct address, which Vercel cannot reach on the free plan: copy the Transaction pooler one",
    };
  if (!/\.pooler\.supabase\.com$/i.test(url.hostname))
    return { problem: "DATABASE_URL is not a Supabase pooler address (...pooler.supabase.com)" };
  if (!url.password) return { problem: "DATABASE_URL has no password in it" };
  url.search = "";
  url.port = "5432";
  const migrations = url.toString();
  url.port = "6543";
  url.searchParams.set("pgbouncer", "true");
  return { app: url.toString(), migrations };
}
