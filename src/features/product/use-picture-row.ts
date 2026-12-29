"use client";

import { useRef, useState } from "react";

/**
 * A row of pictures with one in view: swiped on touch (native scroll snapping), or sent to one with `goTo`. While it is being
 * sent, the pictures it passes do not count as chosen.
 */
export function usePictureRow(count: number, start = 0) {
  const row = useRef<HTMLDivElement | null>(null);
  const target = useRef<number | null>(null);
  const [index, setIndex] = useState(start);

  const place = (el: HTMLElement, i: number, behavior: ScrollBehavior) =>
    el.scrollTo({
      left: (getComputedStyle(el).direction === "rtl" ? -1 : 1) * i * el.clientWidth,
      behavior,
    });
  const goTo = (to: number) => {
    const next = ((to % count) + count) % count;
    const el = row.current;
    // One step slides; a jump over others would only blur past them.
    const near = Math.abs(next - index) === 1;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setIndex(next);
    if (!el || next === index) return;
    target.current = next;
    place(el, next, near && !calm ? "smooth" : "instant");
  };

  return {
    index,
    goTo,
    row: {
      ref: (el: HTMLDivElement | null) => {
        row.current = el;
        if (el && index > 0) place(el, index, "instant");
      },
      onScroll: () => {
        const el = row.current;
        if (!el) return;
        const seen = Math.round(Math.abs(el.scrollLeft) / (el.clientWidth || 1));
        if (target.current === null) setIndex(Math.min(seen, count - 1));
        else if (seen === target.current) target.current = null;
      },
      // A hand on the row takes over.
      onTouchStart: () => {
        target.current = null;
      },
    },
  };
}
