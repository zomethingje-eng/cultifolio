/**
 * A chart axis in the reader's unit (round 182, the review hand-off's 68.16): the step is 1, 2 or 5 times a power of ten,
 * chosen from the range as the reader reads it, with at most six ticks. A monsoon month (Ceropegia sahyadrica's 1,679 mm)
 * drew eighteen rain ticks at a fixed 100 mm, touching each other; in inches the ticks were converted millimetre steps
 * ("0.0 3.9 7.9 11.8"), in °F converted Celsius steps ("18, 21, 25, 28").
 */
export const MAX_TICKS = 6;

/** The smallest 1, 2 or 5 times a power of ten that covers `span` in at most `max - 1` steps. */
export function niceAxisStep(span: number, max = MAX_TICKS): number {
  if (!(span > 0)) return 1;
  const raw = span / (max - 1);
  const p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((m) => m * p).find((step) => step >= raw - 1e-12) ?? 10 * p;
}

export interface Axis { lo: number; hi: number; ticks: number[]; step: number }

/**
 * The axis over `vals` (already in the reader's unit): its ends on whole steps, `zero` taking it down to 0. Steps are
 * widened until the ticks number at most `max`, since rounding both ends out can add one.
 */
export function niceAxis(vals: number[], zero = false, max = MAX_TICKS, minStep = 0): Axis {
  const ok = vals.filter((v) => Number.isFinite(v));
  let lo0 = ok.length ? Math.min(...ok) : 0, hi0 = ok.length ? Math.max(...ok) : 1;
  if (zero) lo0 = Math.min(0, lo0);
  if (hi0 === lo0) hi0 = lo0 + 1;
  let step = Math.max(niceAxisStep(hi0 - lo0, max), minStep);
  for (;;) {
    const lo = Math.floor(lo0 / step + 1e-9) * step, hi = Math.ceil(hi0 / step - 1e-9) * step;
    const n = Math.round((hi - lo) / step) + 1;
    if (n <= max) {
      const d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
      const ticks = Array.from({ length: n }, (_, i) => Number((lo + i * step).toFixed(d)));
      return { lo, hi: hi === lo ? lo + step : hi, ticks, step };
    }
    step = niceAxisStep(step * 1.01, 2); // the next 1, 2 or 5 step up
  }
}

/** A tick's words: as many decimals as its step needs, and the true minus. */
export function tickText(t: number, step: number): string {
  const d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  return t.toFixed(d).replace(/^-/, '−');
}
