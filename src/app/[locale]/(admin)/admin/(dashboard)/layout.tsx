import { ExternalLink, KeyRound } from "lucide-react";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeMenu } from "@/components/layout/theme-menu";
import { ADMIN_NAV, adminRoutes } from "@/config/admin-routes";
import { routes } from "@/config/routes";
import { can } from "@/domain/staff";
import { AdminDrawer, AdminSidebar } from "@/features/admin/admin-nav";
import { LogoutButton } from "@/features/auth/logout-button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { storeName } from "@/config/brand";
import { getSession } from "@/server/auth/session";
import { getWaitingCounts } from "@/server/services/admin-overview.service";
import { getStaffAccess } from "@/server/services/staff.service";

type Props = { children: React.ReactNode; params: Promise<{ locale: string }> };

/**
 * The frame of the admin area. It only decides what to DRAW: without full staff access it draws the page alone, and the
 * page itself (`requireStaff`) redirects or answers 404.
 */
export default async function DashboardLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const session = await getSession();
  const access = session ? await getStaffAccess(session) : null;
  if (!session || access?.state !== "ready") return children;
  const t = await getTranslations({ locale, namespace: "Admin.nav" });
  const groups = ADMIN_NAV.map((g) => ({
    group: g.group,
    keys: g.items.filter((i) => can(access.role, i.capability)).map((i) => i.key),
  })).filter((g) => g.keys.length > 0);
  const counts = await getWaitingCounts();
  return (
    <div className="flex min-h-dvh flex-1 flex-col lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] print:block">
      <aside className="border-border bg-card sticky top-0 hidden h-dvh flex-col gap-6 overflow-y-auto border-e p-4 lg:flex print:hidden">
        <Link
          href={adminRoutes.home}
          className="flex min-h-11 items-center gap-2 px-3 text-lg font-bold"
        >
          <span translate="no">{storeName(locale)}</span>
          <span className="text-muted-foreground font-medium">{t("title")}</span>
        </Link>
        <AdminSidebar groups={groups} counts={counts} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-border bg-background sticky top-0 z-30 flex flex-wrap items-center gap-2 border-b px-4 py-2 sm:px-6 print:hidden">
          <AdminDrawer groups={groups} counts={counts} />
          <div className="flex min-w-0 flex-1">
            <Link
              href={adminRoutes.signIn}
              prefetch={false}
              className="text-small text-muted-foreground hover:bg-accent rounded-control flex min-h-11 min-w-0 items-center gap-2 px-2"
              data-testid="admin-sign-in-link"
            >
              <KeyRound aria-hidden className="size-4 shrink-0" />
              <span className="min-w-0 truncate">
                <span className="text-foreground font-semibold">{session.user.firstName}</span>{" "}
                <span className="hidden sm:inline">· {t(`roles.${access.role}`)}</span>
                <span className="sr-only">: {t("signIn")}</span>
              </span>
            </Link>
          </div>
          <Link
            href={routes.home}
            className="text-small hover:bg-accent rounded-control hidden min-h-11 items-center gap-2 px-3 font-medium sm:inline-flex"
          >
            <ExternalLink aria-hidden className="size-4" />
            {t("viewStore")}
          </Link>
          <LanguageSwitcher compact />
          <ThemeMenu />
          <LogoutButton />
        </header>
        <main
          id="main"
          className="mx-auto flex w-full max-w-7xl min-w-0 flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:py-8 print:max-w-none print:p-0"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
