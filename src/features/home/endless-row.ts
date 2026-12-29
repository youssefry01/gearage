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
 */
export function endlessRow(
  row: HTMLElement,
  count: number,
  onFirst: (slide: number) => void,
  onCurrent: (slide: number) => void,
): EndlessRow {
  const endless = count > 2;
  let first = 0;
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

  function centre() {
    const at = place();
    const whole = Math.round(at);
    if (!endless || whole === 1) return;
    first = mod(first + whole - 1, count);
    onFirst(first);
    go(1 + at - whole, "instant");
  }

  function settle(to: number) {
    // Snapping would pull a half-turned row straight, and jump. It is back when the row rests.
    row.style.scrollSnapType = "none";
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    go(Math.min(Math.max(to, 0), count - 1), calm ? "instant" : "smooth");
    restSoon();
  }

  function step(by: 1 | -1) {
    if (inPlace() && !next) centre();
    const to = Math.round(place()) + by;
    if (to >= 0 && to < count) settle(to);
    else if (endless) next = by;
    else settle(mod(to, count));
  }

  function rest() {
    clearTimeout(quiet);
    if (touched || "dragging" in row.dataset) return;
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
      if (inPlace()) centre();
      touched = true;
    },
    on,
  );
  for (const end of ["touchend", "touchcancel"] as const)
    row.addEventListener(
      end,
      () => {
        touched = false;
        restSoon();
      },
      on,
    );
  // Once the page has settled, there is a slide before the first one too.
  restSoon();

  return {
    step,
    show: (i) => {
      next = null;
      if (inPlace()) centre();
      settle(mod(i - first, count));
    },
    place,
    grab: () => {
      next = null;
      row.style.scrollSnapType = "none";
      centre();
    },
    settle,
    stop: () => {
      clearTimeout(quiet);
      listeners.abort();
    },
  };
}
