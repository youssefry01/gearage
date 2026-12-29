import { Star } from "lucide-react";

/**
 * Decorative stars for a rating (the text next to them is what assistive technology reads, so these are hidden).
 * A grey row sits under a filled row clipped to the rating's share, so 4.3 shows four stars and a bit more; the fill
 * starts on the reading-start side in both directions (logical `start-0`). `w-fit`: in a column the box would stretch to the
 * width of its neighbours, and a share of that shows too many stars.
 */
export function Stars({ value, className = "size-4" }: { value: number; className?: string }) {
  const share = Math.max(0, Math.min(5, value)) * 20;
  const row = (filled: boolean) => (
    <span className="flex gap-0.5">
      {[0, 1, 2, 3, 4].map((i) => (
        <Star
          key={i}
          aria-hidden="true"
          className={`${className} shrink-0 ${filled ? "fill-current" : ""}`}
          strokeWidth={filled ? 1.5 : 1.75}
        />
      ))}
    </span>
  );
  return (
    <span aria-hidden="true" data-testid="stars" className="relative inline-flex w-fit shrink-0">
      <span className="text-input">{row(false)}</span>
      <span
        className="text-star absolute inset-y-0 start-0 overflow-hidden"
        style={{ width: `${share}%` }}
      >
        {row(true)}
      </span>
    </span>
  );
}
