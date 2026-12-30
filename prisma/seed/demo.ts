import "dotenv/config";
import { SupabaseStorageProvider } from "@/server/storage/supabase";
import { addGiftCards } from "./gift-cards";
import { runSeed } from "./run";

/**
 * Loads the sample catalog into an EMPTY hosted database, for a public demo of the store:
 *
 *   npm run db:seed:demo -- <database host>
 *
 * with DATABASE_URL (the session address, port 5432), SUPABASE_URL, SUPABASE_SERVICE_KEY and STORAGE_PUBLIC_BASE_URL set for that
 * project. It refuses a host other than the one typed, and any database that already has users, products or orders.
 */
async function main(): Promise<void> {
  const host = process.argv[2];
  const {
    SUPABASE_URL: url,
    SUPABASE_SERVICE_KEY: serviceKey,
    SUPABASE_BUCKET: bucket = "images",
    STORAGE_PUBLIC_BASE_URL: publicBaseUrl,
  } = process.env;
  if (!host || !url || !serviceKey || !publicBaseUrl)
    throw new Error(
      "Usage: npm run db:seed:demo -- <database host>, with DATABASE_URL, SUPABASE_URL, SUPABASE_SERVICE_KEY and STORAGE_PUBLIC_BASE_URL set.",
    );
  const storage = new SupabaseStorageProvider({ url, serviceKey, bucket, publicBaseUrl }, fetch, {
    allowSvg: true,
  });
  const report = await runSeed({ storage, emptyRemoteHost: host });
  await addGiftCards({ storage });
  const created = Object.values(report.entities).reduce((n, c) => n + c.created, 0);
  console.log(`demo catalog loaded: ${created} rows, ${report.assetsWritten} images`);
}

main().then(
  () => process.exit(0),
  (err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  },
);
