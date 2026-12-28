import { describe, expect, it } from "vitest";
import { routes } from "@/config/routes";
import en from "../../../messages/en.json";
import ar from "../../../messages/ar.json";
import { categoryPath } from "./href";

describe("category links", () => {
  it("builds the storefront path from a slug trail", () => {
    expect(categoryPath(["components"])).toBe("/c/components");
    expect(categoryPath(["components", "cpus", "amd-ryzen"])).toBe("/c/components/cpus/amd-ryzen");
  });
});

describe("route registry", () => {
  it("has unique, absolute paths", () => {
    const paths = Object.values(routes);
    expect(new Set(paths).size).toBe(paths.length);
    for (const p of paths) expect(p.startsWith("/")).toBe(true);
  });
  it("has a title message in every locale for each route", () => {
    for (const key of Object.keys(routes).filter((k) => k !== "home")) {
      expect((en.Routes as Record<string, string>)[key], `en ${key}`).toBeTruthy();
      expect((ar.Routes as Record<string, string>)[key], `ar ${key}`).toBeTruthy();
    }
  });
});
