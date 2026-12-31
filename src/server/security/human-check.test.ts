// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const env: { TURNSTILE_SECRET_KEY?: string; TURNSTILE_SITE_KEY?: string } = {};
vi.mock("@/lib/env", () => ({ getEnv: () => env }));
vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn() } }));
const { isHuman } = await import("./human-check");

const says = (body: unknown, status = 200) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

beforeEach(() => {
  env.TURNSTILE_SECRET_KEY = "test-secret";
});

describe("the bot check", () => {
  it("lets everyone through when it is not set up, and asks nobody", async () => {
    delete env.TURNSTILE_SECRET_KEY;
    const fetch = says({ success: false });
    expect(await isHuman(undefined, { fetch })).toBe(true);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("believes Cloudflare, and refuses a form without a token", async () => {
    expect(await isHuman("t", { fetch: says({ success: true }) })).toBe(true);
    expect(
      await isHuman("t", {
        fetch: says({ success: false, "error-codes": ["invalid-input-response"] }),
      }),
    ).toBe(false);
    expect(await isHuman(undefined, { fetch: says({ success: true }) })).toBe(false);
  });
  it("does not close the store when Cloudflare is down or our key is wrong", async () => {
    expect(await isHuman("t", { fetch: says({}, 500) })).toBe(true);
    expect(
      await isHuman("t", {
        fetch: says({ success: false, "error-codes": ["invalid-input-secret"] }),
      }),
    ).toBe(true);
  });
});
