// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const KEY_1 = "1".repeat(64);
const KEY_2 = "2".repeat(64);
/** The settings are read once per process, so every case loads the module fresh. */
async function box(env: Record<string, string>) {
  vi.resetModules();
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  return import("./code-box");
}
beforeEach(() => {
  vi.stubEnv("GIFT_CODE_KEY", "");
  vi.stubEnv("GIFT_CODE_KEY_V2", "");
});
afterEach(() => vi.unstubAllEnvs());

describe("codes locked away", () => {
  it("opens what it sealed, for the same row only, and never seals twice alike", async () => {
    const { sealCode, openCode } = await box({ GIFT_CODE_KEY: KEY_1 });
    const sealed = sealCode("AAAA-ÄÖ-1", "row-1");
    expect(sealed).toMatch(/^v1\./);
    expect(openCode(sealed, "row-1")).toBe("AAAA-ÄÖ-1");
    expect(sealCode("AAAA-ÄÖ-1", "row-1")).not.toBe(sealed);
    expect(() => openCode(sealed, "row-2")).toThrow();
    expect(() => openCode(`${sealed.slice(0, -2)}xx`, "row-1")).toThrow();
  });

  it("keeps opening old codes after the key was changed, and still knows them", async () => {
    const before = await box({ GIFT_CODE_KEY: KEY_1 });
    const sealed = before.sealCode("OLD-CODE", "r");
    const print = before.codeFingerprint("old-CODE");
    const after = await box({
      GIFT_CODE_KEY: KEY_1,
      GIFT_CODE_KEY_V2: KEY_2,
      GIFT_CODE_KEY_CURRENT_VERSION: "2",
    });
    expect(after.openCode(sealed, "r")).toBe("OLD-CODE");
    expect(after.sealCode("NEW", "r")).toMatch(/^v2\./);
    expect(after.codeFingerprint("oldCODE")).toBe(print);
  });

  it("cannot be opened with another key", async () => {
    const sealed = (await box({ GIFT_CODE_KEY: KEY_1 })).sealCode("SECRET", "r");
    const other = await box({ GIFT_CODE_KEY: KEY_2 });
    expect(() => other.openCode(sealed, "r")).toThrow();
  });

  it("works without a key on a developer's machine only", async () => {
    expect((await box({})).codeKeyReady()).toBe(true);
    const hosted = await box({ NODE_ENV: "production", TEST_MODE: "0" });
    expect(hosted.codeKeyReady()).toBe(false);
    expect(() => hosted.sealCode("X", "r")).toThrow(/GIFT_CODE_KEY/);
  });
});
