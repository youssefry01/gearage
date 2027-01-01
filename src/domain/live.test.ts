import { describe, expect, it } from "vitest";
import { CHECK_EVERY, nextStep, QUIET_FOR, REST_AFTER, type LiveState } from "./live";

const at = (over: Partial<LiveState> = {}): LiveState => ({
  now: 10 * REST_AFTER,
  visible: true,
  lastCheck: 10 * REST_AFTER - CHECK_EVERY,
  lastUse: 10 * REST_AFTER - QUIET_FOR,
  changed: false,
  busy: false,
  ...over,
});
const now = at().now;

describe("a page that updates by itself", () => {
  it("asks on time, and only while somebody can see it", () => {
    expect(nextStep(at())).toBe("check");
    expect(nextStep(at({ lastCheck: now - CHECK_EVERY + 1 }))).toBe("wait");
    expect(nextStep(at({ visible: false }))).toBe("wait");
    expect(nextStep(at({ lastUse: now - REST_AFTER - 1 }))).toBe("wait");
  });
  it("shows a change only when nobody is in the middle of something", () => {
    expect(nextStep(at({ changed: true }))).toBe("refresh");
    expect(nextStep(at({ changed: true, lastUse: now - QUIET_FOR + 1 }))).toBe("wait");
    expect(nextStep(at({ changed: true, busy: true }))).toBe("wait");
    expect(nextStep(at({ changed: true, visible: false }))).toBe("wait");
  });
});
