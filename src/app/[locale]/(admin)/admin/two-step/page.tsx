import { getTranslations } from "next-intl/server";
import { renderSVG } from "uqr";
import { LogoutButton } from "@/features/auth/logout-button";
import { adminRoutes } from "@/config/admin-routes";
import { safeNextPath } from "@/domain/auth";
import { EnrollForm, VerifyForm } from "@/features/admin/two-step/two-step-forms";
import { requireStaffSignIn } from "@/features/admin/require-staff";
import { redirect } from "@/i18n/navigation";
import { startEnrollment } from "@/server/services/staff.service";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string | string[] }>;
};

/** The second step of a staff sign-in: set up an authenticator on the first visit, enter a code on the others. */
export default async function TwoStepPage({ params, searchParams }: Props) {
  const { locale, session, state } = await requireStaffSignIn((await params).locale);
  const { next: raw } = await searchParams;
  const asked = safeNextPath(typeof raw === "string" ? raw : null, adminRoutes.home);
  const next = asked.startsWith(adminRoutes.home) ? asked : adminRoutes.home;
  if (state === "ready") return redirect({ href: next, locale });
  const t = await getTranslations({ locale, namespace: "Admin.twoStep" });
  const setup = state === "enroll" ? await startEnrollment(session) : null;
  return (
    <main id="main" className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="border-border bg-card rounded-panel flex w-full max-w-md flex-col gap-5 border p-6 sm:p-8">
        <div className="flex flex-col gap-1">
          <h1 className="text-heading font-semibold">{t(setup ? "enrollTitle" : "verifyTitle")}</h1>
          <p className="text-small text-muted-foreground">
            {t(setup ? "enrollBody" : "verifyBody")}
          </p>
        </div>
        {setup ? (
          <EnrollForm
            secret={setup.secret}
            qr={`data:image/svg+xml;utf8,${encodeURIComponent(renderSVG(setup.uri, { border: 1 }))}`}
            next={next}
          />
        ) : (
          <VerifyForm next={next} />
        )}
        <div className="border-border border-t pt-4">
          <LogoutButton />
        </div>
      </div>
    </main>
  );
}
