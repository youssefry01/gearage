import { Search } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { buttonStyles } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

/** A plain GET form: filters live in the address, so a list can be bookmarked, shared and reloaded. */
export async function FilterBar({
  q,
  searchLabel,
  children,
  reset,
  hidden = {},
}: {
  q: string;
  searchLabel: string;
  children?: ReactNode;
  reset: string | null;
  hidden?: Record<string, string | undefined>;
}) {
  const t = await getTranslations("Admin.common");
  const control = "border-input bg-background rounded-control min-h-11 border px-3";
  return (
    <form method="get" role="search" className="flex flex-wrap items-end gap-2">
      {Object.entries(hidden).map(([k, v]) =>
        v ? <input key={k} type="hidden" name={k} value={v} /> : null,
      )}
      <div className="relative min-w-0 flex-1 basis-64">
        <Search
          aria-hidden
          className="text-muted-foreground pointer-events-none absolute inset-y-0 start-3 my-auto size-4"
        />
        <input
          type="search"
          name="q"
          defaultValue={q}
          aria-label={searchLabel}
          placeholder={searchLabel}
          className={`${control} w-full ps-9`}
        />
      </div>
      {children}
      <button type="submit" className={buttonStyles({ variant: "secondary" })}>
        {t("filter")}
      </button>
      {reset ? (
        <Link href={reset} className={buttonStyles({ variant: "ghost" })}>
          {t("clear")}
        </Link>
      ) : null}
    </form>
  );
}

export function FilterSelect({
  name,
  label,
  value,
  options,
}: {
  name: string;
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
}) {
  return (
    <label className="flex flex-col">
      <span className="sr-only">{label}</span>
      <select
        name={name}
        defaultValue={value}
        className="border-input bg-background rounded-control min-h-11 border px-3"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Links that look like tabs: one list, several views. */
export function ViewTabs({
  label,
  items,
}: {
  label: string;
  items: readonly { href: string; label: string; active: boolean; count?: number }[];
}) {
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-1.5">
        {items.map((i) => (
          <li key={i.href}>
            <Link
              href={i.href}
              aria-current={i.active ? "page" : undefined}
              className={`text-small duration-fast inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-medium transition-colors ${i.active ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"}`}
            >
              {i.label}
              {i.count !== undefined ? <span className="tabular-nums">{i.count}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Keeps the filters while the page number changes. */
export function pageHref(base: string, query: Record<string, string | undefined>) {
  return (page: number) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) if (v) params.set(k, v);
    if (page > 1) params.set("page", String(page));
    const s = params.toString();
    return s ? `${base}?${s}` : base;
  };
}
