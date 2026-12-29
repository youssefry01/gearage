import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { adminRoutes } from "@/config/admin-routes";
import { routes } from "@/config/routes";
import { can, type Capability } from "@/domain/staff";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import { routing } from "@/i18n/routing";
import { getSession, type AppSession } from "@/server/auth/session";
import { catchUpAfterResponse } from "@/server/jobs/catch-up";
import { getStaffAccess } from "@/server/services/staff.service";

function localeOrNotFound(locale: string): Locale {
  if (!hasLocale(routing.locales, locale)) notFound();
  return locale;
}

/**
 * Every admin page calls this first: a layout is not a security boundary. A visitor signs in; a shopper gets the same 404
 * as for a page that does not exist; staff without a fresh code go to the second step; staff without the capability get
 * a 404 too.
 */
export async function requireStaff(rawLocale: string, capability: Capability, path: string) {
  const locale = localeOrNotFound(rawLocale);
  const session = await getSession();
  if (!session)
    return redirect({ href: `${routes.login}?next=${encodeURIComponent(path)}`, locale });
  const access = await getStaffAccess(session);
  if (access.state === "none") notFound();
  if (access.state !== "ready")
    return redirect({ href: `${adminRoutes.twoStep}?next=${encodeURIComponent(path)}`, locale });
  if (!can(access.role, capability)) notFound();
  catchUpAfterResponse();
  return { locale, session, role: access.role, actor: access.actor };
}

/** For the second-step page only: staff who have signed in but not entered a code yet. */
export async function requireStaffSignIn(
  rawLocale: string,
): Promise<{ locale: Locale; session: AppSession; state: "enroll" | "verify" | "ready" }> {
  const locale = localeOrNotFound(rawLocale);
  const session = await getSession();
  if (!session)
    return redirect({
      href: `${routes.login}?next=${encodeURIComponent(adminRoutes.home)}`,
      locale,
    });
  const access = await getStaffAccess(session);
  if (access.state === "none") notFound();
  return { locale, session, state: access.state };
}
