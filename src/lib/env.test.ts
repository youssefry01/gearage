import { describe, expect, it } from "vitest";
import {
  getEnv,
  isTestMode,
  loadPeppers,
  resolveEmailProvider,
  resolvePaymentProvider,
  upstashConfig,
} from "@/lib/env";

const valid = {
  NODE_ENV: "development",
  DATABASE_URL: "postgresql://u:p@localhost:5432/db",
  CRON_SECRET: "x".repeat(32),
  AUTH_SECRET: "a".repeat(32),
  PASSWORD_PEPPER: "p".repeat(32),
} as unknown as NodeJS.ProcessEnv;
const withEnv = (extra: Record<string, string>) => ({ ...valid, ...extra }) as NodeJS.ProcessEnv;

describe("hosting checks", () => {
  const live = {
    VERCEL_ENV: "production",
    DATABASE_URL: "postgresql://u:p@db.example:6543/postgres",
    APP_URL: "https://store.example",
    BREVO_API_KEY: "k".repeat(20),
    EMAIL_FROM: "shop@store.example",
    STORAGE_PROVIDER: "supabase",
    SUPABASE_URL: "https://x.supabase.co",
    SUPABASE_SERVICE_KEY: "s".repeat(30),
    STORAGE_PUBLIC_BASE_URL: "https://x.supabase.co/storage/v1/object/public/images",
  };
  it("accepts a complete production setup", () => {
    expect(getEnv(withEnv(live)).STORAGE_PROVIDER).toBe("supabase");
  });
  it("refuses a read-only disk, plain http and half a storage setup", () => {
    expect(() => getEnv(withEnv({ ...live, STORAGE_PROVIDER: "local" }))).toThrow(/read-only/);
    expect(() => getEnv(withEnv({ ...live, APP_URL: "http://store.example" }))).toThrow(/APP_URL/);
    expect(() => getEnv(withEnv({ ...live, APP_URL: "" }))).toThrow(/APP_URL/);
    const own = { ...live, APP_URL: "", VERCEL_PROJECT_PRODUCTION_URL: "shop.vercel.app" };
    expect(getEnv(withEnv(own)).APP_URL).toBe("https://shop.vercel.app");
    expect(getEnv(withEnv({ ...own, APP_URL: live.APP_URL })).APP_URL).toBe(live.APP_URL);
    expect(() => getEnv(withEnv({ STORAGE_PROVIDER: "supabase" }))).toThrow(
      /SUPABASE_URL[\s\S]*SUPABASE_SERVICE_KEY[\s\S]*STORAGE_PUBLIC_BASE_URL/,
    );
  });
});

describe("getEnv", () => {
  it("accepts a valid environment and applies defaults", () => {
    const env = getEnv(valid);
    expect(env.APP_URL).toBe("http://localhost:3000");
    expect(env.LOG_LEVEL).toBe("info");
    expect(env.PASSWORD_PEPPER_CURRENT_VERSION).toBe(1);
    expect(env.TRUST_PROXY_HEADERS).toBe("0");
    expect(env.EMAIL_LOG_DIR).toBe(".emails");
    expect(env.RATE_LIMIT_SCALE).toBe(1);
  });
  it("lists every invalid variable in one error", () => {
    const bad = { NODE_ENV: "test", CRON_SECRET: "short" } as unknown as NodeJS.ProcessEnv;
    expect(() => getEnv(bad)).toThrowError(
      /DATABASE_URL[\s\S]*CRON_SECRET[\s\S]*AUTH_SECRET[\s\S]*PASSWORD_PEPPER/,
    );
  });
  it("rejects a CRON_SECRET, AUTH_SECRET or PASSWORD_PEPPER shorter than 32 chars", () => {
    expect(() => getEnv(withEnv({ CRON_SECRET: "a".repeat(31) }))).toThrowError(/CRON_SECRET/);
    expect(() => getEnv(withEnv({ AUTH_SECRET: "a".repeat(31) }))).toThrowError(/AUTH_SECRET/);
    expect(() => getEnv(withEnv({ PASSWORD_PEPPER: "a".repeat(31) }))).toThrowError(
      /PASSWORD_PEPPER/,
    );
  });
  it("treats blank values as unset (a bare `EMAIL_REPLY_TO=` in .env is fine)", () => {
    const env = getEnv(
      withEnv({
        EMAIL_PROVIDER: "",
        BREVO_API_KEY: "",
        EMAIL_FROM: "",
        EMAIL_REPLY_TO: "",
        UPSTASH_REDIS_REST_URL: "",
        UPSTASH_REDIS_REST_TOKEN: "",
        TRUST_PROXY_HEADERS: "",
      }),
    );
    expect(env.EMAIL_PROVIDER).toBeUndefined();
    expect(env.EMAIL_REPLY_TO).toBeUndefined();
    expect(env.TRUST_PROXY_HEADERS).toBe("0");
  });
});

