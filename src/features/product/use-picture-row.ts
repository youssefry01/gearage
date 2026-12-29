"use client";

import { useRef, useState } from "react";
import { useDragToSlide, type Pullable } from "@/components/ui/use-drag-to-slide";

/** Longer than any turn takes; then snapping is back even if the browser never said that it arrived. */
const ARRIVED_MS = 700;

/**
 * A row of pictures with one in view: swiped on touch (native scroll snapping), pulled with a mouse, or sent to one with
 * `goTo`. It has a first and a last picture and stops there. While it is being sent, the pictures it passes do not count as
 * chosen.
 */
export function usePictureRow(count: number, start = 0) {
  const row = useRef<HTMLDivElement | null>(null);
  const pull = useRef<Pullable | null>(null);
  const target = useRef<number | null>(null);
  const late = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [index, setIndex] = useState(start);

  const inside = (i: number) => Math.min(Math.max(i, 0), count - 1);
  const place = (el: HTMLElement) => Math.abs(el.scrollLeft) / (el.clientWidth || 1);
  const send = (el: HTMLElement, to: number, behavior: ScrollBehavior) => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.current = to;
    setIndex(to);
    // Snapping would jump the rest of the way after a pull. It is back once the picture arrived.
    if (behavior === "smooth") {
      el.style.scrollSnapType = "none";
      clearTimeout(late.current);
      late.current = setTimeout(() => arrive(el), ARRIVED_MS);
    }
    el.scrollTo({
      left: (getComputedStyle(el).direction === "rtl" ? -1 : 1) * to * el.clientWidth,
      behavior: calm ? "instant" : behavior,
    });
  };
  const arrive = (el: HTMLElement) => {
    if ("dragging" in el.dataset) return;
    clearTimeout(late.current);
    target.current = null;
    el.style.removeProperty("scroll-snap-type");
  };

  const goTo = (to: number) => {
    const next = inside(to);
    const el = row.current;
    if (!el || next === index) return;
    // One step slides; a jump over others would only blur past them.
    send(el, next, Math.abs(next - index) === 1 ? "smooth" : "instant");
  };
  const drag = useDragToSlide(pull);

  return {
    index,
    goTo,
    row: {
      ...drag,
      ref: (el: HTMLDivElement | null) => {
        row.current = el;
        pull.current = el && {
          place: () => place(el),
          grab: () => {
            clearTimeout(late.current);
            target.current = null;
            el.style.scrollSnapType = "none";
          },
          settle: (to) => send(el, inside(to), "smooth"),
        };
        if (el && index > 0) send(el, index, "instant");
      },
      onScroll: () => {
        const el = row.current;
        if (!el) return;
        const at = place(el);
        if (target.current === null) setIndex(inside(Math.round(at)));
        else if (Math.abs(at - target.current) < 0.02) arrive(el);
      },
      // A hand on the row takes over.
      onTouchStart: () => {
        const el = row.current;
        if (el) arrive(el);
      },
    },
  };
}
