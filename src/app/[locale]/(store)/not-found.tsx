import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export default function NotFoundPage() {
  const t = useTranslations("NotFound");
  const common = useTranslations("Common");
  return (
    <main
      id="main"
      className="max-w-page px-gutter mx-auto flex w-full flex-1 flex-col items-center justify-center gap-4 py-24 text-center"
    >
      <p aria-hidden="true" className="text-muted-foreground/40 text-[7rem] leading-none font-bold">
        404
      </p>
      <h1 className="text-title font-semibold text-balance">{t("title")}</h1>
      <p className="text-muted-foreground max-w-prose">{t("body")}</p>
      <Link href="/" className={`${buttonStyles()} w-fit`}>
        {common("backToHome")}
      </Link>
    </main>
  );
}
