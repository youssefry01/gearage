/**
 * What the header may learn about the visitor (ADR 0028): whether a session exists and the first name for the
 * greeting, whether new terms wait, and whether to offer the way to the back office. Nothing else (no email, no id) leaves the server through this shape.
 */
export type AccountState =
  | { signedIn: false }
  /** `terms`: a new version of the terms or the privacy policy waits for this person's agreement. */
  /** `admin`: show the link to the back office. Only a sign on the door: every admin page asks the database itself. */
  | { signedIn: true; name: string; initial: string; terms?: true; admin?: true };

/** The first letter the person would recognise (a whole character, so an Arabic or emoji initial is not cut in half). */
export function initialOf(name: string): string {
  const first = Array.from(name.trim())[0];
  return first ? first.toLocaleUpperCase() : "?";
}

export function accountStateFor(
  firstName: string | null,
  { termsWaiting = false, admin = false } = {},
): AccountState {
  if (firstName === null) return { signedIn: false };
  const name = firstName.trim();
  return {
    signedIn: true,
    name,
    initial: initialOf(name),
    ...(termsWaiting ? { terms: true } : {}),
    ...(admin ? { admin: true } : {}),
  };
}

/** Narrows the parsed JSON of /api/account/state; anything unexpected is `null` (the header then stays neutral). */
export function parseAccountState(value: unknown): AccountState | null {
  if (typeof value !== "object" || value === null) return null;
  const body = value as { ok?: unknown; data?: unknown };
  if (body.ok !== true || typeof body.data !== "object" || body.data === null) return null;
  const data = body.data as {
    signedIn?: unknown;
    name?: unknown;
    initial?: unknown;
    terms?: unknown;
    admin?: unknown;
  };
  if (data.signedIn === false) return { signedIn: false };
  if (data.signedIn === true && typeof data.name === "string" && typeof data.initial === "string") {
    return {
      signedIn: true,
      name: data.name,
      initial: data.initial,
      ...(data.terms === true ? { terms: true } : {}),
      ...(data.admin === true ? { admin: true } : {}),
    };
  }
  return null;
}

/** Pages where a session starts or ends, or where the person's details change: leaving one of them refreshes the header. */
const AUTH_AREA = [
  "/login",
  "/register",
  "/verify-email",
  "/forgot-password",
  "/reset-password",
  "/account",
  "/email-change",
] as const;

export function isAuthArea(pathname: string): boolean {
  return AUTH_AREA.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
