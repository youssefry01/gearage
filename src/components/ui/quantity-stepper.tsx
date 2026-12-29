"use client";

import { Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { toWesternDigits } from "@/domain/auth";
import { readQuantity } from "@/domain/quantity-input";

const button =
  "text-muted-foreground hover:bg-accent hover:text-accent-foreground duration-fast inline-flex shrink-0 items-center justify-center rounded-full transition-colors aria-disabled:opacity-40";

/**
 * Minus, a number, plus. The number can also be typed, which is quicker for larger amounts; it counts once the field is left
 * or Enter is pressed, and more than `max` becomes `max` with a note. `settleMs` waits until the presses stop before
 * `onChange` runs, for a cart that is saved on a server; the number shown is always the latest one.
 */
export function QuantityStepper({
  value,
  max,
  onChange,
  title,
  label,
  id,
  settleMs = 0,
  size = "md",
  className = "",
}: {
  value: number;
  max: number;
  /** Resolve to `false` when it was not saved, so the field goes back. */
  onChange: (quantity: number) => void | Promise<boolean>;
  /** The product, for the names of the buttons. */
  title: string;
  /** Accessible name of the field; leave it out when a <label> points at `id`. */
  label?: string;
  id?: string;
  settleMs?: number;
  /** `sm` only where a mouse is certain (the cart preview). */
  size?: "md" | "sm";
  className?: string;
}) {
  const t = useTranslations("Quantity");
  const box = size === "sm" ? "size-8" : "size-11 pointer-coarse:min-w-11";
  const [typed, setTyped] = useState<string | null>(null);
  const [wanted, setWanted] = useState<number | null>(null);
  const [capped, setCapped] = useState(false);
  /** The latest press is still waiting or being saved. */
  const [unsaved, setUnsaved] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const waiting = useRef<(() => void) | null>(null);
  const latest = useRef(value);
  const saves = useRef(0);
  const current = Math.min(wanted ?? value, max);

  // The answer arrived: show it, unless there is a newer press (adjusted during render, not in an effect).
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    if (!unsaved) setWanted(null);
  }
  useEffect(() => {
    latest.current = value;
  }, [value]);

  // Leaving the page in the middle of a press still saves it.
  useEffect(() => () => waiting.current?.(), []);

  const set = (quantity: number, at = settleMs) => {
    setTyped(null);
    clearTimeout(timer.current);
    waiting.current = null;
    if (quantity === value && wanted === null) return;
    setWanted(quantity);
    setUnsaved(true);
    const save = async () => {
      clearTimeout(timer.current);
      waiting.current = null;
      const own = ++saves.current;
      const saved = await onChange(quantity);
      // A newer press keeps its own number, whatever this answer said.
      if (own !== saves.current || waiting.current) return;
      setUnsaved(false);
      // It arrived already, or was refused; otherwise the new value clears it when it comes.
      if (saved === false || latest.current === quantity) setWanted(null);
    };
    if (at === 0) void save();
    else {
      waiting.current = () => void save();
      timer.current = setTimeout(() => waiting.current?.(), at);
    }
  };
  const step = (by: 1 | -1) => {
    const from = typed === null ? current : (readQuantity(typed, max)?.quantity ?? current);
    const next = from + by;
    setCapped(next > max);
    if (next >= 1 && next <= max) set(next);
    else setTyped(null);
  };
  const finishTyping = () => {
    if (typed === null) return;
    const read = readQuantity(typed, max);
    setCapped(read?.capped ?? false);
    if (read) set(read.quantity, 0);
    else setTyped(null);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      step(e.key === "ArrowUp" ? 1 : -1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      finishTyping();
    } else if (e.key === "Escape" && typed !== null) {
      e.stopPropagation();
      setTyped(null);
    }
  };
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    waiting.current?.();
    setCapped(false);
  };

  return (
    <div
      onBlur={onBlur}
      data-testid="quantity"
      className={`border-input bg-background text-foreground relative inline-flex items-center justify-between rounded-full border ${className}`}
    >
      <button
        type="button"
        onClick={() => step(-1)}
        aria-label={t("less", { title })}
        // Not `disabled`: that would drop the keyboard focus at the last press.
        aria-disabled={current <= 1}
        className={`${button} ${box}`}
      >
        <Minus aria-hidden className="size-4" />
      </button>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        dir="ltr"
        role="spinbutton"
        aria-label={label}
        aria-valuenow={current}
        aria-valuemin={1}
        aria-valuemax={max}
        value={typed ?? String(current)}
        onFocus={(e) => e.target.select()}
        onClick={(e) => typed === null && e.currentTarget.select()}
        onChange={(e) =>
          setTyped(
            toWesternDigits(e.target.value)
              .replace(/[^0-9]/g, "")
              .slice(0, 3),
          )
        }
        onBlur={finishTyping}
        onKeyDown={onKeyDown}
        className={`${box} min-w-7 flex-1 rounded-full bg-transparent text-center font-medium tabular-nums -outline-offset-2`}
      />
      <button
        type="button"
        onClick={() => step(1)}
        aria-label={t("more", { title })}
        aria-disabled={current >= max}
        className={`${button} ${box}`}
      >
        <Plus aria-hidden className="size-4" />
      </button>
      <span
        role="status"
        className={
          capped
            ? "border-border bg-popover text-popover-foreground rounded-control text-small absolute inset-x-0 bottom-full z-20 mb-2 border px-3 py-2 text-center shadow-xl"
            : "sr-only"
        }
      >
        {capped ? t("max", { max }) : ""}
      </span>
    </div>
  );
}
