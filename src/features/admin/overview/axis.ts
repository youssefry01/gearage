/** Round steps for a chart's axis: 0, then three even marks at or above the largest value. */
export function axis(max: number, empty: number, whole = false): number[] {
  if (max <= 0) return [0, empty];
  const rough = max / 3;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const steps = [1, 2, 2.5, 5, 10].map((m) => m * pow).filter((s) => !whole || s % 1 === 0);
  const step = steps.find((s) => s * 3 >= max) ?? (whole ? 1 : 10 * pow);
  return [0, step, step * 2, step * 3];
}
