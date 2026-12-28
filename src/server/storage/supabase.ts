import { assertSafeKey, validateImage } from "./images";
import { publicImageUrl } from "./public-url";
import { StorageError, type StorageProvider, type StoredObject } from "./types";

/** New secret keys (sb_secret_...) go in `apikey` only; the older service_role key is a token and also needs Bearer. */
export const supabaseHeaders = (key: string): Record<string, string> =>
  key.startsWith("sb_") ? { apikey: key } : { apikey: key, Authorization: `Bearer ${key}` };

/**
 * Supabase Storage over its REST API (no SDK). The bucket is public to READ; only the server holds the service key that
 * writes. Keys are content hashes, so an object never changes and can be cached for a year.
 */
export class SupabaseStorageProvider implements StorageProvider {
  readonly name = "supabase";
  constructor(
    private readonly config: {
      url: string;
      serviceKey: string;
      bucket: string;
      publicBaseUrl: string;
    },
    private readonly http: typeof fetch = fetch,
    /** Only for our own generated placeholders (the demo seed); uploads refuse SVG. */
    private readonly options: { allowSvg?: boolean } = {},
  ) {}

  private call(method: string, key: string, init: RequestInit = {}) {
    const path = assertSafeKey(key).split("/").map(encodeURIComponent).join("/");
    return this.http(
      `${this.config.url.replace(/\/+$/, "")}/storage/v1/object/${this.config.bucket}/${path}`,
      {
        ...init,
        method,
        signal: AbortSignal.timeout(20_000),
        headers: {
          ...supabaseHeaders(this.config.serviceKey),
          ...init.headers,
        },
      },
    );
  }

  async put({
    key,
    body,
    contentType,
    overwrite = false,
  }: Parameters<StorageProvider["put"]>[0]): Promise<StoredObject> {
    const image = validateImage(body, contentType, this.options);
    const res = await this.call("POST", key, {
      body: new Blob([new Uint8Array(body)], { type: image.contentType }),
      headers: {
        "content-type": image.contentType,
        "cache-control": "31536000",
        "x-upsert": String(overwrite),
      },
    }).catch((cause: unknown) => {
      throw new StorageError("IO", "Image storage did not answer", { cause });
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      if (res.status === 409 || /Duplicate|already exists/i.test(text))
        throw new StorageError("EXISTS", `"${key}" already exists`);
      throw new StorageError("IO", `Image storage answered ${res.status}`);
    }
    return { key, url: this.urlFor(key), contentType: image.contentType, bytes: body.byteLength };
  }

  async delete(key: string): Promise<void> {
    const res = await this.call("DELETE", key);
    if (!res.ok && res.status !== 404 && res.status !== 400)
      throw new StorageError("IO", `Image storage answered ${res.status}`);
  }

  async exists(key: string): Promise<boolean> {
    return (await this.call("HEAD", key)).ok;
  }

  urlFor(key: string): string {
    return publicImageUrl(key, this.config.publicBaseUrl);
  }
}
