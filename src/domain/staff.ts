/**
 * Who may do what in the admin area (ADR 0046). Pure. A role is stored on the account; what it allows is this table, so a
 * permission change is a reviewed code change. STAFF run the shop day to day; ADMIN also controls money rules, legal
 * texts, settings and people.
 */
export const USER_ROLES = ["CUSTOMER", "STAFF", "ADMIN"] as const;
export type UserRole = (typeof USER_ROLES)[number];
export type StaffRole = Exclude<UserRole, "CUSTOMER">;

export const CAPABILITIES = [
  "orders",
  "returns",
  "refunds",
  "inventory",
  // Uploading, seeing and withdrawing gift card codes: as good as cash, so ADMIN only.
  "codes",
  // Answering reports about codes.
  "problems",
  "catalog",
  "catalog.import",
  "customers",
  "reviews",
  "messages",
  "content",
  "promos",
  "shipping",
  "settings",
  "legal",
  "staff",
  "audit",
] as const;
export type Capability = (typeof CAPABILITIES)[number];

const STAFF_CAN: ReadonlySet<Capability> = new Set<Capability>([
  "orders",
  "returns",
  "inventory",
  "problems",
  "catalog",
  "customers",
  "reviews",
  "messages",
  "content",
]);

export const isStaffRole = (role: UserRole): role is StaffRole => role !== "CUSTOMER";

export function can(role: UserRole, capability: Capability): boolean {
  if (role === "ADMIN") return true;
  return role === "STAFF" && STAFF_CAN.has(capability);
}

/** What only the owner may do (ADR 0064): the rows under the shared ones in the table on the Staff page. */
export const OWNER_ONLY = ["administrators", "protected"] as const;
/** Making someone an administrator, or changing one, is up to the owner. Administrators manage staff. */
export const needsOwner = (from: UserRole, to: UserRole): boolean =>
  from === "ADMIN" || to === "ADMIN";

export const ROLE_COLUMNS = ["STAFF", "ADMIN"] as const satisfies readonly StaffRole[];
/** What each role may do, as the Staff page shows it. Made from the rules above, so it cannot say something else (ADR 0064). */
export const roleTable = (): { capability: Capability; allowed: Record<StaffRole, boolean> }[] =>
  CAPABILITIES.map((capability) => ({
    capability,
    allowed: { STAFF: can("STAFF", capability), ADMIN: can("ADMIN", capability) },
  }));

/** A staff session is asked for an authenticator code again after this long. */
export const STAFF_VERIFICATION_HOURS = 12;

export function isStaffVerified(verifiedAt: Date | null, now: Date): boolean {
  if (!verifiedAt) return false;
  const age = now.getTime() - verifiedAt.getTime();
  return age >= 0 && age < STAFF_VERIFICATION_HOURS * 3_600_000;
}

/** Work done from a terminal by whoever holds the database (`npm run ops`). */
export const COMMAND_LINE: StaffActor = {
  id: "00000000-0000-4000-8000-000000000000",
  label: "Command line",
};

/** The person acting, as the audit log and order history record them. */
export type StaffActor = { id: string; label: string };
export const actorLabel = (user: { firstName: string; lastName: string; email: string }): string =>
  `${`${user.firstName} ${user.lastName}`.trim()} <${user.email}>`.slice(0, 300);
