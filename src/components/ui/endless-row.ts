/** Scrolling has stopped when it has been quiet this long. Browsers with `scrollend` say so themselves, sooner. */
const QUIET_MS = 140;
/** Closer than this, as a share of the width, a slide counts as in place. */
const IN_PLACE = 0.02;

const mod = (n: number, by: number) => ((n % by) + by) % by;

export type EndlessRow = {
  /** One slide on or back. Pressed again while the row still turns, it takes its turn afterwards. */
  step: (by: 1 | -1) => void;
  /** To slide `i`. */
  show: (i: number) => void;
  /** At slide `i` at once, for when nobody sees the way there. */
  jump: (i: number) => void;
  /** Where the row is, in slides from its start; it sits between two while it moves. */
  place: () => number;
  /** Takes the row out of its own hands, wherever it is, with a slide on both sides to pull to. */
  grab: () => void;
  /** To the slide standing at `place`. */
  settle: (place: number) => void;
  stop: () => void;
};

/**
 * Turns a scroll-snapped row, one slide per view, into a ring. Whenever it rests, the slides trade places so that the current
 * one has a neighbour on both sides, and the row scrolls along by the same amount: nothing moves on screen, and there is
 * always somewhere to go. `onFirst` says which slide now stands first and must change the order before it returns. With two
 * slides there is no ring: past the end it goes back to the start.
 *
 * `start` is the slide in view at first; the caller draws the row with the slide before it standing first. With `glideMs` a
 * turn takes that long instead of the browser's own short one, goes to a chosen slide without crossing the end, and only
 * the slide it ends at counts as current.
 */
export function endlessRow(
  row: HTMLElement,
  count: number,
  onFirst: (slide: number) => void,
  onCurrent: (slide: number) => void,
  { start = 0, glideMs = 0 }: { start?: number; glideMs?: number } = {},
): EndlessRow {
  const endless = count > 2;
  let first = start > 0 ? mod(start - 1, count) : 0;
  /** Where a glide is going, and its next frame. */
  let glide: { to: number; frame: number } | null = null;
  let touched = false;
  let next: 1 | -1 | null = null;
  let quiet: ReturnType<typeof setTimeout> | undefined;

  const width = () => row.getBoundingClientRect().width || 1;
  // Right-to-left pages count scrollLeft down from zero.
  const place = () => Math.abs(row.scrollLeft) / width();
  const inPlace = () => Math.abs(place() - Math.round(place())) <= IN_PLACE;
  const go = (to: number, behavior: ScrollBehavior) =>
    row.scrollTo({
      left: (getComputedStyle(row).direction === "rtl" ? -1 : 1) * to * width(),
      behavior,
    });

  function halt() {
    if (glide) cancelAnimationFrame(glide.frame);
    glide = null;
  }

  function glideTo(to: number) {
    halt();
    const from = place();
    onCurrent(mod(first + to, count));
    let began: number | undefined;
    const frame = (now: number) => {
      began ??= now;
      const t = Math.min((now - began) / glideMs, 1);
      // Fast at first, as the hand that threw it, then slower and slower.
      go(from + (to - from) * (1 - (1 - t) ** 3), "instant");
      if (t < 1) glide = { to, frame: requestAnimationFrame(frame) };
      else {
        glide = null;
        restSoon();
      }
    };
    glide = { to, frame: requestAnimationFrame(frame) };
  }

  /** Lets the current slide, or whatever is in view of two, stand at place `to` of the row. */
  function centre(to = 1) {
    const at = place();
    const whole = Math.round(at);
    if (!endless || whole === to) return;
    first = mod(first + whole - to, count);
    onFirst(first);
    go(to + at - whole, "instant");
  }

  function settle(to: number) {
    // Snapping would pull a half-turned row straight, and jump. It is back when the row rests.
    row.style.scrollSnapType = "none";
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const there = Math.min(Math.max(to, 0), count - 1);
    if (glideMs && !calm) {
      glideTo(there);
      return;
    }
    go(there, calm ? "instant" : "smooth");
    restSoon();
  }

  function step(by: 1 | -1) {
    if (inPlace() && !next && !glide) centre();
    const to = (glide?.to ?? Math.round(place())) + by;
    if (to >= 0 && to < count) settle(to);
    else if (endless) next = by;
    else settle(mod(to, count));
  }

  function rest() {
    clearTimeout(quiet);
    if (touched || glide || "dragging" in row.dataset) return;
    if (!inPlace()) {
      settle(Math.round(place()));
      return;
    }
    centre();
    row.style.removeProperty("scroll-snap-type");
    const by = next;
    next = null;
    if (by) step(by);
  }
  function restSoon() {
    clearTimeout(quiet);
    quiet = setTimeout(rest, QUIET_MS);
  }

  const listeners = new AbortController();
  const on = { signal: listeners.signal, passive: true };
  row.addEventListener(
    "scroll",
    () => {
      if (glide) return;
      onCurrent(mod(first + Math.round(place()), count));
      restSoon();
    },
    on,
  );
  // An interrupted turn ends too, halfway; only the end of a finished one is a rest.
  row.addEventListener("scrollend", () => inPlace() && rest(), on);
  // Moving the row under a finger would tear it away; it waits until the finger is lifted.
  row.addEventListener(
    "touchstart",
    () => {
      halt();
      if (inPlace()) centre();
      touched = true;
    },
    on,
  );
  // So does a trackpad that pushes sideways.
  row.addEventListener("wheel", (e) => Math.abs(e.deltaX) > Math.abs(e.deltaY) && halt(), on);
  for (const end of ["touchend", "touchcancel"] as const)
    row.addEventListener(
      end,
      () => {
        touched = false;
        restSoon();
      },
      on,
    );
  if (start > 0) go(endless ? 1 : start, "instant");
  // Once the page has settled, there is a slide before the first one too.
  restSoon();

  return {
    step,
    show: (i) => {
      next = null;
      if (inPlace() && !glide) centre(glideMs ? mod(first + Math.round(place()), count) : 1);
      settle(mod(i - first, count));
    },
    jump: (i) => {
      next = null;
      halt();
      if (endless) onFirst((first = mod(i - 1, count)));
      go(endless ? 1 : i, "instant");
      onCurrent(i);
    },
    place,
    grab: () => {
      next = null;
      halt();
      row.style.scrollSnapType = "none";
      centre();
    },
    settle,
    stop: () => {
      halt();
      clearTimeout(quiet);
      listeners.abort();
    },
  };
}
