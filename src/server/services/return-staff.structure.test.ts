// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)],
  );

describe("staff return operations", () => {
  it("are reachable from no page, route or action: only the CLI until M9 adds roles", () => {
    const importers = ["src/app", "src/features", "src/components"]
      .flatMap(files)
      .filter((f) => /\.tsx?$/.test(f) && readFileSync(f, "utf8").includes("return-staff.service"));
    expect(importers).toEqual([]);
  });
});
