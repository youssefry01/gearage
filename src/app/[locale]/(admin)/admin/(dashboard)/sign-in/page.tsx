import { getTranslations } from "next-intl/server";
import { renderSVG } from "uqr";
import { adminRoutes } from "@/config/admin-routes";
import { requireStaffSignIn } from "@/features/admin/require-staff";
import { NewPhoneForm, RenewCodesForm } from "@/features/admin/two-step/sign-in-forms";
import { Card, PageHeader } from "@/features/admin/ui/kit";
import { redirect } from "@/i18n/navigation";
import { countRecoveryCodes, offerAuthenticator } from "@/server/services/staff.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }> };

/** For everyone with a role: the other way in when the phone is not there, and moving the code app to a new one (ADR 0068). */
export default async function SignInPage({ params }: Props) {
  const { locale, session, state } = await requireStaffSignIn((await params).locale);
  if (state !== "ready")
    return redirect({
      href: `${adminRoutes.twoStep}?next=${encodeURIComponent(adminRoutes.signIn)}`,
      locale,
    });
  const left = await countRecoveryCodes(session);
  const { uri, secret, sealed } = offerAuthenticator(session);
  const qr = `data:image/svg+xml;utf8,${encodeURIComponent(renderSVG(uri, { border: 1 }))}`;
  const t = await getTranslations({ locale, namespace: "Admin.twoStep" });
  return (
    <>
      <PageHeader title={t("signInTitle")} description={t("signInBody")} />
      <Card title={t("codesTitle")}>
        <p
          className={left <= 2 ? "text-warning font-semibold" : "font-semibold"}
          data-testid="codes-left"
        >
          {t("codesLeft", { count: left })}
        </p>
        <p className="text-small text-muted-foreground max-w-prose">{t("codesBody")}</p>
        <RenewCodesForm />
      </Card>
      <Card title={t("phoneTitle")}>
        <p className="text-small text-muted-foreground max-w-prose">{t("phoneBody")}</p>
        <NewPhoneForm offer={{ secret, qr, sealed }} />
      </Card>
    </>
  );
}
