"use client";

import { useRef, type MouseEvent, type PointerEvent } from "react";

/** Less than this is a click with an unsteady hand. */
const DRAG_FROM_PX = 6;
/** Pulled this far, as a share of the width, it goes on to the next slide; less and it springs back. */
const TURN_AT = 0.12;

/**
 * Grab and pull with a mouse, for a scroll-snapped list with one item per view. Touch, pens and trackpads already scroll it
 * by themselves, so only a mouse is handled. A pull that starts on a link or button does not press it.
 */
export function useDragToSlide(index: number, show: (index: number) => void) {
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
    // Right-to-left pages count scrollLeft down from zero; its size works for both directions.
    const turned = Math.abs(el.scrollLeft) / el.clientWidth - pull.from;
    const last = el.children.length - 1;
    const by = turned > TURN_AT ? 1 : turned < -TURN_AT ? -1 : 0;
    show(Math.min(Math.max(pull.from + by, 0), last));
    // Snapping comes back once it has arrived; earlier, it would jump there.
    const snapAgain = () => {
      clearTimeout(late);
      el.removeEventListener("scrollend", snapAgain);
      if (!drag.current?.moved) el.style.removeProperty("scroll-snap-type");
    };
    const late = setTimeout(snapAgain, 800);
    el.addEventListener("scrollend", snapAgain);
  };

  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      drag.current = { x: e.clientX, left: e.currentTarget.scrollLeft, from: index, moved: false };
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
        el.style.scrollSnapType = "none";
        el.dataset.dragging = "";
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
