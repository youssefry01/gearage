import { getTranslations } from "next-intl/server";
import { adminRoutes } from "@/config/admin-routes";
import { requireStaff } from "@/features/admin/require-staff";
import { notFound } from "next/navigation";
import { buttonStyles } from "@/components/ui/button";
import { MessageForm } from "@/features/admin/store/forms";
import { Card, Facts, PageHeader, rowLink } from "@/features/admin/ui/kit";
import { Link } from "@/i18n/navigation";
import { formatDateTime } from "@/lib/format-datetime";
import { getMessage } from "@/server/services/admin-people.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string; number: string }> };

export default async function MessagePage({ params }: Props) {
  const { locale: raw, number } = await params;
  const { locale } = await requireStaff(raw, "messages", adminRoutes.message(Number(number) || 0));
  const m = await getMessage(Number(number));
  if (!m) notFound();
  const t = await getTranslations({ locale, namespace: "Admin.messages" });
  return (
    <>
      <PageHeader
        title={t("message", { number: m.number })}
        description={formatDateTime(m.createdAt, locale)}
        actions={
          <a
            href={`mailto:${m.email}?subject=${encodeURIComponent(t("replySubject", { number: m.number }))}`}
            className={buttonStyles()}
          >
            {t("reply")}
          </a>
        }
      />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Card>
          <p className="whitespace-pre-wrap" dir="auto">
            {m.body}
          </p>
        </Card>
        <div className="flex flex-col gap-6">
          <Card title={t("from")}>
            <Facts
              rows={[
                { key: "n", label: t("name"), value: <bdi>{m.name}</bdi> },
                {
                  key: "e",
                  label: t("email"),
                  value: (
                    <bdi dir="ltr" className="break-all">
                      {m.email}
                    </bdi>
                  ),
                },
                { key: "t", label: t("topic"), value: t(`topics.${m.topic}`) },
                ...(m.orderNumber
                  ? [
                      {
                        key: "o",
                        label: t("order"),
                        value: (
                          <Link href={adminRoutes.order(m.orderNumber)} className={rowLink}>
                            {m.orderNumber}
                          </Link>
                        ),
                      },
                    ]
                  : []),
              ]}
            />
            {m.orderNumber ? (
              <p className="text-small text-muted-foreground">{t("orderNote")}</p>
            ) : null}
          </Card>
          <Card>
            <MessageForm number={m.number} status={m.status} note={m.staffNote ?? ""} />
          </Card>
        </div>
      </div>
    </>
  );
}
