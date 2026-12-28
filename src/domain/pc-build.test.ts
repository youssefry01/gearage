import { describe, expect, it } from "vitest";
import type { BuildPart } from "./compatibility";
import { buildQuery, conflictsOf, parseBuild, partFacts } from "./pc-build";

describe("a build in the address", () => {
  it("round-trips parts and quantities", () => {
    const query = { cpu: "ryzen-7", ram: "kit-a~2", storage: "ssd-1,ssd-2~3" };
    const build = parseBuild(query);
    expect(build).toEqual({
      cpu: [{ slug: "ryzen-7", quantity: 1 }],
      ram: [{ slug: "kit-a", quantity: 2 }],
      storage: [
        { slug: "ssd-1", quantity: 1 },
        { slug: "ssd-2", quantity: 3 },
      ],
    });
    expect(buildQuery(build)).toBe("cpu=ryzen-7&ram=kit-a~2&storage=ssd-1,ssd-2~3");
  });
  it("drops what does not belong: unknown roles, bad slugs, repeats, too many parts or units", () => {
    expect(parseBuild({ monitor: "x", cpu: "<script>", gpu: ["a", "b"], psu: "a,b" })).toEqual({
      psu: [{ slug: "a", quantity: 1 }],
    });
    expect(parseBuild({ cpu: "a~4", ram: "k~9,k", storage: "a,b,c,d" })).toEqual({
      cpu: [{ slug: "a", quantity: 1 }],
      ram: [{ slug: "k", quantity: 4 }],
      storage: ["a", "b", "c"].map((slug) => ({ slug, quantity: 1 })),
    });
    expect(parseBuild({ ram: "k~0" })).toEqual({ ram: [{ slug: "k", quantity: 1 }] });
  });
});

describe("candidates", () => {
  const board: BuildPart = {
    role: "motherboard",
    specs: { socket: "AM5", memory_type: "DDR5", memory_slots: 4, max_memory_gb: 128 },
  };
  const cpu = (socket: string): BuildPart => ({ role: "cpu", specs: { socket, tdp_w: 65 } });
  const ram = (memory_type: string): BuildPart => ({
    role: "ram",
    specs: { memory_type, modules: 2, capacity_gb: 32 },
  });
  it("names the rule a part would break", () => {
    expect(conflictsOf([board], cpu("AM5"))).toEqual([]);
    expect(conflictsOf([board], cpu("LGA1700")).map((i) => i.rule)).toEqual(["cpu_socket"]);
  });
  it("does not blame a part for a conflict that was already there", () => {
    expect(conflictsOf([board, cpu("LGA1700")], ram("DDR5"))).toEqual([]);
    expect(conflictsOf([board, cpu("LGA1700")], ram("DDR4")).map((i) => i.rule)).toEqual([
      "ram_type",
    ]);
  });
  it("sums up a part in a few facts", () => {
    expect(
      partFacts("storage", { capacity_gb: 2000, interface: "NVMe", form_factor: "M.2 2280" }),
    ).toEqual(["2 TB", "NVMe", "M.2 2280"]);
    expect(partFacts("cooler", { height_mm: 158 })).toEqual(["158 mm"]);
    expect(partFacts("cpu", {})).toEqual([]);
  });
});
