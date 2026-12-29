"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { Children, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { endlessRow, type EndlessRow } from "@/components/ui/endless-row";
import { useDragToSlide } from "@/components/ui/use-drag-to-slide";

const control =
  "hover:bg-accent text-muted-foreground hover:text-foreground duration-fast inline-flex size-11 items-center justify-center rounded-full transition-colors";

const SLIDE_MS = 5_500;
const CALM = "(prefers-reduced-motion: reduce)";

const subscribeCalm = (changed: () => void) => {
  const query = window.matchMedia(CALM);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};

/**
 * The moving panel at the top of the home page (WAI-ARIA carousel pattern). It is a scroll-snapped list, so it swipes on
 * touch, can be pulled with a mouse, works before the script runs and in right-to-left pages. It goes round without an end. It moves by itself every five and a half seconds, but never
 * while someone points at it, is inside it with the keyboard, has paused it, or asked for less motion.
 */
export function Slider({ label, children }: { label: string; children: ReactNode }) {
  const t = useTranslations("Home");
  const slides = Children.toArray(children);
  const count = slides.length;
  const list = useRef<HTMLDivElement>(null);
  const row = useRef<EndlessRow | null>(null);
  const [index, setIndex] = useState(0);
  /** The slide standing first in the row. Only `order` changes: the document keeps the slides as written. */
  const [first, setFirst] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const calm = useSyncExternalStore(
    subscribeCalm,
    () => window.matchMedia(CALM).matches,
    () => true,
  );
  const running = !paused && !held && !calm && count > 1;

  useEffect(() => {
    if (!list.current || count < 2) return;
    // Drawn at once, so no frame shows the order changed and the row not yet scrolled along.
    const ring = endlessRow(list.current, count, (i) => flushSync(() => setFirst(i)), setIndex);
    row.current = ring;
    return () => ring.stop();
  }, [count]);

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      if (document.visibilityState === "visible") row.current?.step(1);
    }, SLIDE_MS);
    return () => clearTimeout(timer);
  }, [running, index]);

  const drag = useDragToSlide(row);
  return (
    <section
      aria-label={label}
      aria-roledescription={t("slider")}
      data-testid="home-slider"
      className="flex flex-col gap-1"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div
        ref={list}
        {...drag}
        // `relative` keeps the screen-reader texts inside: they are positioned, and would widen a right-to-left page.
        className="rounded-panel ring-border relative flex cursor-grab snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto overscroll-x-contain ring-1 data-dragging:cursor-grabbing data-dragging:select-none data-dragging:*:pointer-events-none sm:rounded-3xl [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((slide, i) => (
          <div
            key={i}
            role="group"
            inert={i !== index}
            style={{ order: (i - first + count) % count }}
            aria-roledescription={t("slide")}
            aria-label={t("slideOf", { number: i + 1, total: count })}
            className="w-full shrink-0 snap-start snap-always"
          >
            {slide}
          </div>
        ))}
      </div>
      {count > 1 ? (
        <div className="flex items-center justify-between">
          <div className="-ms-2 flex items-center">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => row.current?.show(i)}
                aria-label={t("slideShow", { number: i + 1 })}
                aria-current={i === index ? "true" : undefined}
                className="group text-input hover:text-foreground inline-flex size-11 items-center justify-center"
              >
                <span
                  className={`duration-base h-1 overflow-hidden rounded-full transition-[width] ${i === index ? "bg-input w-9" : "w-4 bg-current"}`}
                >
                  {i === index ? (
                    <span
                      key={`${index}-${running}`}
                      style={running ? { animationDuration: `${SLIDE_MS}ms` } : undefined}
                      className={`bg-brand block h-full origin-left rtl:origin-right ${running ? "animate-slide-progress" : ""}`}
                    />
                  ) : null}
                </span>
              </button>
            ))}
          </div>
          <div className="-me-2 flex items-center">
            {calm ? null : (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={t(paused ? "slidePlay" : "slidePause")}
                className={control}
              >
                {paused ? (
                  <Play aria-hidden className="size-4" />
                ) : (
                  <Pause aria-hidden className="size-4" />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => row.current?.step(-1)}
              aria-label={t("slideBack")}
              className={control}
            >
              <ChevronLeft aria-hidden className="size-5 rtl:-scale-x-100" />
            </button>
            <button
              type="button"
              onClick={() => row.current?.step(1)}
              aria-label={t("slideNext")}
              className={control}
            >
              <ChevronRight aria-hidden className="size-5 rtl:-scale-x-100" />
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
