import { beforeEach, describe, expect, it, vi } from "vitest";

const claim = vi.hoisted(() => vi.fn());
const runJobs = vi.hoisted(() => vi.fn(async () => []));
const after = vi.hoisted(() => vi.fn());
const testMode = vi.hoisted(() => ({ on: false }));
vi.mock("next/server", () => ({ after }));
vi.mock("@/server/repositories/job-run.repository", () => ({ claimJobRun: claim }));
vi.mock("./registry", () => ({ runJobs }));
vi.mock("@/lib/env", () => ({ getEnv: () => ({}), isTestMode: () => testMode.on }));

describe("catching up on jobs", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    testMode.on = false;
  });

  it("waits for the answer to be sent, and asks at most once a minute per server", async () => {
    const { catchUpAfterResponse } = await import("./catch-up");
    claim.mockResolvedValue(true);
    catchUpAfterResponse();
    catchUpAfterResponse();
    expect(after).toHaveBeenCalledTimes(1);
    expect(claim).not.toHaveBeenCalled();
    await after.mock.calls[0]![0]();
    expect(runJobs).toHaveBeenCalledWith("tick");
  });

  it("does nothing when a run started recently, and never breaks the visit", async () => {
    const { runOverdueTick, catchUpAfterResponse } = await import("./catch-up");
    claim.mockResolvedValueOnce(false);
    expect(await runOverdueTick()).toBe(false);
    expect(runJobs).not.toHaveBeenCalled();
    claim.mockRejectedValueOnce(new Error("database down"));
    catchUpAfterResponse();
    await expect(after.mock.calls[0]![0]()).resolves.toBeUndefined();
  });

  it("stays off in test runs", async () => {
    testMode.on = true;
    const { catchUpAfterResponse } = await import("./catch-up");
    catchUpAfterResponse();
    expect(after).not.toHaveBeenCalled();
  });
});
