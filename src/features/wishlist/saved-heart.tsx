import { Heart } from "lucide-react";

/** What the last press did. `times` starts the movement again when someone presses twice. */
export type HeartTurn = { on: boolean; times: number } | null;

/** The heart answers a press: it fills with a small jump and a ring that fades, or lets go with a dip. Still on page load. */
export function SavedHeart({ saved, turn }: { saved: boolean; turn: HeartTurn }) {
  return (
    <span aria-hidden="true" className="relative inline-flex size-5 shrink-0">
      {turn?.on ? (
        <span
          key={`ring-${turn.times}`}
          data-heart-ring
          className="animate-heart-ring pointer-events-none absolute -inset-1.5 rounded-full border-2 border-current opacity-0"
        />
      ) : null}
      <Heart
        key={turn?.times ?? 0}
        strokeWidth={1.75}
        className={`size-5 ${saved ? "fill-current" : ""} ${turn ? (turn.on ? "animate-heart-on" : "animate-heart-off") : ""}`}
      />
    </span>
  );
}
