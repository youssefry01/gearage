import { describe, expect, it } from "vitest";
import { can, CAPABILITIES, isStaffVerified, STAFF_VERIFICATION_HOURS } from "./staff";

describe("staff permissions", () => {
  it("lets a customer do nothing and an admin everything", () => {
    for (const c of CAPABILITIES) {
      expect(can("CUSTOMER", c)).toBe(false);
      expect(can("ADMIN", c)).toBe(true);
    }
  });

  it("keeps money, rules, people and legal texts for admins", () => {
    const denied = CAPABILITIES.filter((c) => !can("STAFF", c));
    expect(denied).toEqual([
      "refunds",
      "codes",
      "catalog.import",
      "promos",
      "shipping",
      "settings",
      "legal",
      "staff",
      "audit",
    ]);
  });

  it("asks for a code again after the verification period, and never trusts a time in the future", () => {
    const now = new Date("2026-12-28T12:00:00Z");
    const ago = (h: number) => new Date(now.getTime() - h * 3_600_000);
    expect(isStaffVerified(null, now)).toBe(false);
    expect(isStaffVerified(ago(1), now)).toBe(true);
    expect(isStaffVerified(ago(STAFF_VERIFICATION_HOURS), now)).toBe(false);
    expect(isStaffVerified(ago(-1), now)).toBe(false);
  });
});
