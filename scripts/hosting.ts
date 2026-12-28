/**
 * Sets up the hosted store (Vercel + Supabase + Brevo) from this computer. Values stay in `.env.hosting` (ignored by Git)
 * and are never printed. See README, Deployment.
 *
 *   npm run hosting -- init            write .env.hosting with new secrets and blanks for the account values
 *   npm run hosting -- check           complete the file and try the database, the picture storage and the email sender
 *   npm run hosting -- setup           create the tables, the picture bucket and, in an empty database, the sample catalog
 *   npm run hosting -- admin <email>   make a registered customer the first administrator
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { getEnv } from "@/lib/env";
import { getDb } from "@/server/db";
import { supabaseHeaders } from "@/server/storage/supabase";
import { hostOf } from "../prisma/guard";
import { completeSettings, newSettings, SETTINGS_FILE } from "./lib/hosting";

type Values = Record<string, string>;
const say = (line: string) => console.log(line);

function readSettings(): Values {
  if (!existsSync(SETTINGS_FILE))
    throw new Error(`There is no ${SETTINGS_FILE} yet. Run: npm run hosting -- init`);
  const before = readFileSync(SETTINGS_FILE, "utf8");
  const { text, values, problems } = completeSettings(before);
  if (problems.length > 0)
    throw new Error(
      `${SETTINGS_FILE} is not ready:\n${problems.map((p) => `  - ${p}`).join("\n")}`,
    );
  if (text !== before) writeFileSync(SETTINGS_FILE, text);
  // The same rules the store applies when it starts on Vercel. Its address is only known there.
  getEnv({
    APP_URL: "https://store.example",
    ...values,
    NODE_ENV: "production",
    VERCEL_ENV: "production",
  } as NodeJS.ProcessEnv);
  return values;
}

/** Runs one of the project's own commands with the hosted settings in place of the local ones. */
function run(values: Values, args: string[]): void {
  const { status } = spawnSync(process.execPath, args, {
    stdio: "inherit",
    env: { ...process.env, ...values },
  });
  if (status !== 0)
    throw new Error("That step failed; the reason is above. It is safe to run again.");
}

const storage = (values: Values, path: string, init: RequestInit = {}) =>
  fetch(`${values.SUPABASE_URL}/storage/v1/${path}`, {
    ...init,
    headers: { ...supabaseHeaders(values.SUPABASE_SERVICE_KEY!), ...init.headers },
    signal: AbortSignal.timeout(20_000),
  });

async function checkDatabase(values: Values): Promise<string> {
  process.env.DATABASE_URL = values.DATABASE_URL;
  const [row] = await getDb().$queryRaw<{ tables: number }[]>`
    SELECT count(*)::int AS tables FROM information_schema.tables WHERE table_schema = 'public'`;
  return row?.tables ? `${row.tables} tables` : "reachable, no tables yet";
}

async function checkStorage(values: Values): Promise<string> {
  const answer = await storage(values, `bucket/${values.SUPABASE_BUCKET}`);
  if (answer.ok) {
    const bucket = (await answer.json()) as { public?: boolean };
    if (!bucket.public) throw new Error("the bucket is private; make it public in Supabase");
    return "public bucket found";
  }
  const text = await answer.text();
  if (/not.?found/i.test(text)) return "key accepted, no bucket yet";
  throw new Error(
    `Supabase answered ${answer.status}; check SUPABASE_URL and SUPABASE_SERVICE_KEY`,
  );
}

async function checkEmail(values: Values): Promise<string> {
  const answer = await fetch("https://api.brevo.com/v3/senders", {
    headers: { "api-key": values.BREVO_API_KEY!, accept: "application/json" },
    signal: AbortSignal.timeout(20_000),
  });
  if (!answer.ok) throw new Error(`Brevo answered ${answer.status}; check BREVO_API_KEY`);
  const { senders = [] } = (await answer.json()) as {
    senders?: { email: string; active: boolean }[];
  };
  const sender = senders.find((s) => s.email.toLowerCase() === values.EMAIL_FROM!.toLowerCase());
  if (!sender?.active) throw new Error("EMAIL_FROM is not a verified sender in Brevo");
  return "sender verified";
}

/** The part of a driver's message that helps. It never holds the password. */
function plainReason(error: Error): string {
  if (/tenant.*not found/i.test(error.message))
    return "Supabase does not know this project; copy DATABASE_URL again, for the region it was created in";
  if (/password authentication failed/i.test(error.message))
    return "wrong database password in DATABASE_URL";
  if (error.message === "fetch failed")
    return "no answer from that address; check it for typing errors";
  return error.message.trim().split("\n").at(-1) ?? "";
}

async function check(values: Values): Promise<void> {
  const parts = [
    ["Database", checkDatabase],
    ["Pictures", checkStorage],
    ["Email", checkEmail],
  ] as const;
  const results = await Promise.allSettled(parts.map(([, test]) => test(values)));
  results.forEach((r, i) => {
    const reason = r.status === "rejected" ? plainReason(r.reason as Error) : "";
    say(`${parts[i]![0]}: ${r.status === "fulfilled" ? `ok, ${r.value}` : `PROBLEM, ${reason}`}`);
  });
  if (results.some((r) => r.status === "rejected"))
    throw new Error("Fix the problems above, then run the check again.");
}

async function setup(values: Values): Promise<void> {
  await check(values);
  say("Creating or updating the tables...");
  run(values, ["node_modules/prisma/build/index.js", "migrate", "deploy"]);
  if ((await checkStorage(values)).includes("no bucket")) {
    const id = values.SUPABASE_BUCKET;
    const made = await storage(values, "bucket", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, name: id, public: true }),
    });
    if (!made.ok) throw new Error(`Supabase could not create the bucket (${made.status})`);
    say("Picture bucket created.");
  }
  if ((await getDb().product.count()) > 0) {
    say("The catalog already has products, so the sample catalog is left out.");
    return;
  }
  say("Loading the sample catalog (a few minutes)...");
  // One long transaction, so it uses the session address and not the per-transaction one.
  run({ ...values, DATABASE_URL: values.DIRECT_URL! }, [
    "--import",
    "tsx",
    "prisma/seed/demo.ts",
    hostOf(values.DIRECT_URL!)!,
  ]);
}

async function main(): Promise<void> {
  const [command, argument] = process.argv.slice(2);
  if (command === "init") {
    // `wx` refuses to replace a file: the pepper in it may already protect real accounts.
    writeFileSync(SETTINGS_FILE, newSettings(), { flag: "wx" });
    say(`${SETTINGS_FILE} written with new secrets. Fill in the five values at the top.`);
  } else if (command === "check") {
    await check(readSettings());
    say(`Everything answers. ${SETTINGS_FILE} is ready to import in Vercel.`);
  } else if (command === "setup") {
    await setup(readSettings());
    say("The hosted database and pictures are ready.");
  } else if (command === "admin" && argument) {
    run(readSettings(), [
      "--import",
      "tsx",
      "scripts/ops.ts",
      "staff",
      "grant",
      argument,
      "admin",
      "--production",
    ]);
  } else throw new Error("Usage: npm run hosting -- init | check | setup | admin <email>");
}

main().then(
  () => process.exit(0),
  (err: unknown) => {
    const exists = (err as NodeJS.ErrnoException).code === "EEXIST";
    console.error(
      exists ? `${SETTINGS_FILE} already exists; it was not changed.` : (err as Error).message,
    );
    process.exit(1);
  },
);
