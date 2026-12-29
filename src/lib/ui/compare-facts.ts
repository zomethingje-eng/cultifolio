/**
 * Compare's rows and chart added in round 396 (the outside review's C 29): how high each plant's habitat stands, how many
 * records its climate is read from, and the rain by month on one scale. Each figure is the species page's own, read from
 * its record as the page reads it (`sixAnswers`), never worked out again here.
 */
import type { Dossier } from '$dossier/schema';
import { fewRecords, wildSpots } from '$core/few-records';
import { rainN, type Units } from '$core/units';
import { sixPropsOf } from './ref/six-props';
import { sixAnswers } from './ref/six-answers';

type D = Parameters<typeof sixPropsOf>[0] & Pick<Dossier, 'climate'>;
export type Fact = { v: string; note: string } | null;

const n = (x: number) => x.toLocaleString('en-GB');
export const metres = (m: number, u: Units): string => (u === 'us' ? `${n(Math.round(m * 3.28084))}\u00a0ft` : `${n(m)}\u00a0m`).replace(/^-/, '\u2212');

/** The middle height of the cells read, with its spread; an older record holds the typical cell's height alone, and says so. */
export function heightFact(d: D, u: Units): Fact {
  const six = sixPropsOf(d);
  const g = six ? sixAnswers(six)?.ground : null;
  if (g?.range) return { v: metres(g.range.p50, u), note: `the middle of ${n(g.range.cells)} grid cell${g.range.cells === 1 ? '' : 's'}; most lie from ${metres(g.range.p10, u)} to ${metres(g.range.p90, u)}` };
  return g?.m != null ? { v: metres(g.m, u), note: 'at the typical spot alone' } : null;
}

/** How many records the habitat climate is read from, and in how many grid cells; under the page's line for few records it says so. */
export function recordsFact(d: D, planted = false): Fact {
  const c = d.climate;
  if (c.status !== 'ok' || typeof c.records !== 'number' || typeof c.cells !== 'number') return null;
  const where = `${n(c.cells)} ${c.coarse ? 'area' : 'grid cell'}${c.cells === 1 ? '' : 's'}`;
  return { v: `from ${wildSpots(c.records, planted)}`, note: `in ${where}${c.coarse ? `, placed only to within ${c.coarse.km}\u00a0km` : ''}${fewRecords(c) ? ' · few spots' : ''}${planted ? ' · some may be of planted ones' : ''}` };
}

/** The rain chart's lines across, in millimetres, each a round figure in the reader's units; the last is at or over the wettest month. */
export function rainTicks(maxMm: number, u: Units): Array<{ mm: number; t: string }> {
  const per = u === 'us' ? 25.4 : 1;
  const max = Math.max(maxMm / per, u === 'us' ? 0.4 : 10);
  const steps = u === 'us' ? [0.1, 0.2, 0.5, 1, 2, 4, 5, 10, 20] : [5, 10, 20, 25, 50, 100, 200, 250, 500];
  const step = steps.find((s) => max / s <= 4) ?? steps[steps.length - 1];
  const top = Math.ceil(max / step - 1e-9);
  return Array.from({ length: top + 1 }, (_, i) => ({ mm: i * step * per, t: i ? (u === 'us' ? String(+(i * step).toFixed(1)) : rainN(i * step, u)) : '0' }));
}
