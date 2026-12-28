// @vitest-environment node
import { X509Certificate } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { migrationAddress, poolAddress } from "./connection";
import { SUPABASE_ROOT_CA } from "./supabase-ca";

const pooler = "postgresql://postgres.abc:p%40ss@aws-0-eu-central-1.pooler.supabase.com";
const local = "postgresql://postgres:postgres@localhost:5432/store?sslmode=disable";

describe("database address", () => {
  it("always encrypts and checks the certificate for Supabase, whatever the address says", () => {
    for (const query of ["", "&sslmode=disable", "&sslmode=no-verify", "&ssl=0"]) {
      const { connectionString, ssl } = poolAddress(
        `${pooler}:6543/postgres?pgbouncer=true${query}`,
      );
      expect(connectionString).toBe(`${pooler}:6543/postgres?pgbouncer=true`);
      expect(ssl).toEqual({ ca: SUPABASE_ROOT_CA, rejectUnauthorized: true });
    }
    expect(poolAddress("postgresql://u:p@db.abc.supabase.co:5432/postgres").ssl).toBeDefined();
  });
  it("leaves every other address alone", () => {
    for (const other of [local, "postgresql://u:p@notsupabase.co/x", "not an address"])
      expect(poolAddress(other)).toEqual({ connectionString: other });
    expect(migrationAddress(local, "ca.crt")).toBe(local);
  });
  it("gives the Prisma command line the same rule", () => {
    const url = new URL(
      migrationAddress(
        `${pooler}:5432/postgres?pgbouncer=true&sslaccept=accept_invalid_certs`,
        "ca.crt",
      ),
    );
    expect(Object.fromEntries(url.searchParams)).toEqual({
      sslmode: "require",
      sslaccept: "strict",
      sslcert: "ca.crt",
      connect_timeout: "30",
    });
    expect(url.password).toBe("p%40ss");
  });
  it("trusts the authority Supabase publishes, in both copies", () => {
    const file = readFileSync("prisma/certs/supabase-root-2021.crt", "utf8");
    expect(file.trim().replaceAll("\r", "")).toBe(SUPABASE_ROOT_CA.trim());
    const ca = new X509Certificate(SUPABASE_ROOT_CA);
    expect(ca.fingerprint256).toBe(
      "80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA",
    );
    expect(ca.ca).toBe(true);
  });
});
