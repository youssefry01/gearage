/** Pages that update by themselves (ADR 0067). Times in milliseconds. */
export const CHECK_EVERY = 30_000;
/** A page never moves while somebody is using it: this long without a key, a touch or the mouse. */
export const QUIET_FOR = 3_000;
/** A tab nobody has touched for this long stops asking until somebody comes back. */
export const REST_AFTER = 30 * 60_000;

export type LiveState = {
  now: number;
  visible: boolean;
  lastCheck: number;
  lastUse: number;
  /** The server said something changed, and the page does not show it yet. */
  changed: boolean;
  /** A window is open or rows are selected. */
  busy: boolean;
};

export function nextStep(s: LiveState): "check" | "refresh" | "wait" {
  if (!s.visible || s.now - s.lastUse > REST_AFTER) return "wait";
  if (s.changed) return !s.busy && s.now - s.lastUse >= QUIET_FOR ? "refresh" : "wait";
  return s.now - s.lastCheck >= CHECK_EVERY ? "check" : "wait";
}
