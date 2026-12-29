"use client";

import { useRef, type MouseEvent, type PointerEvent, type RefObject } from "react";

/** Less than this is a click with an unsteady hand. */
const DRAG_FROM_PX = 6;
/** Pulled this far, as a share of the width, it goes on to the next slide; less and it springs back. */
const TURN_AT = 0.12;

export type Pullable = {
  /** Where the row is, in slides from its start; it sits between two while it moves. */
  place: () => number;
  /** Stops it wherever it is and lets the hand move it. */
  grab: () => void;
  /** On to the slide standing at `place`, or the nearest there is. */
  settle: (place: number) => void;
};

/**
 * Grab and pull with a mouse, for a scroll-snapped list with one item per view. Touch, pens and trackpads already scroll it
 * by themselves, so only a mouse is handled. A pull that starts on a link or button does not press it.
 */
export function useDragToSlide(row: RefObject<Pullable | null>) {
  const drag = useRef<{ x: number; left: number; from: number; moved: boolean } | null>(null);
  const swallowClick = useRef(false);

  const finish = (e: PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    const pull = drag.current;
    drag.current = null;
    if (!pull?.moved) return;
    swallowClick.current = true;
    setTimeout(() => (swallowClick.current = false));
    delete el.dataset.dragging;
    const turned = (row.current?.place() ?? 0) - pull.from;
    const by = turned > TURN_AT ? 1 : turned < -TURN_AT ? -1 : 0;
    row.current?.settle(pull.from + by);
  };

  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType !== "mouse" || e.button !== 0 || !row.current) return;
      drag.current = { x: e.clientX, left: 0, from: 0, moved: false };
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const el = e.currentTarget;
      const pull = drag.current;
      if (!pull) return;
      const by = e.clientX - pull.x;
      if (!pull.moved) {
        if (Math.abs(by) < DRAG_FROM_PX) return;
        pull.moved = true;
        // Only now: capturing on the first press would take the click away from links and buttons.
        el.setPointerCapture(e.pointerId);
        el.dataset.dragging = "";
        row.current?.grab();
        pull.left = el.scrollLeft;
        pull.from = Math.round(row.current?.place() ?? 0);
        window.getSelection()?.removeAllRanges();
      }
      el.scrollLeft = pull.left - by;
    },
    onPointerUp: finish,
    onPointerCancel: finish,
    // Leaving before the pull began (it is captured afterwards).
    onPointerLeave: () => {
      if (!drag.current?.moved) drag.current = null;
    },
    onDragStart: (e: MouseEvent) => e.preventDefault(),
    onClickCapture: (e: MouseEvent) => {
      if (!swallowClick.current) return;
      e.preventDefault();
      e.stopPropagation();
    },
  };
}
