/**
 * Reads a quantity somebody typed. More than `max` becomes `max` (and says so); nothing, zero or something that is not a
 * number is null, so the field goes back to what it was.
 */
export function readQuantity(
  typed: string,
  max: number,
): { quantity: number; capped: boolean } | null {
  if (!/^\d+$/.test(typed)) return null;
  const asked = Number(typed);
  if (asked < 1 || max < 1) return null;
  return { quantity: Math.min(asked, max), capped: asked > max };
}
