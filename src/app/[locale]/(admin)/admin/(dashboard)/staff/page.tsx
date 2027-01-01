import { getTranslations } from "next-intl/server";
import { adminRoutes } from "@/config/admin-routes";
import { requireStaff } from "@/features/admin/require-staff";
import { GrantForm, StaffRowActions } from "@/features/admin/store/forms";
import { RoleTable } from "@/features/admin/store/role-table";
import { Badge, Card, PageHeader } from "@/features/admin/ui/kit";
import { Link } from "@/i18n/navigation";
import { formatDateTime } from "@/lib/format-datetime";
import { listStaff } from "@/server/services/staff.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }> };

export default async function StaffPage({ params }: Props) {
  const { locale, actor } = await requireStaff((await params).locale, "staff", adminRoutes.staff);
  const people = await listStaff();
  const iOwn = people.some((p) => p.isOwner && p.id === actor.id);
  const t = await getTranslations({ locale, namespace: "Admin.staff" });
  const n = await getTranslations({ locale, namespace: "Admin.nav" });
  return (
    <>
      <PageHeader title={t("title")} description={t("body")} />
      <ul className="border-border bg-card rounded-panel divide-border divide-y border">
        {people.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-4 p-4" data-testid="staff-row">
            <span className="min-w-0 flex-1 basis-60">
              <bdi className="font-semibold">{p.name}</bdi>{" "}
              <Badge tone={p.role === "ADMIN" ? "brand" : "neutral"}>
                {n(`roles.${p.isOwner ? "OWNER" : p.role}`)}
              </Badge>
              <bdi dir="ltr" className="text-small text-muted-foreground block">
                {p.email}
              </bdi>
              <span className="text-small text-muted-foreground block">
                {!p.enrolled
                  ? t("notEnrolled")
                  : p.lastVerifiedAt
                    ? t("lastSeen", { date: formatDateTime(p.lastVerifiedAt, locale) })
                    : t("enrolled")}
              </span>
            </span>
            {p.id === actor.id ? (
              <span className="text-small text-muted-foreground">
                {t("you")}
                {p.isOwner ? `. ${t("ownerNote")}` : ""}{" "}
                <Link
                  href={adminRoutes.signIn}
                  className="text-link hover:text-link-hover inline-flex min-h-11 items-center underline underline-offset-4"
                >
                  {n("signIn")}
                </Link>
              </span>
            ) : p.isOwner ? (
              <span className="text-small text-muted-foreground">{t("ownerNote")}</span>
            ) : p.role === "ADMIN" && !iOwn ? (
              <span className="text-small text-muted-foreground">{t("adminNote")}</span>
            ) : (
              <StaffRowActions id={p.id} role={p.role} enrolled={p.enrolled} isOwner={iOwn} />
            )}
          </li>
        ))}
      </ul>
      <Card title={t("add")}>
        <GrantForm isOwner={iOwn} />
      </Card>
      <Card title={t("rolesTitle")}>
        <p className="text-small text-muted-foreground">{t("rolesBody")}</p>
        <RoleTable locale={locale} />
      </Card>
    </>
  );
}