describe("email provider", () => {
  it("defaults to log without a key and to brevo with one", () => {
    expect(resolveEmailProvider(getEnv(valid))).toBe("log");
    expect(
      resolveEmailProvider(
        getEnv(withEnv({ BREVO_API_KEY: "k".repeat(20), EMAIL_FROM: "me@example.com" })),
      ),
    ).toBe("brevo");
  });
  it("brevo needs the key and the sender address", () => {
    expect(() =>
      getEnv(withEnv({ EMAIL_PROVIDER: "brevo", EMAIL_FROM: "me@example.com" })),
    ).toThrowError(/BREVO_API_KEY/);
    expect(() =>
      getEnv(withEnv({ EMAIL_PROVIDER: "brevo", BREVO_API_KEY: "k".repeat(20) })),
    ).toThrowError(/EMAIL_FROM/);
  });
  it("EMAIL_FROM and EMAIL_REPLY_TO must be email addresses", () => {
    expect(() => getEnv(withEnv({ EMAIL_FROM: "not an address" }))).toThrowError(/EMAIL_FROM/);
    expect(() => getEnv(withEnv({ EMAIL_REPLY_TO: "nope" }))).toThrowError(/EMAIL_REPLY_TO/);
  });
  it("test mode forces log whatever else is set", () => {
    for (const extra of [{ NODE_ENV: "test" }, { TEST_MODE: "1" }] as Record<string, string>[]) {
      const env = getEnv(
        withEnv({
          ...extra,
          EMAIL_PROVIDER: "brevo",
          BREVO_API_KEY: "k".repeat(20),
          EMAIL_FROM: "me@example.com",
        }),
      );
      expect(isTestMode(env)).toBe(true);
      expect(resolveEmailProvider(env)).toBe("log");
    }
  });
  it("log is refused in production, and test-only switches are refused too", () => {
    expect(() => getEnv(withEnv({ VERCEL_ENV: "production" }))).toThrowError(
      /not allowed in production/,
    );
    const live = {
      VERCEL_ENV: "production",
      DATABASE_URL: "postgresql://u:p@db.example:6543/postgres",
      BREVO_API_KEY: "k".repeat(20),
      EMAIL_FROM: "me@example.com",
      APP_URL: "https://store.example",
      STORAGE_PROVIDER: "supabase",
      SUPABASE_URL: "https://x.supabase.co",
      SUPABASE_SERVICE_KEY: "s".repeat(30),
      STORAGE_PUBLIC_BASE_URL: "https://x.supabase.co/storage/v1/object/public/images",
    };
    expect(() => getEnv(withEnv(live))).not.toThrow();
    expect(() => getEnv(withEnv({ ...live, TEST_MODE: "1" }))).toThrowError(/TEST_MODE/);
    expect(() => getEnv(withEnv({ ...live, RATE_LIMIT_SCALE: "10" }))).toThrowError(
      /RATE_LIMIT_SCALE/,
    );
  });
});

