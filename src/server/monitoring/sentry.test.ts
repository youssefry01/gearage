import { describe, expect, it, vi } from "vitest";
import { buildEnvelope, createReporter, parseDsn, scrub } from "./sentry";

const DSN = "https://abc123@o1.ingest.sentry.io/42";

describe("error reports", () => {
  it("reads a DSN and refuses anything else", () => {
    expect(parseDsn(DSN)).toEqual({
      url: "https://o1.ingest.sentry.io/api/42/envelope/",
      key: "abc123",
    });
    for (const bad of ["", "nope", "http://a@b.io/1", "https://b.io/1", "https://a@b.io/x"])
      expect(parseDsn(bad)).toBeNull();
  });
  it("blanks addresses and phone or card numbers", () => {
    expect(scrub("mona@example.test called +20 101 234 5678 about order 1042")).toBe(
      "[email] called [number] about order 1042",
    );
  });
  it("sends the error and safe context only", () => {
    const body = buildEnvelope("job_failed", {
      job: "tick",
      userId: "u1",
      err: new Error("mona@example.test failed"),
    });
    expect(body.split("\n")).toHaveLength(3);
    expect(body).toContain('"job":"tick"');
    expect(body).not.toContain("u1");
    expect(body).not.toContain("mona@");
  });
  it("stops after twenty in a minute and survives a dead endpoint", async () => {
    let now = 1_000_000;
    const send = vi.fn().mockRejectedValue(new Error("offline"));
    const report = createReporter(DSN, send as unknown as typeof fetch, () => now);
    for (let i = 0; i < 50; i++) report("x", {});
    expect(send).toHaveBeenCalledTimes(20);
    now += 61_000;
    report("x", {});
    expect(send).toHaveBeenCalledTimes(21);
  });
});
