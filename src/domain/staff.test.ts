import { readFileSync } from "node:fs";
import { locales } from "@/i18n/locales";
import { describe, expect, it } from "vitest";
import {
  can,
  CAPABILITIES,
  isStaffVerified,
  needsOwner,
  roleTable,
  STAFF_VERIFICATION_HOURS,
  USER_ROLES,
} from "./staff";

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

  it("leaves administrators to the owner, and staff to administrators", () => {
    for (const from of USER_ROLES)
      for (const to of USER_ROLES)
        expect(needsOwner(from, to)).toBe(from === "ADMIN" || to === "ADMIN");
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

describe("the table on the Staff page", () => {
  it("says for every task exactly what the rules say, and has words for it in every language", () => {
    const table = roleTable();
    expect(table.map((row) => row.capability)).toEqual([...CAPABILITIES]);
    for (const { capability, allowed } of table) {
      expect(allowed).toEqual({ STAFF: can("STAFF", capability), ADMIN: true });
      for (const locale of locales) {
        const messages = JSON.parse(readFileSync(`messages/${locale}.json`, "utf8")) as {
          Admin: { staff: { can: Record<string, string> } };
        };
        expect(messages.Admin.staff.can[capability.replace(".", "_")], capability).toBeTruthy();
      }
    }
    expect(table.filter((row) => row.allowed.STAFF)).toHaveLength(9);
  });
});
