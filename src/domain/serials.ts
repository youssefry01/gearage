/**
 * Serial numbers and warranty periods. Staff write down the serial of each unit they pack; a warranty claim is checked
 * against it, so a part bought elsewhere (or swapped) is noticed.
 */
const SERIAL = /^[A-Z0-9][A-Z0-9./_-]{2,59}$/;

export type SerialProblem = "serial_format" | "serial_repeat" | "serial_too_many";

/** Reads a list typed or scanned one per line (commas work too). Capital letters, because scanners and people differ. */
export function parseSerials(
  text: string,
  units: number,
): { ok: true; serials: string[] } | { ok: false; issue: SerialProblem } {
  const serials = text
    .split(/[\n\r,;]+/)
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
  if (serials.some((s) => !SERIAL.test(s))) return { ok: false, issue: "serial_format" };
  if (new Set(serials).size !== serials.length) return { ok: false, issue: "serial_repeat" };
  if (serials.length > units) return { ok: false, issue: "serial_too_many" };
  return { ok: true, serials };
}

/** The last day of a warranty that starts at delivery, or null without one. 31 January plus one month is 28 February. */
export function warrantyEnd(deliveredAt: Date | null, months: number): Date | null {
  if (!deliveredAt || months <= 0) return null;
  const end = new Date(deliveredAt);
  const day = end.getUTCDate();
  end.setUTCDate(1);
  end.setUTCMonth(end.getUTCMonth() + months);
  const last = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)).getUTCDate();
  end.setUTCDate(Math.min(day, last));
  return end;
}
