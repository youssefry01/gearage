"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * A list that scrolls sideways: whether it can go on at either side, and how to turn a page. Works in both writing directions
 * (right-to-left pages count scrollLeft down from zero).
 */
export function useScrollEdges<T extends HTMLElement>() {
  const list = useRef<T>(null);
  const [edge, setEdge] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const el = list.current;
    if (!el) return;
    const at = Math.abs(el.scrollLeft);
    setEdge({ start: at < 8, end: at + el.clientWidth > el.scrollWidth - 8 });
  }, []);
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [measure]);

  const page = (direction: 1 | -1) => {
    const el = list.current;
    if (!el) return;
    const toward = getComputedStyle(el).direction === "rtl" ? -direction : direction;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: toward * el.clientWidth, behavior: calm ? "auto" : "smooth" });
  };
  return { list, edge, measure, page };
}
