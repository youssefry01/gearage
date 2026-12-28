// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { supabaseHeaders, SupabaseStorageProvider } from "./supabase";

const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const make = (status: number, body = "") => {
  const http = vi.fn(async () => new Response(status === 204 ? null : body, { status }));
  return {
    http,
    s: new SupabaseStorageProvider(
      {
        url: "https://x.supabase.co/",
        serviceKey: "service",
        bucket: "images",
        publicBaseUrl: "https://x.supabase.co/storage/v1/object/public/images",
      },
      http as unknown as typeof fetch,
    ),
  };
};

describe("Supabase storage", () => {
  it("sends a new secret key only where Supabase expects it", () => {
    expect(supabaseHeaders("sb_secret_x")).toEqual({ apikey: "sb_secret_x" });
    expect(supabaseHeaders("eyJ.x.y")).toEqual({
      apikey: "eyJ.x.y",
      Authorization: "Bearer eyJ.x.y",
    });
  });
  it("uploads with the server's key and returns the public address", async () => {
    const { http, s } = make(200, "{}");
    const done = await s.put({ key: "products/ab12.png", body: png, contentType: "image/png" });
    expect(done.url).toBe(
      "https://x.supabase.co/storage/v1/object/public/images/products/ab12.png",
    );
    const [url, init] = http.mock.calls[0] as unknown as [
      string,
      RequestInit & { headers: Record<string, string> },
    ];
    expect(url).toBe("https://x.supabase.co/storage/v1/object/images/products/ab12.png");
    expect(init).toMatchObject({
      method: "POST",
      headers: {
        Authorization: "Bearer service",
        "x-upsert": "false",
        "content-type": "image/png",
      },
    });
  });
  it("refuses a fake image and an unsafe key before any request", async () => {
    const { http, s } = make(200);
    await expect(
      s.put({ key: "a/b.png", body: new Uint8Array([1, 2, 3]), contentType: "image/png" }),
    ).rejects.toMatchObject({ code: "INVALID_IMAGE" });
    await expect(s.delete("../x.png")).rejects.toMatchObject({ code: "INVALID_KEY" });
    expect(http).not.toHaveBeenCalled();
  });
  it("tells a duplicate from a failure, and deleting a missing file is fine", async () => {
    await expect(
      make(400, '{"error":"Duplicate"}').s.put({
        key: "a/b.png",
        body: png,
        contentType: "image/png",
      }),
    ).rejects.toMatchObject({ code: "EXISTS" });
    await expect(
      make(500).s.put({ key: "a/b.png", body: png, contentType: "image/png" }),
    ).rejects.toMatchObject({ code: "IO" });
    await expect(make(404).s.delete("a/b.png")).resolves.toBeUndefined();
  });
});
