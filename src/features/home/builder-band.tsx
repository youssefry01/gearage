import { Box, CircuitBoard, Cpu, Fan, Gpu, HardDrive, MemoryStick, Zap } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button";
import { routes } from "@/config/routes";
import type { PartRole } from "@/domain/compatibility";
import { Link } from "@/i18n/navigation";

const PARTS: readonly (readonly [PartRole, typeof Cpu])[] = [
  ["cpu", Cpu],
  ["motherboard", CircuitBoard],
  ["ram", MemoryStick],
  ["gpu", Gpu],
  ["storage", HardDrive],
  ["psu", Zap],
  ["case", Box],
  ["cooler", Fan],
];

/** The way into the PC Builder from the home page. */
export function BuilderBand() {
  const t = useTranslations("Home");
  const roles = useTranslations("Builder.roles");
  return (
    <section
      aria-labelledby="builder-band-title"
      className="border-border bg-card rounded-panel grid items-center gap-6 border p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-12"
      data-testid="builder-band"
    >
      <div className="flex flex-col items-start gap-3">
        <h2 id="builder-band-title" className="text-title font-bold text-balance">
          {t("builderTitle")}
        </h2>
        <p className="text-muted-foreground max-w-prose">{t("builderLead")}</p>
        <Link href={routes.builder} className={buttonStyles()}>
          {t("ctaBuilder")}
        </Link>
      </div>
      <ul className="grid grid-cols-4 gap-2 sm:gap-3">
        {PARTS.map(([role, Icon]) => (
          <li
            key={role}
            className="border-border bg-background rounded-control text-small text-muted-foreground flex min-w-0 flex-col items-center gap-2 border px-1 py-4 text-center"
          >
            <Icon aria-hidden className="text-link size-6" />
            <span className="max-sm:sr-only">{roles(role)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
