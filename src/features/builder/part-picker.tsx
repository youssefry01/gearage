"use client";

import { textIn } from "@/i18n/text";
import { useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { Dialog } from "radix-ui";
import { useDeferredValue, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import type { BuildPart } from "@/domain/compatibility";
import { formatPrice } from "@/domain/money";
import { conflictsOf, isExtra, partFacts, type BuilderRole } from "@/domain/pc-build";
import { normalizeSearchText } from "@/domain/search-normalize";
import type { Locale } from "@/i18n/locales";
import type { BuilderPart } from "@/server/services/builder.service";

type Answer = { ok: true; data: { items: BuilderPart[] } } | { ok: false };

/** The list of parts for one role. Parts that clash with the rest of the build are hidden until asked for, and say why. */
export function PartPicker({
  role,
  others,
  taken,
  onPick,
  onClose,
  onClosed,
}: {
  role: BuilderRole;
  others: readonly BuildPart[];
  taken: readonly string[];
  onPick: (part: BuilderPart) => void;
  onClose: () => void;
  /** The list is gone: the place to put the keyboard back. */
  onClosed: (e: Event) => void;
}) {
  const t = useTranslations("Builder");
  const compat = useTranslations("Compatibility");
  const locale = useLocale() as Locale;
  const [text, setText] = useState("");
  const [all, setAll] = useState(false);
  const wanted = useDeferredValue(text);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["builder", role],
    staleTime: 60_000,
    queryFn: async ({ signal }) => {
      const res = await fetch(`/api/builder/parts?role=${role}`, { signal });
      const body = (await res.json()) as Answer;
      if (!res.ok || !body.ok) throw new Error("parts");
      return body.data.items;
    },
  });
  const checked = useMemo(
    () =>
      (data ?? [])
        .filter((p) => !taken.includes(p.slug))
        .map((part) => ({
          part,
          conflicts: isExtra(part.role)
            ? []
            : conflictsOf(others, { role: part.role, specs: part.specs }),
        })),
    [data, others, taken],
  );
  const words = normalizeSearchText(wanted).split(" ").filter(Boolean);
  const found = checked.filter(({ part }) => {
    const hay = normalizeSearchText(
      [
        part.title.en,
        part.title.ar,
        part.brand?.en,
        part.brand?.ar,
        ...partFacts(role, part.specs),
      ].join(" "),
    );
    return words.every((w: string) => hay.includes(w));
  });
  const shown = all ? found : found.filter((x) => x.conflicts.length === 0);
  const translate = compat as unknown as (
    key: string,
    values: Record<string, string | number>,
  ) => string;

  return (
    <Dialog.Root open onOpenChange={(open) => (open ? undefined : onClose())}>
      <Dialog.Portal>
        <Dialog.Overlay className="data-[state=open]:animate-fade-in fixed inset-0 z-50 bg-black/60" />
        <Dialog.Content
          onCloseAutoFocus={onClosed}
          className="bg-background text-foreground data-[state=open]:animate-drawer-in fixed inset-y-0 start-0 z-50 flex w-[min(40rem,100vw)] flex-col shadow-xl focus:outline-none"
          data-testid="part-picker"
        >
          <div className="border-border flex items-center justify-between gap-2 border-b px-4 py-2">
            <Dialog.Title className="text-heading font-semibold">{t(`roles.${role}`)}</Dialog.Title>
            <Dialog.Close
              aria-label={t("close")}
              className="rounded-control hover:bg-accent hover:text-accent-foreground inline-flex size-11 items-center justify-center"
            >
              <X aria-hidden className="size-6" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">{t("pickerHint")}</Dialog.Description>
          <div className="border-border flex flex-wrap items-center gap-x-5 gap-y-2 border-b px-4 py-3">
            <input
              type="search"
              aria-label={t("search")}
              placeholder={t("search")}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="border-input bg-background placeholder:text-muted-foreground rounded-control min-h-11 flex-1 basis-56 border px-3"
            />
            {isExtra(role) ? null : (
              <label className="inline-flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  checked={!all}
                  onChange={(e) => setAll(!e.target.checked)}
                  className="accent-primary size-5"
                />
                {t("onlyFitting")}
              </label>
            )}
          </div>
          <p role="status" className="text-small text-muted-foreground px-4 pt-3">
            {isPending ? t("loading") : isError ? "" : t("found", { count: shown.length })}
          </p>
          <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-6">
            {isError ? (
              <div role="alert" className="flex flex-col items-start gap-3 py-6">
                <p>{t("loadFailed")}</p>
                <Button variant="secondary" onClick={() => void refetch()}>
                  {t("retry")}
                </Button>
              </div>
            ) : null}
            {!isPending && !isError && shown.length === 0 ? (
              <div className="flex flex-col items-start gap-3 py-6">
                <p>{t(found.length > 0 ? "noneFit" : "noneFound")}</p>
                {found.length > 0 ? (
                  <Button variant="secondary" onClick={() => setAll(true)}>
                    {t("showAll")}
                  </Button>
                ) : null}
              </div>
            ) : null}
            <ul className="divide-border divide-y">
              {shown.map(({ part, conflicts }) => (
                <li
                  key={part.slug}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4"
                  data-testid="part-option"
                  data-fits={conflicts.length === 0}
                >
                  {part.image ? (
                    <Image
                      src={part.image}
                      alt=""
                      width={64}
                      height={64}
                      unoptimized={part.image.endsWith(".svg")}
                      className="bg-muted rounded-control product-picture size-16 object-contain p-1"
                    />
                  ) : null}
                  <div className="min-w-0 flex-1 basis-52">
                    <p className="font-medium">
                      <bdi>{textIn(part.title, locale)}</bdi>
                    </p>
                    <p className="text-small text-muted-foreground">
                      <bdi dir="ltr">{partFacts(role, part.specs).join(" · ")}</bdi>
                    </p>
                    {conflicts.map((c) => (
                      <p key={c.rule} className="text-small text-danger">
                        {compat.has(c.messageKey as never) ? translate(c.messageKey, c.params) : ""}
                      </p>
                    ))}
                  </div>
                  <bdi className="font-semibold whitespace-nowrap">
                    {formatPrice(part.price, locale)}
                  </bdi>
                  {part.available === 0 ? (
                    <span className="text-small text-muted-foreground">
                      {t(part.ordersPaused ? "ordersPaused" : "outOfStock")}
                    </span>
                  ) : (
                    <Button
                      variant={conflicts.length === 0 ? "primary" : "secondary"}
                      onClick={() => onPick(part)}
                    >
                      {t("add")}
                      <span className="sr-only"> {textIn(part.title, locale)}</span>
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
