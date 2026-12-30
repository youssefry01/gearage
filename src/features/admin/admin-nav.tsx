"use client";

import {
  BadgePercent,
  Boxes,
  ChartColumn,
  ClipboardList,
  FileText,
  Flag,
  Folder,
  Gift,
  HelpCircle,
  History,
  LayoutDashboard,
  Mail,
  MapPin,
  Menu,
  MessageCircleQuestion,
  Package,
  RotateCcw,
  Settings,
  ShieldCheck,
  Star,
  Tag,
  Tags,
  Truck,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Dialog } from "radix-ui";
import { useState } from "react";
import { adminRoutes, type AdminNavKey } from "@/config/admin-routes";
import { Link, usePathname } from "@/i18n/navigation";

const ICONS: Record<AdminNavKey, LucideIcon> = {
  home: LayoutDashboard,
  visitors: ChartColumn,
  orders: ClipboardList,
  returns: RotateCcw,
  inventory: Boxes,
  codes: Gift,
  problems: Flag,
  products: Package,
  categories: Folder,
  brands: Tag,
  tags: Tags,
  promos: BadgePercent,
  shipping: Truck,
  customers: Users,
  reviews: Star,
  questions: MessageCircleQuestion,
  messages: Mail,
  branches: MapPin,
  faq: HelpCircle,
  subscribers: Mail,
  legal: FileText,
  settings: Settings,
  staff: ShieldCheck,
  audit: History,
};

export type NavGroup = {
  group: "sell" | "catalog" | "people" | "content" | "store";
  keys: AdminNavKey[];
};

function Links({
  groups,
  counts,
  onNavigate,
}: {
  groups: NavGroup[];
  counts: Partial<Record<AdminNavKey, number>>;
  onNavigate?: () => void;
}) {
  const t = useTranslations("Admin.nav");
  const path = usePathname();
  return (
    <nav aria-label={t("label")} className="flex flex-col gap-5">
      {groups.map((g) => (
        <div key={g.group} className="flex flex-col gap-1">
          <p className="text-small text-muted-foreground px-3 font-semibold">
            {t(`groups.${g.group}`)}
          </p>
          <ul className="flex flex-col gap-0.5">
            {g.keys.map((key) => {
              const href = adminRoutes[key];
              const active =
                key === "home" ? path === href : path === href || path.startsWith(`${href}/`);
              const Icon = ICONS[key];
              const count = counts[key] ?? 0;
              return (
                <li key={key}>
                  <Link
                    href={href}
                    prefetch={false}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    data-testid={`admin-nav-${key}`}
                    className={`rounded-control duration-fast ease-standard flex min-h-11 items-center gap-3 px-3 font-medium transition-colors ${
                      active
                        ? "bg-accent text-accent-foreground"
                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                    }`}
                  >
                    <Icon aria-hidden className="size-5 shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{t(key)}</span>
                    {count > 0 ? (
                      <span
                        className={`bg-secondary text-secondary-foreground rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums`}
                      >
                        <span className="sr-only">{t("waiting")} </span>
                        {count}
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function AdminSidebar(props: {
  groups: NavGroup[];
  counts: Partial<Record<AdminNavKey, number>>;
}) {
  return <Links {...props} />;
}

/** Below lg the same links open in a drawer. */
export function AdminDrawer(props: {
  groups: NavGroup[];
  counts: Partial<Record<AdminNavKey, number>>;
}) {
  const t = useTranslations("Admin.nav");
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        className="hover:bg-accent rounded-control inline-flex size-11 items-center justify-center lg:hidden"
        aria-label={t("open")}
      >
        <Menu aria-hidden className="size-5" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="data-[state=open]:animate-fade-in fixed inset-0 z-40 bg-black/60" />
        <Dialog.Content
          aria-describedby={undefined}
          className="bg-background data-[state=open]:animate-drawer-in border-border fixed inset-y-0 start-0 z-50 flex w-72 max-w-[85vw] flex-col gap-4 overflow-y-auto border-e p-4"
        >
          <div className="flex items-center justify-between">
            <Dialog.Title className="font-bold">{t("title")}</Dialog.Title>
            <Dialog.Close
              className="hover:bg-accent rounded-control inline-flex size-11 items-center justify-center"
              aria-label={t("close")}
            >
              <X aria-hidden className="size-5" />
            </Dialog.Close>
          </div>
          <Links {...props} onNavigate={() => setOpen(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
