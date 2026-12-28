// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)],
  );
const posix = (f: string) => f.replaceAll("\\", "/");
const ui = ["src/app", "src/features", "src/components"]
  .flatMap(files)
  .filter((f) => /\.tsx?$/.test(f));

describe("the admin area (ADR 0046)", () => {
  it("is the only place that reaches staff services", () => {
    const outside = ui
      .filter((f) =>
        /services\/(return-staff|admin-[\w-]+|staff|audit)\.service/.test(readFileSync(f, "utf8")),
      )
      .map(posix)
      .filter(
        (f) =>
          !f.includes("/features/admin/") && !f.includes("/(admin)/") && !f.includes("/api/admin/"),
      );
    expect(outside).toEqual([]);
  });

  it("every admin action names the capability it needs, and only the second-step ones do not", () => {
    const actions = ui.filter(
      (f) => posix(f).includes("/features/admin/") && f.endsWith(".actions.ts"),
    );
    expect(actions.length).toBeGreaterThan(0);
    for (const f of actions) {
      const src = readFileSync(f, "utf8");
      const made = [...src.matchAll(/export const \w+Action = (\w+)/g)].map((m) => m[1]);
      expect(made.length, f).toBeGreaterThan(0);
      const expected = posix(f).endsWith("two-step.actions.ts") ? "authedAction" : "staffAction";
      expect(new Set(made), f).toEqual(new Set([expected]));
    }
  });

  it("every admin page asks for its capability itself: a layout is not a security boundary", () => {
    const pages = ui.filter((f) => posix(f).includes("/(admin)/") && f.endsWith("page.tsx"));
    expect(pages.length).toBeGreaterThan(0);
    for (const f of pages)
      expect(readFileSync(f, "utf8"), f).toMatch(/requireStaff\(|requireStaffSignIn\(/);
  });
});
