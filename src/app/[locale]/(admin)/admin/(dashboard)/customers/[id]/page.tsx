import { nativeNameOf, localeOr } from "@/i18n/locales";
import { getTranslations } from "next-intl/server";
import { adminRoutes } from "@/config/admin-routes";
import { CustomerOrdering } from "@/features/admin/protection/customer-ordering";
import { requireStaff } from "@/features/admin/require-staff";
import { notFound } from "next/navigation";
import { formatAddressLines } from "@/domain/address";
import { toLocalMobile } from "@/domain/auth";
import { formatPrice } from "@/domain/money";
import { ORDER_TONE } from "@/features/admin/tones";
import { Badge, Card, Cell, DataTable, Facts, PageHeader, rowLink } from "@/features/admin/ui/kit";
import { Link } from "@/i18n/navigation";
import { formatDate } from "@/lib/format-datetime";
import { getCustomer } from "@/server/services/admin-people.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string; id: string }> };

export default async function CustomerPage({ params }: Props) {
  const { locale: raw, id } = await params;
  const { locale } = await requireStaff(raw, "customers", adminRoutes.customer(id));
  const u = await getCustomer(id);
  if (!u) notFound();
  const t = await getTranslations({ locale, namespace: "Admin.customers" });
  const c = await getTranslations({ locale, namespace: "Admin.common" });
  const s = await getTranslations({ locale, namespace: "Admin.orderStatus" });
  const a = await getTranslations({ locale, namespace: "Account.addresses" });
  return (
    <>
      <PageHeader
        title={
          <bdi>
            {u.firstName} {u.lastName}
          </bdi>
        }
        description={t("since", { date: formatDate(u.createdAt, locale) })}
      />
      <div className="grid items-start gap-6 xl:grid-cols-[22rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <Card title={t("contact")}>
            <Facts
              rows={[
                {
                  key: "e",
                  label: t("email"),
                  value: (
                    <a className={rowLink} href={`mailto:${u.email}`}>
                      <bdi dir="ltr" className="break-all">
                        {u.email}
                      </bdi>
                    </a>
                  ),
                },
                {
                  key: "p",
                  label: t("phone"),
                  value: (
                    <a className={rowLink} href={`tel:${u.phone}`}>
                      <bdi dir="ltr">{toLocalMobile(u.phone)}</bdi>
                    </a>
                  ),
                },
                {
                  key: "l",
                  label: t("language"),
                  value: nativeNameOf(localeOr(u.locale)),
                },
                { key: "m", label: t("marketing"), value: c(u.marketingConsent ? "yes" : "no") },
                { key: "o", label: t("orders"), value: u.bought },
                { key: "s", label: t("spent"), value: formatPrice(u.spent, locale), strong: true },
              ]}
            />
          </Card>
          {u.role === "CUSTOMER" ? (
            <Card title={t("ordering")}>
              <CustomerOrdering
                userId={u.id}
                stopped={u.ordersBlockedAt ? formatDate(u.ordersBlockedAt, locale) : null}
              />
            </Card>
          ) : null}
          <Card title={t("addresses")}>
            {u.addresses.length === 0 ? (
              <p className="text-small text-muted-foreground">{c("none")}</p>
            ) : (
              u.addresses.map((x) => (
                <address
                  key={x.id}
                  className="text-small border-border border-t pt-3 not-italic first-of-type:border-0 first-of-type:pt-0"
                >
                  <p className="font-semibold">
                    <bdi>{x.recipientName}</bdi>
                  </p>
                  {formatAddressLines(x, locale, {
                    floor: a("floorWord"),
                    apartment: a("apartmentWord"),
                    landmark: a("landmarkWord"),
                  }).map((l) => (
                    <p key={l}>
                      <bdi>{l}</bdi>
                    </p>
                  ))}
                </address>
              ))
            )}
          </Card>
        </div>
        <Card title={t("orders")}>
          {u.orders.length === 0 ? (
            <p className="text-small text-muted-foreground">{t("noOrders")}</p>
          ) : (
            <DataTable
              label={t("orders")}
              head={[
                { key: "n", label: "#" },
                { key: "d", label: t("date") },
                { key: "s", label: t("status") },
                { key: "t", label: t("total"), end: true },
              ]}
            >
              {u.orders.map((o) => (
                <tr key={o.id}>
                  <Cell>
                    <Link href={adminRoutes.order(o.number)} className={rowLink}>
                      {o.number}
                    </Link>
                  </Cell>
                  <Cell className="whitespace-nowrap">{formatDate(o.placedAt, locale)}</Cell>
                  <Cell>
                    <Badge tone={ORDER_TONE[o.status]}>{s(o.status)}</Badge>
                  </Cell>
                  <Cell end className="whitespace-nowrap">
                    {formatPrice(o.total, locale)}
                  </Cell>
                </tr>
              ))}
            </DataTable>
          )}
        </Card>
      </div>
    </>
  );
}