it("treats every optional value left blank as not set", () => {
  const names = ["APP_URL", "DIRECT_URL", "LOG_LEVEL", "STORAGE_PROVIDER", "STORAGE_LOCAL_DIR"];
  const more = ["STORAGE_PUBLIC_BASE_URL", "ENABLE_STYLEGUIDE", "PAYMENT_PROVIDER", "SENTRY_DSN"];
  const blank = Object.fromEntries([...names, ...more].map((name) => [name, ""]));
  expect(getEnv(withEnv(blank))).toMatchObject({
    APP_URL: "http://localhost:3000",
    DIRECT_URL: undefined,
    LOG_LEVEL: "info",
    STORAGE_PROVIDER: "local",
    STORAGE_PUBLIC_BASE_URL: "/uploads",
  });
});

it.each([
  ["jdbc:postgresql://db.example:6543/postgres?user=u&password=hidden", /must start with/],
  ["db.example:6543/postgres", /must start with/],
  ["DATABASE_URL=postgresql://u:hidden@db.example/postgres", /must start with/],
  ["postgresql://u:hidden@localhost:5432/store", /this machine/],
  ["postgresql://u:hidden@127.0.0.1:5432/store", /this machine/],
  ["postgresql://u:hidden@[::1]:5432/store", /this machine/],
])("refuses %s as the hosted database, without repeating it", (address, message) => {
  const hosted = () => getEnv(withEnv({ VERCEL_ENV: "production", DATABASE_URL: address }));
  expect(hosted).toThrow(message);
  expect(hosted).not.toThrow(/hidden/);
  expect(() => getEnv(withEnv({ DATABASE_URL: address }))).not.toThrow();
});

it("refuses a Supabase address that browsers cannot read pictures from", () => {
  const hosted = (address: string) => () =>
    getEnv(
      withEnv({
        STORAGE_PROVIDER: "supabase",
        SUPABASE_URL: "https://x.supabase.co",
        SUPABASE_SERVICE_KEY: "s".repeat(30),
        STORAGE_PUBLIC_BASE_URL: address,
      }),
    );
  const right = "https://x.supabase.co/storage/v1/object/public/images";
  for (const wrong of [
    "https://x.storage.supabase.co/storage/v1/s3",
    "https://x.supabase.co",
    "https://y.supabase.co/storage/v1/object/public/images",
  ])
    expect(hosted(wrong)).toThrow(`must be ${right}`);
  for (const fine of [right, `${right}/`, "https://pictures.example/images"])
    expect(hosted(fine)).not.toThrow();
});

describe("upstash", () => {
  const url = "https://eu1-example-12345.upstash.io";
  it("needs both values or neither", () => {
    expect(() => getEnv(withEnv({ UPSTASH_REDIS_REST_URL: url }))).toThrowError(/set together/);
    expect(() => getEnv(withEnv({ UPSTASH_REDIS_REST_TOKEN: "t".repeat(20) }))).toThrowError(
      /set together/,
    );
  });
  it("is configured with both, and never in test mode", () => {
    const both = { UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: "t".repeat(20) };
    expect(upstashConfig(getEnv(withEnv(both)))).toEqual({ url, token: "t".repeat(20) });
    expect(upstashConfig(getEnv(withEnv({ ...both, TEST_MODE: "1" })))).toBeNull();
    expect(upstashConfig(getEnv(valid))).toBeNull();
  });
});

