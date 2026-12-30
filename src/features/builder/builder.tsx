"use client";

import { textIn, joinIn } from "@/i18n/text";
import { useQueryClient } from "@tanstack/react-query";
import {
  Box,
  CircleAlert,
  CircleCheck,
  CircleX,
  Cpu,
  Fan,
  Gpu,
  HardDrive,
  Link2,
  MemoryStick,
  CircuitBoard,
  Plus,
  ShoppingBag,
  Trash2,
  Zap,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { productHref } from "@/domain/catalog";
import { analyzeBuild, PART_ROLES, type BuildPart, type PartRole } from "@/domain/compatibility";
import { formatPrice } from "@/domain/money";
import {
  buildQuery,
  maxProducts,
  maxUnits,
  partFacts,
  REQUIRED_ROLES,
  type BuildChoice,
} from "@/domain/pc-build";
import { purchasableLimit } from "@/domain/stock";
import { addToCart } from "@/features/cart/add-to-cart";
import { cartKeys } from "@/features/cart/cart-client";
import type { Locale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import type { BuilderPart } from "@/server/services/builder.service";
import { PartPicker } from "./part-picker";

export type ChosenPart = BuilderPart & { quantity: number };

const ICONS = {
  cpu: Cpu,
  motherboard: CircuitBoard,
  ram: MemoryStick,
  gpu: Gpu,
  storage: HardDrive,
  psu: Zap,
  case: Box,
  cooler: Fan,
} as const;
const link = "inline-link text-link hover:text-link-hover underline underline-offset-4";

/**
 * Pick parts, see at once whether they fit, and put the whole build in the cart. The build is kept in the address
 * (domain/pc-build), so the browser's reload, bookmark and share all work and nothing is stored on the device.
 */
export function Builder({ initial, missing }: { initial: readonly ChosenPart[]; missing: number }) {
  const t = useTranslations("Builder");
  const compat = useTranslations("Compatibility");
  const locale = useLocale() as Locale;
  const queryClient = useQueryClient();
  const [parts, setParts] = useState<ChosenPart[]>([...initial]);
  const [picking, setPicking] = useState<PartRole | null>(null);
  const [message, setMessage] = useState<{
    tone: "good" | "bad";
    text: string;
    cart?: boolean;
  } | null>(missing > 0 ? { tone: "bad", text: t("missing", { count: missing }) } : null);
  const [busy, setBusy] = useState(false);
  const report = useMemo(() => analyzeBuild(parts), [parts]);
  const total = parts.reduce((sum, p) => sum + p.price * p.quantity, 0);
  const units = parts.reduce((sum, p) => sum + p.quantity, 0);
  const lacking = REQUIRED_ROLES.filter((r) => !parts.some((p) => p.role === r));
  const unavailable = parts.filter((p) => purchasableLimit(p.available) < p.quantity);

  const change = (next: ChosenPart[]) => {
    const choice: BuildChoice = {};
    for (const p of next) (choice[p.role] ??= []).push({ slug: p.slug, quantity: p.quantity });
    const query = buildQuery(choice);
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
    setParts(next);
    setMessage(null);
  };
  const pick = (part: BuilderPart) => {
    const kept = maxProducts(part.role) === 1 ? parts.filter((p) => p.role !== part.role) : parts;
    change([...kept, { ...part, quantity: 1 }]);
    setPicking(null);
  };
  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setMessage({ tone: "good", text: t("copied") });
    } catch {
      setMessage({ tone: "bad", text: t("copyFailed") });
    }
  };
  const addAll = async () => {
    setBusy(true);
    const failed: string[] = [];
    // One after another: the account's cart takes one line at a time.
    for (const p of parts) {
      const res = await addToCart({
        productId: p.id,
        quantity: p.quantity,
        price: p.price,
        limit: purchasableLimit(p.available),
      });
      if (res.kind !== "added") failed.push(textIn(p.title, locale));
    }
    await queryClient.invalidateQueries({ queryKey: cartKeys.all });
    setMessage(
      failed.length > 0
        ? {
            tone: "bad",
            text: t("someFailed", { list: joinIn(failed, locale) }),
            cart: true,
          }
        : { tone: "good", text: t("allAdded"), cart: true },
    );
    setBusy(false);
  };

  const status =
    parts.length < 2
      ? "empty"
      : !report.compatible
        ? "problem"
        : report.issues.length > 0
          ? "notes"
          : "ok";
  const StatusIcon = status === "ok" ? CircleCheck : status === "problem" ? CircleX : CircleAlert;
  const translate = compat as unknown as (
    key: string,
    values: Record<string, string | number>,
  ) => string;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-8">
      <ul className="border-border bg-card rounded-panel divide-border divide-y border">
        {PART_ROLES.map((role) => {
          const Icon = ICONS[role];
          const chosen = parts.filter((p) => p.role === role);
          return (
            <li
              key={role}
              className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 gap-y-3 p-4 sm:p-5"
              data-testid={`role-${role}`}
            >
              <span className="bg-muted text-muted-foreground rounded-control flex size-10 items-center justify-center">
                <Icon aria-hidden className="size-5" />
              </span>
              <div className="flex min-w-0 flex-col gap-3">
                <div className="flex min-h-10 flex-wrap items-center justify-between gap-2">
                  <h2 className="font-semibold">
                    {t(`roles.${role}`)}
                    {REQUIRED_ROLES.includes(role) ? null : (
                      <span className="text-small text-muted-foreground block font-normal">
                        {t("optional")}
                      </span>
                    )}
                  </h2>
                  {chosen.length < maxProducts(role) ||
                  (chosen.length === 1 && maxProducts(role) === 1) ? (
                    <Button
                      variant="secondary"
                      onClick={() => setPicking(role)}
                      data-testid={`pick-${role}`}
                    >
                      {chosen.length === 0 || maxProducts(role) > 1 ? (
                        <Plus aria-hidden className="size-4" />
                      ) : null}
                      {t(
                        chosen.length === 0
                          ? "choose"
                          : maxProducts(role) > 1
                            ? "addAnother"
                            : "change",
                      )}
                      <span className="sr-only">: {t(`roles.${role}`)}</span>
                    </Button>
                  ) : null}
                </div>
                {chosen.map((p) => (
                  <div
                    key={p.slug}
                    className="flex flex-wrap items-center gap-x-4 gap-y-2"
                    data-testid="chosen-part"
                  >
                    {p.image ? (
                      <Image
                        src={p.image}
                        alt=""
                        width={64}
                        height={64}
                        unoptimized={p.image.endsWith(".svg")}
                        className="bg-muted rounded-control product-picture size-16 object-contain p-1"
                      />
                    ) : null}
                    <div className="min-w-0 flex-1 basis-44">
                      <Link
                        href={productHref(p.slug)}
                        className="hover:text-link inline-flex min-h-11 items-center font-medium underline-offset-4 hover:underline"
                      >
                        <bdi>{textIn(p.title, locale)}</bdi>
                      </Link>
                      <p className="text-small text-muted-foreground">
                        <bdi dir="ltr">{partFacts(role, p.specs).join(" · ")}</bdi>
                      </p>
                      {purchasableLimit(p.available) < p.quantity ? (
                        <p className="text-small text-danger font-medium">
                          {t(
                            p.ordersPaused
                              ? "ordersPaused"
                              : p.available
                                ? "fewLeft"
                                : "outOfStock",
                            { count: p.available ?? 0 },
                          )}
                        </p>
                      ) : null}
                    </div>
                    <bdi className="font-semibold whitespace-nowrap">
                      {formatPrice(p.price * p.quantity, locale)}
                    </bdi>
                    <div className="flex items-center gap-1">
                      {maxUnits(role) > 1 ? (
                        <select
                          aria-label={t("quantity", { title: textIn(p.title, locale) })}
                          value={p.quantity}
                          onChange={(e) =>
                            change(
                              parts.map((x) =>
                                x.slug === p.slug ? { ...x, quantity: Number(e.target.value) } : x,
                              ),
                            )
                          }
                          className="border-input bg-background rounded-control min-h-11 border px-2"
                        >
                          {Array.from({ length: maxUnits(role) }, (_, i) => i + 1).map((n) => (
                            <option key={n} value={n}>
                              {n}×
                            </option>
                          ))}
                        </select>
                      ) : null}
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t("remove", { title: textIn(p.title, locale) })}
                        onClick={() => change(parts.filter((x) => x.slug !== p.slug))}
                      >
                        <Trash2 aria-hidden className="size-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </li>
          );
        })}
      </ul>

      <aside
        aria-labelledby="build-summary"
        className="border-border bg-card rounded-panel flex flex-col gap-4 border p-5 lg:sticky lg:top-[calc(var(--header-sticky-h)+1rem)] [@media(max-height:40rem)]:static"
      >
        <h2 id="build-summary" className="text-heading font-semibold">
          {t("summary")}
        </h2>
        <div
          role="status"
          className="flex flex-col gap-2"
          data-testid="build-status"
          data-status={status}
        >
          <p
            className={`inline-flex items-start gap-2 font-semibold ${status === "ok" ? "text-success" : status === "problem" ? "text-danger" : status === "notes" ? "text-warning" : "text-muted-foreground"}`}
          >
            <StatusIcon aria-hidden className="mt-0.5 size-5 shrink-0" />
            {t(`status.${status}`)}
          </p>
          {report.issues.length > 0 && parts.length > 1 ? (
            <ul className="text-small flex list-disc flex-col gap-1 ps-5">
              {report.issues.map((i) => (
                <li key={i.rule}>
                  {compat.has(i.messageKey as never)
                    ? translate(i.messageKey, i.params)
                    : t("status.notes")}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {report.estimatedWatts !== null ? (
          <dl className="text-small border-border flex flex-col gap-1 border-t pt-3">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{t("draw")}</dt>
              <dd>
                <bdi dir="ltr">{report.estimatedWatts} W</bdi>
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{t("psu")}</dt>
              <dd>
                <bdi dir="ltr">{report.recommendedWatts} W</bdi>
              </dd>
            </div>
          </dl>
        ) : null}
        {parts.length > 0 && lacking.length > 0 ? (
          <p className="text-small text-muted-foreground border-border border-t pt-3">
            {t("lacking", {
              list: joinIn(
                lacking.map((r) => t(`roles.${r}`)),
                locale,
              ),
            })}
          </p>
        ) : null}
        <p className="border-border flex items-baseline justify-between gap-3 border-t pt-3">
          <span>{t("total", { count: units })}</span>
          <bdi className="text-heading font-semibold" data-testid="build-total">
            {formatPrice(total, locale)}
          </bdi>
        </p>
        <Button
          onClick={() => void addAll()}
          disabled={busy || parts.length === 0 || unavailable.length > 0}
          data-testid="build-add"
        >
          <ShoppingBag aria-hidden className="size-5" />
          {t("addAll")}
        </Button>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            className="flex-1 whitespace-nowrap"
            disabled={parts.length === 0}
            onClick={() => void share()}
          >
            <Link2 aria-hidden className="size-4" />
            {t("copy")}
          </Button>
          <Button variant="ghost" disabled={parts.length === 0} onClick={() => change([])}>
            {t("clear")}
          </Button>
        </div>
        <p
          role="status"
          className={`text-small min-h-5 font-medium ${message?.tone === "bad" ? "text-danger" : "text-success"}`}
        >
          {message?.text}{" "}
          {message?.cart ? (
            <Link href={routes.cart} className={link}>
              {t("viewCart")}
            </Link>
          ) : null}
        </p>
        <p className="text-small text-muted-foreground">{t("disclaimer")}</p>
      </aside>

      {picking ? (
        <PartPicker
          role={picking}
          others={
            parts.filter((p) => maxProducts(picking) > 1 || p.role !== picking) as BuildPart[]
          }
          taken={parts.map((p) => p.slug)}
          onPick={pick}
          onClose={() => setPicking(null)}
        />
      ) : null}
    </div>
  );
}
