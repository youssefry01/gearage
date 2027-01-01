"use client";

import { Pause, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { nextStep } from "@/domain/live";
import { useRouter } from "@/i18n/navigation";

const isBusy = () =>
  document.querySelector(
    '[role="dialog"][data-state="open"], [role="alertdialog"], main input[type="checkbox"]:checked',
  ) !== null;

/**
 * Keeps an open page up to date without a reload (ADR 0067). It asks a small address whether anything changed and reads the page
 * again only then, never while somebody is using it. A failed question changes nothing: the page stays as it is. The button
 * pauses it, and a screen reader hears `summary` when it changes.
 */
export function LiveRefresh({
  url,
  stamp,
  summary,
  className = "",
}: {
  url: string;
  /** Read by the page before its data. */
  stamp: string;
  summary: string;
  className?: string;
}) {
  const t = useTranslations("Common");
  const router = useRouter();
  const [on, setOn] = useState(true);
  const [first] = useState(summary);
  const shown = useRef(stamp);
  const resumed = useRef(false);
  useEffect(() => {
    shown.current = stamp;
  }, [stamp]);

  useEffect(() => {
    if (!on) return;
    const controller = new AbortController();
    // After a pause the page may be old, so it asks at once.
    let lastCheck = resumed.current ? 0 : Date.now();
    let lastUse = Date.now();
    let changed = false;
    let asking = false;
    const used = () => {
      lastUse = Date.now();
    };
    const ask = async () => {
      asking = true;
      lastCheck = Date.now();
      try {
        const res = await fetch(url, { signal: controller.signal });
        // Signed out, or no longer allowed: the next click will say so. Stop asking.
        if ([401, 403, 404].includes(res.status)) return setOn(false);
        const body = (await res.json()) as { ok: boolean; data?: { stamp: string } };
        if (body.ok && body.data) changed = body.data.stamp !== shown.current;
      } catch {
        // Offline or between two releases: ask again next time.
      } finally {
        asking = false;
      }
    };
    const step = () => {
      const next = nextStep({
        now: Date.now(),
        visible: document.visibilityState === "visible",
        lastCheck,
        lastUse,
        changed,
        busy: isBusy(),
      });
      if (next === "check" && !asking) void ask();
      if (next === "refresh") {
        changed = false;
        router.refresh();
      }
    };
    const events = ["pointerdown", "pointermove", "keydown", "wheel", "touchmove"] as const;
    for (const e of events) window.addEventListener(e, used, { passive: true });
    const back = () => {
      used();
      step();
    };
    document.addEventListener("visibilitychange", back);
    const id = window.setInterval(step, 1_000);
    return () => {
      controller.abort();
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", back);
      for (const e of events) window.removeEventListener(e, used);
    };
  }, [on, url, router]);

  const Icon = on ? Pause : Play;
  return (
    <>
      <button
        type="button"
        onClick={() => {
          resumed.current = true;
          setOn(!on);
        }}
        title={t(on ? "livePause" : "liveResume")}
        className={`text-small text-muted-foreground hover:bg-accent hover:text-accent-foreground duration-fast inline-flex min-h-11 items-center gap-2 rounded-full px-3 transition-colors print:hidden ${className}`}
        data-testid="live"
        data-on={on}
      >
        <span
          aria-hidden
          className={`size-2 rounded-full ${on ? "bg-success" : "bg-muted-foreground"}`}
        />
        {t(on ? "live" : "livePaused")}
        <Icon aria-hidden className="size-3.5" />
        <span className="sr-only">{t(on ? "livePause" : "liveResume")}</span>
      </button>
      <span role="status" className="sr-only">
        {summary === first ? "" : summary}
      </span>
    </>
  );
}
