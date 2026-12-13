"use client";

import { CircleCheck, CircleX, TriangleAlert } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { buttonStyles } from "@/components/ui/button";
import {
  parseSystemStatus,
  STATUS_COMPONENTS,
  type ComponentState,
  type SystemStatus,
} from "@/domain/status";

/** Gentle: one request a minute while the tab is visible, on top of the server's own cache (ADR 0038). */
const POLL_MS = 60_000;

type View = { kind: "loading" } | { kind: "unavailable" } | { kind: "ready"; status: SystemStatus };

const ICON = { operational: CircleCheck, degraded: TriangleAlert, down: CircleX } as const;
const ICON_COLOR: Record<ComponentState, string> = {
  operational: "text-success",
  degraded: "text-warning",
  down: "text-danger",
};

function StateMark({ state }: { state: ComponentState }) {
  const Icon = ICON[state];
  // The shape differs per state as well as the colour, so the state never rests on colour alone.
  return <Icon aria-hidden="true" className={`size-6 shrink-0 ${ICON_COLOR[state]}`} />;
}

/**
 * The live board of the /status page (M7b, ADR 0038). It reads the same cached, rate-limited, coarse `/api/status` as
 * the footer dot, once on load and then once a minute while the tab is visible. Nothing here can show more than the
 * three states: the parser drops every other field. The server-rendered shell around it holds the page's text, and the
 * skeleton keeps the board's height so nothing jumps when the answer arrives.
 */
export function StatusBoard() {
  const t = useTranslations("StatusPage");
  const status = useTranslations("Status");
  const locale = useLocale();
  const [view, setView] = useState<View>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let busy = false;
    async function load() {
      if (busy) return;
      busy = true;
      try {
        const res = await fetch("/api/status", {
          signal: controller.signal,
          headers: { accept: "application/json" },
        });
        const body: unknown = await res.json();
        const parsed = parseSystemStatus((body as { data?: unknown } | null)?.data);
        if (!controller.signal.aborted)
          setView(parsed ? { kind: "ready", status: parsed } : { kind: "unavailable" });
      } catch {
        if (!controller.signal.aborted) setView({ kind: "unavailable" });
      } finally {
        busy = false;
      }
    }
    void load();
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, POLL_MS);
    return () => {
      controller.abort();
      window.clearInterval(id);
    };
  }, [attempt]);

  const checkedAt =
    view.kind === "ready" && view.status.checkedAt
      ? new Intl.DateTimeFormat(locale, { timeStyle: "short", timeZone: "Africa/Cairo" }).format(
          new Date(view.status.checkedAt),
        )
      : null;

  return (
    <div className="flex flex-col gap-6" data-testid="status-board" data-view={view.kind}>
      <div
        role="status"
        aria-live="polite"
        data-testid="status-overall"
        data-state={view.kind === "ready" ? view.status.overall : view.kind}
        className="border-border bg-card rounded-card flex min-h-20 items-center gap-3 border p-4 sm:p-6"
      >
        {view.kind === "ready" ? (
          <>
            <StateMark state={view.status.overall} />
            <p className="text-heading font-semibold">{status(view.status.overall)}</p>
          </>
        ) : view.kind === "unavailable" ? (
          <p className="text-heading font-semibold">{status("unavailable")}</p>
        ) : (
          <p className="text-heading text-muted-foreground font-semibold">{t("loading")}</p>
        )}
      </div>

      {view.kind === "unavailable" ? (
        <div className="flex flex-col items-start gap-3" data-testid="status-unavailable">
          <p className="text-muted-foreground">{t("unavailable")}</p>
          <button
            type="button"
            className={buttonStyles({ variant: "secondary" })}
            onClick={() => {
              setView({ kind: "loading" });
              setAttempt((n) => n + 1);
            }}
          >
            {t("retry")}
          </button>
        </div>
      ) : (
        <ul
          aria-label={t("listLabel")}
          className="border-border bg-card rounded-card divide-border divide-y border"
        >
          {STATUS_COMPONENTS.map((key) => {
            const state = view.kind === "ready" ? view.status.components[key] : null;
            return (
              <li
                key={key}
                data-testid="status-row"
                data-component={key}
                data-state={state ?? "loading"}
                className="flex min-h-16 items-center justify-between gap-4 p-4"
              >
                <div className="min-w-0">
                  <p className="font-semibold">{t(`components.${key}.name`)}</p>
                  <p className="text-small text-muted-foreground">
                    {t(`components.${key}.description`)}
                  </p>
                </div>
                {state ? (
                  <p className="flex shrink-0 items-center gap-2 font-semibold">
                    <StateMark state={state} />
                    <span data-testid="status-row-label">{t(`states.${state}`)}</span>
                  </p>
                ) : (
                  <span
                    aria-hidden="true"
                    className="bg-muted rounded-control h-6 w-24 animate-pulse motion-reduce:animate-none"
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="text-small text-muted-foreground flex flex-col gap-1">
        {checkedAt ? (
          <p data-testid="status-checked">{t("checkedAt", { time: checkedAt })}</p>
        ) : null}
        <p>{t("note")}</p>
      </div>
    </div>
  );
}
