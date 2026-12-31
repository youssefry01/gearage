import { Check, Minus } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/locales";
import { OWNER_ONLY, ROLE_COLUMNS, roleTable } from "@/domain/staff";
import { Cell, DataTable } from "../ui/kit";

/** What each role can do, from the same rules every page and action checks (ADR 0064). */
export async function RoleTable({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: "Admin.staff" });
  const n = await getTranslations({ locale, namespace: "Admin.nav.roles" });
  const mark = (allowed: boolean) => (
    <span className={allowed ? "text-success" : "text-muted-foreground"}>
      {allowed ? (
        <Check aria-hidden="true" className="size-5" strokeWidth={2.25} />
      ) : (
        <Minus aria-hidden="true" className="size-5" strokeWidth={2} />
      )}
      <span className="sr-only">{t(allowed ? "yes" : "no")}</span>
    </span>
  );
  return (
    <DataTable
      label={t("rolesTitle")}
      head={[
        { key: "task", label: t("task") },
        ...ROLE_COLUMNS.map((role) => ({ key: role, label: n(role) })),
        { key: "OWNER", label: n("OWNER") },
      ]}
    >
      {roleTable().map(({ capability, allowed }) => (
        <tr key={capability} data-testid={`can-${capability}`}>
          <Cell>{t(`can.${capability.replace(".", "_")}` as never)}</Cell>
          {ROLE_COLUMNS.map((role) => (
            <Cell key={role}>{mark(allowed[role])}</Cell>
          ))}
          {/* The owner can do everything an administrator can. */}
          <Cell>{mark(allowed.ADMIN)}</Cell>
        </tr>
      ))}
      {OWNER_ONLY.map((key) => (
        <tr key={key} data-testid={`can-${key}`}>
          <Cell>{t(key)}</Cell>
          {ROLE_COLUMNS.map((role) => (
            <Cell key={role}>{mark(false)}</Cell>
          ))}
          <Cell>{mark(true)}</Cell>
        </tr>
      ))}
    </DataTable>
  );
}
