import { QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EMPTY_SAVED, type SavedState } from "@/domain/wishlist";
import { fetchSaved, patchSaved, savedKeys } from "./saved-client";

const a = "0192b7e0-7a52-7a3e-9d0f-3b1c2d4e5f60";
const b = "0192b7e0-7a52-7a3e-9d0f-3b1c2d4e5f61";

describe("patchSaved", () => {
  it("adds and removes one product in one list without touching the other", () => {
    const qc = new QueryClient();
    qc.setQueryData<SavedState>(savedKeys.all, { signedIn: true, wishlist: [a], alerts: [b] });
    patchSaved(qc, "wishlist", b, true);
    expect(qc.getQueryData<SavedState>(savedKeys.all)).toEqual({
      signedIn: true,
      wishlist: [b, a],
      alerts: [b],
    });
    patchSaved(qc, "alerts", b, false);
    patchSaved(qc, "wishlist", a, false);
    expect(qc.getQueryData<SavedState>(savedKeys.all)).toEqual({
      signedIn: true,
      wishlist: [b],
      alerts: [],
    });
  });

  it("is idempotent: saving twice keeps one entry", () => {
    const qc = new QueryClient();
    qc.setQueryData<SavedState>(savedKeys.all, { ...EMPTY_SAVED, signedIn: true });
    patchSaved(qc, "wishlist", a, true);
    patchSaved(qc, "wishlist", a, true);
    expect(qc.getQueryData<SavedState>(savedKeys.all)?.wishlist).toEqual([a]);
  });
});

describe("fetchSaved", () => {
  afterEach(() => vi.unstubAllGlobals());
  const answer = (body: unknown, ok = true) =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok, json: async () => body }));

  it("reads the state out of the API's { ok, data } envelope", async () => {
    answer({ ok: true, data: { signedIn: true, wishlist: [a], alerts: [b] } });
    expect(await fetchSaved()).toEqual({ signedIn: true, wishlist: [a], alerts: [b] });
  });

  it("throws on an unwrapped, malformed or failed answer, so no heart is marked from a guess", async () => {
    answer({ signedIn: true, wishlist: [a], alerts: [] });
    await expect(fetchSaved()).rejects.toThrow();
    answer({ ok: true, data: { signedIn: true, wishlist: ["nope"], alerts: [] } });
    await expect(fetchSaved()).rejects.toThrow();
    answer({ ok: false }, false);
    await expect(fetchSaved()).rejects.toThrow();
  });
});
