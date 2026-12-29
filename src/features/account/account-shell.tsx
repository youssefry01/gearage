import {
  Bell,
  Database,
  Heart,
  LayoutDashboard,
  MapPin,
  Package,
  ShieldCheck,
  Star,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { ACCOUNT_SECTIONS, type AccountSection } from "@/config/account-sections";
import { LogoutButton } from "@/features/auth/logout-button";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";

export type { AccountSection };

const ICONS: Record<AccountSection, LucideIcon> = {
  overview: LayoutDashboard,
  orders: Package,
  wishlist: Heart,
  profile: UserRound,
  security: ShieldCheck,
  addresses: MapPin,
  reviews: Star,
  notifications: Bell,
  data: Database,
};

/**
 * Frame of every account page: the page heading and, beside it, one navigation with the sections and Sign out.
 * From lg it is a column to the side of the content that stays below the sticky header while the page scrolls (its offset is the header's measured height, `--header-sticky-h`, plus 1rem) (so Sign out is never hidden under it), with Sign out at its foot; below lg it is a wrapping row of 44px links
 * above the content with Sign out as its last item, so on a 320px phone nothing is hidden behind a scroll. One
 * <nav>, one DOM order (heading, menu, content): the same links in the same order for a keyboard and a screen reader at every width.
 */
export async function AccountShell({
  locale,
  current,
  title,
  intro,
  headingId,
  children,
}: {
  locale: Locale;
  current: AccountSection;
  title: string;
  intro?: string;
  /** Makes the page heading a focus target (`tabIndex=-1`): a page whose action removes the pressed button moves focus here. */
  headingId?: string;
  children: ReactNode;
}) {
  const t = await getTranslations({ locale, namespace: "Account.nav" });
  return (
    <main
      id="main"
      className="px-gutter max-w-page mx-auto flex w-full flex-1 flex-col gap-6 py-8 sm:py-12 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-10 lg:gap-y-6"
    >
      <header className="flex flex-col gap-2 lg:col-start-2 lg:row-start-1">
        <h1
          id={headingId}
          tabIndex={headingId ? -1 : undefined}
          className="text-title font-semibold text-balance outline-none"
        >
          {title}
        </h1>
        {intro ? <p className="text-muted-foreground">{intro}</p> : null}
      </header>
      <nav
        aria-label={t("label")}
        className="lg:sticky lg:top-[calc(var(--header-sticky-h)+1rem)] lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-start [@media(max-height:32rem)]:static"
      >
        <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
          {ACCOUNT_SECTIONS.map((section) => {
            const active = section.key === current;
            const Icon = ICONS[section.key];
            return (
              <li key={section.key}>
                <Link
                  href={section.href}
                  aria-current={active ? "page" : undefined}
                  data-testid={`account-nav-${section.key}`}
                  className={
                    "duration-fast ease-standard inline-flex min-h-11 min-w-11 items-center justify-center gap-3 rounded-full px-4 py-2 font-medium transition-colors lg:flex lg:justify-start " +
                    (active
                      ? "bg-secondary text-secondary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground")
                  }
                >
                  <Icon
                    aria-hidden="true"
                    className="hidden size-4.5 shrink-0 lg:block"
                    strokeWidth={1.75}
                  />
                  {t(section.key)}
                </Link>
              </li>
            );
          })}
          <li className="lg:border-border flex flex-col gap-2 lg:mt-3 lg:border-t lg:pt-3">
            <LogoutButton className="lg:w-full lg:justify-start" />
          </li>
        </ul>
      </nav>
      <div className="flex min-w-0 flex-col gap-6 lg:col-start-2 lg:row-start-2">{children}</div>
    </main>
  );
}
