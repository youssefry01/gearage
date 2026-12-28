import { SUPABASE_ROOT_CA } from "./supabase-ca";

/** Address options about encryption. For Supabase they are decided here, so a pasted address cannot weaken them. */
const TLS_OPTIONS = [
  "ssl",
  "sslmode",
  "sslaccept",
  "sslcert",
  "sslkey",
  "sslrootcert",
  "sslnegotiation",
  "uselibpqcompat",
];

function supabaseUrl(address: string): URL | null {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return null;
  }
  if (!/(^|\.)supabase\.(co|com)$/i.test(url.hostname)) return null;
  for (const name of TLS_OPTIONS) url.searchParams.delete(name);
  return url;
}

export type PoolAddress = {
  connectionString: string;
  ssl?: { ca: string; rejectUnauthorized: true };
};

/**
 * How the app reaches its database. A Supabase address is always encrypted and its certificate checked, whatever the
 * address says: without this the driver would send customer data unencrypted, or refuse Supabase's certificate.
 * Any other address is used as it is.
 */
export function poolAddress(address: string): PoolAddress {
  const url = supabaseUrl(address);
  if (!url) return { connectionString: address };
  return {
    connectionString: url.toString(),
    ssl: { ca: SUPABASE_ROOT_CA, rejectUnauthorized: true },
  };
}

/** The same rule for the Prisma command line, which has its own option names and reads the certificate from a file. */
export function migrationAddress(address: string, caFile: string): string {
  const url = supabaseUrl(address);
  if (!url) return address;
  url.searchParams.delete("pgbouncer");
  url.searchParams.set("sslmode", "require");
  url.searchParams.set("sslaccept", "strict");
  url.searchParams.set("sslcert", caFile);
  // The default of 5 seconds is short for a first encrypted connection from a home network.
  if (!url.searchParams.has("connect_timeout")) url.searchParams.set("connect_timeout", "30");
  return url.toString();
}
