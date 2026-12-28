// @vitest-environment node
import { parse } from "dotenv";
import { describe, expect, it } from "vitest";
import { getEnv } from "@/lib/env";
import { completeSettings, newSettings } from "./lib/hosting";

const host = "aws-0-eu-central-1.pooler.supabase.com";
const filled = (extra: Record<string, string> = {}) => {
  const answers: Record<string, string> = {
    DATABASE_URL: `postgresql://postgres.abc:secret@${host}:6543/postgres`,
    SUPABASE_URL: "https://abc.supabase.co/",
    SUPABASE_SERVICE_KEY: "sb_secret_0123456789abcdef",
    BREVO_API_KEY: "xkeysib-0123456789",
    EMAIL_FROM: "shop@example.com",
    ...extra,
  };
  return Object.entries(answers).reduce(
    (text, [name, value]) => text.replace(`\n${name}=\n`, () => `\n${name}=${value}\n`),
    newSettings(),
  );
};

describe("hosting settings", () => {
  it("starts with different secrets every time and nothing from an account", () => {
    const [a, b] = [parse(newSettings()), parse(newSettings())];
    const secrets = [a, b].flatMap((v) => [v.AUTH_SECRET, v.PASSWORD_PEPPER, v.CRON_SECRET]);
    expect(new Set(secrets).size).toBe(6);
    for (const s of secrets) expect(s).toMatch(/^[0-9a-f]{64}$/);
    expect(completeSettings(newSettings()).problems).toHaveLength(5);
  });

  it("works out the rest, and the store accepts the result", () => {
    const { text, values, problems } = completeSettings(filled());
    expect(problems).toEqual([]);
    expect(values).toMatchObject({
      DATABASE_URL: `postgresql://postgres.abc:secret@${host}:6543/postgres?pgbouncer=true`,
      DIRECT_URL: `postgresql://postgres.abc:secret@${host}:5432/postgres`,
      STORAGE_PUBLIC_BASE_URL: "https://abc.supabase.co/storage/v1/object/public/images",
    });
    expect(completeSettings(text).text).toBe(text);
    const onVercel = {
      ...values,
      NODE_ENV: "production",
      VERCEL_ENV: "production",
      VERCEL_PROJECT_PRODUCTION_URL: "store.vercel.app",
    } as unknown as NodeJS.ProcessEnv;
    expect(getEnv(onVercel).APP_URL).toBe("https://store.vercel.app");
  });

  it.each([
    [
      "DATABASE_URL",
      `postgresql://postgres.abc:[YOUR-PASSWORD]@${host}:6543/postgres`,
      /square brackets/,
    ],
    ["DATABASE_URL", `postgresql://postgres.abc:[secret]@${host}:6543/postgres`, /square brackets/],
    ["DATABASE_URL", `postgresql://postgres.abc:a/b#c@${host}:6543/postgres`, /letters and digits/],
    ["DATABASE_URL", `jdbc:postgresql://${host}:6543/postgres?user=u&password=x`, /postgresql:/],
    ["DATABASE_URL", "postgresql://postgres:x@db.abc.supabase.co:5432/postgres", /direct address/],
    ["DATABASE_URL", "postgresql://postgres:x@localhost:5432/store", /not a Supabase pooler/],
    ["DATABASE_URL", `postgresql://postgres.abc@${host}:6543/postgres`, /no password/],
    ["SUPABASE_URL", "abc.supabase.co", /https:/],
    ["SUPABASE_SERVICE_KEY", "sb_publishable_0123456789", /publishable/],
  ])("explains a wrong %s (%s) without repeating it", (name, value, message) => {
    const { problems } = completeSettings(filled({ [name]: value }));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(message);
    expect(problems[0]).not.toContain(value);
  });
});
