import { beforeEach, describe, expect, it } from "vitest";
import { selectCartCount, useCartStore } from "./store";

const state = () => useCartStore.getState();

describe("cart store (M1b minimal)", () => {
  beforeEach(() => {
    localStorage.clear();
    state().clear();
  });

  it("counts units across lines", () => {
    state().add("a");
    state().add("a", 2);
    state().add("b");
    expect(selectCartCount(state())).toBe(4);
  });
  it("setQty replaces, and 0 or less removes the line", () => {
    state().add("a", 3);
    state().setQty("a", 5);
    expect(state().lines["a"]).toBe(5);
    state().setQty("a", 0);
    expect(state().lines).toEqual({});
  });
  it("remove and clear work", () => {
    state().add("a");
    state().add("b");
    state().remove("a");
    expect(Object.keys(state().lines)).toEqual(["b"]);
    state().clear();
    expect(selectCartCount(state())).toBe(0);
  });
  it("ignores NaN, negative and fractional quantities", () => {
    state().add("a", Number.NaN);
    state().add("b", -4);
    state().add("c", 2.9);
    expect(state().lines["a"] ?? 0).toBe(0);
    expect(state().lines["b"] ?? 0).toBe(0);
    expect(state().lines["c"]).toBe(2);
  });
  it("persists to localStorage and rehydrates on demand", async () => {
    state().add(A, 2);
    expect(JSON.parse(localStorage.getItem("cart") ?? "{}").state.lines).toEqual({ [A]: 2 });
    // Simulate a fresh page load: in-memory state is empty, but storage still holds the cart.
    // (setState persists too, so put the saved value back before rehydrating.)
    const saved = localStorage.getItem("cart") ?? "";
    useCartStore.setState({ lines: {} });
    localStorage.setItem("cart", saved);
    await useCartStore.persist.rehydrate();
    expect(state().lines).toEqual({ [A]: 2 });
  });
});

const A = "00000000-0000-4000-8000-000000000001";
const B = "00000000-0000-4000-8000-000000000002";

describe("cart store (M6a-2)", () => {
  beforeEach(() => {
    localStorage.clear();
    state().clear();
  });

  it("caps a line at 10 units and the cart at 50 lines", () => {
    state().add(A, 8);
    state().add(A, 8);
    expect(state().lines[A]).toBe(10);
    state().clear();
    for (let i = 0; i < 50; i += 1)
      expect(state().add(`00000000-0000-4000-8000-${String(i + 100).padStart(12, "0")}`)).toBe(
        true,
      );
    expect(state().add(A)).toBe(false);
    expect(Object.keys(state().lines)).toHaveLength(50);
  });
  it("remembers the price the shopper saw, and forgets it with the line", () => {
    state().add(A, 1, 12_300);
    expect(state().seen[A]).toBe(12_300);
    state().add(A, 1, null);
    expect(state().seen[A]).toBe(12_300);
    state().remove(A);
    expect(state().seen).toEqual({});
  });
  it("ignores an invalid seen price", () => {
    state().add(A, 1, -4);
    state().add(B, 1, 1.5);
    expect(state().seen).toEqual({});
  });
  it("setQty never creates a line and a zero quantity removes it with its price", () => {
    state().setQty(A, 3);
    expect(state().lines).toEqual({});
    state().add(A, 1, 500);
    state().setQty(A, 0);
    expect(state().lines).toEqual({});
    expect(state().seen).toEqual({});
  });
  it("acknowledge stores today's price and the available quantity", () => {
    state().add(A, 6, 100);
    state().acknowledge(A, 150, 2);
    expect(state().lines[A]).toBe(2);
    expect(state().seen[A]).toBe(150);
    state().acknowledge(A, 160, null);
    expect(state().lines[A]).toBe(2);
    state().acknowledge(B, 1, 1);
    expect(state().lines[B]).toBeUndefined();
  });
  it("prune drops unknown ids", () => {
    state().add(A);
    state().add(B);
    state().prune([A]);
    expect(Object.keys(state().lines)).toEqual([B]);
  });
  it("rehydrating sanitizes edited storage and upgrades the v1 shape", async () => {
    localStorage.setItem(
      "cart",
      JSON.stringify({
        version: 1,
        state: { lines: { [A]: 3, nope: 2, [B]: 99, "<script>": 1 } },
      }),
    );
    await useCartStore.persist.rehydrate();
    expect(state().lines).toEqual({ [A]: 3 });
    expect(state().seen).toEqual({});
    localStorage.setItem("cart", "{not json");
    await expect(Promise.resolve(useCartStore.persist.rehydrate())).resolves.not.toThrow();
  });
});