describe("pepper versions", () => {
  it("version 1 is PASSWORD_PEPPER; V2, V3... come from PASSWORD_PEPPER_V<n>", () => {
    const peppers = loadPeppers(
      withEnv({
        PASSWORD_PEPPER_V2: "q".repeat(32),
        PASSWORD_PEPPER_V10: "r".repeat(32),
        PASSWORD_PEPPERX: "no",
      }),
    );
    expect([...peppers.keys()].sort((a, b) => a - b)).toEqual([1, 2, 10]);
  });
  it("the current version must have a pepper, and every pepper must be 32+ chars", () => {
    expect(() => getEnv(withEnv({ PASSWORD_PEPPER_CURRENT_VERSION: "2" }))).toThrowError(
      /no matching pepper/,
    );
    expect(
      getEnv(withEnv({ PASSWORD_PEPPER_V2: "q".repeat(32), PASSWORD_PEPPER_CURRENT_VERSION: "2" }))
        .PASSWORD_PEPPER_CURRENT_VERSION,
    ).toBe(2);
    expect(() => getEnv(withEnv({ PASSWORD_PEPPER_V2: "short" }))).toThrowError(
      /PASSWORD_PEPPER_V2/,
    );
  });
});

describe("card payment environment", () => {
  const base = {
    NODE_ENV: "development",
    DATABASE_URL: "postgresql://x",
    CRON_SECRET: "c".repeat(32),
    AUTH_SECRET: "a".repeat(32),
    PASSWORD_PEPPER: "p".repeat(32),
  } as NodeJS.ProcessEnv;
  it("turns card payment off by default", () => {
    expect(
      resolvePaymentProvider({
        NODE_ENV: "development",
        TEST_MODE: "0",
        PAYMENT_PROVIDER: undefined,
      }),
    ).toBe("none");
  });
  it("always selects the mock in test mode, whatever .env says", () => {
    expect(
      resolvePaymentProvider({
        NODE_ENV: "development",
        TEST_MODE: "1",
        PAYMENT_PROVIDER: "paymob",
      }),
    ).toBe("mock");
    expect(
      resolvePaymentProvider({ NODE_ENV: "test", TEST_MODE: "0", PAYMENT_PROVIDER: "paymob" }),
    ).toBe("mock");
  });
  it("never mixes Paymob modes, and takes no real money for a sample catalog", () => {
    const keys = (secret: string, open: string) => ({
      ...base,
      PAYMENT_PROVIDER: "paymob",
      PAYMOB_SECRET_KEY: `egy_sk_${secret}_0123456789`,
      PAYMOB_PUBLIC_KEY: `egy_pk_${open}_0123456789`,
      PAYMOB_HMAC_SECRET: "h".repeat(12),
      PAYMOB_INTEGRATION_ID: "4097558",
    });
    expect(() => getEnv(keys("test", "test"))).not.toThrow();
    expect(() => getEnv(keys("test", "live"))).toThrow(/both be test keys/);
    expect(() => getEnv(keys("live", "live"))).toThrow(/real catalog/);
    expect(() => getEnv({ ...keys("live", "live"), CATALOG_DEMO_NOTICE: "false" })).not.toThrow();
  });
  it("requires every Paymob key when Paymob is selected", () => {
    expect(() => getEnv({ ...base, PAYMENT_PROVIDER: "paymob" })).toThrow(
      /PAYMOB_SECRET_KEY.*required when PAYMENT_PROVIDER=paymob/s,
    );
    expect(() =>
      getEnv({
        ...base,
        PAYMENT_PROVIDER: "paymob",
        PAYMOB_SECRET_KEY: "s".repeat(12),
        PAYMOB_PUBLIC_KEY: "p".repeat(12),
        PAYMOB_HMAC_SECRET: "h".repeat(12),
        PAYMOB_INTEGRATION_ID: "4097558",
      }),
    ).not.toThrow();
  });
  it("refuses the mock gateway in a production run that is not a test run", () => {
    expect(() => getEnv({ ...base, NODE_ENV: "production", PAYMENT_PROVIDER: "mock" })).toThrow(
      /mock is not allowed in production/,
    );
    expect(() =>
      getEnv({ ...base, NODE_ENV: "production", TEST_MODE: "1", PAYMENT_PROVIDER: "mock" }),
    ).not.toThrow();
  });
});
