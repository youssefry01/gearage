import { accountRoutes, routes } from "@/config/routes";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import { getSession, type AppSession } from "@/server/auth/session";
import { pendingAcceptance } from "@/server/services/legal.service";

/**
 * The signed-in session for an account page, or a redirect to sign-in that returns here afterwards. Every account page
 * calls this itself: a layout is not a security boundary (Next renders pages and layouts independently), the page that
 * reads the data is.
 */
export async function requireSession(locale: Locale, path: string): Promise<AppSession> {
  const session = await getSession();
  if (!session)
    return redirect({ href: `${routes.login}?next=${encodeURIComponent(path)}`, locale });
  return session;
}

/**
 * For pages whose only purpose is to change the account: after an important change to the terms, the person reads and
 * accepts it first and then comes back. The services check it again, so this is only the friendly way in.
 */
export async function requireAcceptedTerms(locale: Locale, session: AppSession, path: string) {
  if ((await pendingAcceptance(session.user.id)).length > 0)
    return redirect({
      href: `${accountRoutes.termsUpdate}?next=${encodeURIComponent(path)}`,
      locale,
    });
}
