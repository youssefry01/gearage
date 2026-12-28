import { resolve } from "node:path";
import { LocalStorageProvider } from "./local";
import { SupabaseStorageProvider } from "./supabase";
import { getEnv } from "@/lib/env";
import { StorageError, type StorageProvider } from "./types";

export * from "./types";
export { imageKey, MAX_IMAGE_BYTES, sniffImageType, validateImage } from "./images";

export type StorageConfig = {
  provider: string;
  localDir?: string;
  publicBaseUrl?: string;
  supabase?: { url: string; serviceKey: string; bucket: string };
};

/** Builds the configured provider: `local` for development, `supabase` for production (ADR 0048). */
export function createStorage(config: StorageConfig): StorageProvider {
  switch (config.provider) {
    case "local":
      return new LocalStorageProvider(
        resolve(config.localDir ?? "public/uploads"),
        config.publicBaseUrl ?? "/uploads",
      );
    case "supabase":
      if (!config.supabase)
        throw new StorageError("NOT_IMPLEMENTED", "Supabase storage is not configured");
      return new SupabaseStorageProvider({
        ...config.supabase,
        publicBaseUrl:
          config.publicBaseUrl ??
          `${config.supabase.url.replace(/\/+$/, "")}/storage/v1/object/public/${config.supabase.bucket}`,
      });
    default:
      throw new StorageError(
        "NOT_IMPLEMENTED",
        `Unknown STORAGE_PROVIDER "${config.provider}". Expected local or supabase.`,
      );
  }
}

let current: StorageProvider | undefined;
/** The provider named in the environment. */
export function getStorage(): StorageProvider {
  if (current) return current;
  const env = getEnv();
  current = createStorage({
    provider: env.STORAGE_PROVIDER,
    localDir: env.STORAGE_LOCAL_DIR,
    publicBaseUrl: env.STORAGE_PUBLIC_BASE_URL,
    supabase:
      env.SUPABASE_URL && env.SUPABASE_SERVICE_KEY
        ? {
            url: env.SUPABASE_URL,
            serviceKey: env.SUPABASE_SERVICE_KEY,
            bucket: env.SUPABASE_BUCKET,
          }
        : undefined,
  });
  return current;
}
