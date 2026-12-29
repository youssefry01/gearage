"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { endlessRow, type EndlessRow } from "@/components/ui/endless-row";
import { useDragToSlide } from "@/components/ui/use-drag-to-slide";

/** Long enough to see where the picture went. */
const GLIDE_MS = 600;

const mod = (n: number, by: number) => ((n % by) + by) % by;

/**
 * A row of pictures with one in view that goes round without an end: swiped on touch, pulled with a mouse, turned with
 * `turn`, or sent to one with `goTo`. `slides` says what to draw, in document order; `order` is the place of each in the row.
 * Two pictures are drawn twice, because a ring needs a neighbour on both sides.
 */
export function usePictureRow(count: number, start = 0) {
  const total = count === 2 ? 4 : count;
  const list = useRef<HTMLDivElement>(null);
  const ring = useRef<EndlessRow | null>(null);
  const [at, setAt] = useState(start);
  const [first, setFirst] = useState(start > 0 ? mod(start - 1, total) : 0);
  const startAt = useRef(start);

  // Before the first paint, so a row that starts further on does not show its first picture for a moment.
  useLayoutEffect(() => {
    if (!list.current || total < 2) return;
    // Drawn at once, so no frame shows the order changed and the row not yet scrolled along.
    const row = endlessRow(list.current, total, (i) => flushSync(() => setFirst(i)), setAt, {
      start: startAt.current,
      glideMs: GLIDE_MS,
    });
    ring.current = row;
    return () => row.stop();
  }, [total]);

  const index = at % (count || 1);
  const slides = useMemo(
    () =>
      Array.from({ length: total }, (_, i) => ({
        image: i % count,
        current: i === at,
        order: mod(i - first, total),
      })),
    [total, count, at, first],
  );
  return {
    index,
    slides,
    turn: (by: 1 | -1) => ring.current?.step(by),
    goTo: (to: number) => {
      if (to === index) return;
      if (count === 2) ring.current?.step(to > index ? 1 : -1);
      else ring.current?.show(to);
    },
    jump: (to: number) => ring.current?.jump(to),
    row: { ref: list, ...useDragToSlide(ring) },
  };
}
