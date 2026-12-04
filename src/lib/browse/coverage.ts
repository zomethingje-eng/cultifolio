/**
 * Round 196 (the review hand-off's 72, /about): how much of the reference has a habitat climate and cold figures, and why
 * the rest has none, counted from the browse table the Worker serves, so /about and /about/how say the reference as it
 * stands (rule 5) and never a count typed into the page.
 *
 * A page's habitat climate is one of four states, as the index records it: read (`ok`); none, because no wild record was
 * placed inside a verified native range, or the range could not be verified, or the plant is a cultigen (`none`, each
 * page saying which); refused by a source (`refused`); or not built yet, which includes a page with no GBIF key, whose
 * records were not asked (`pending`). Cold figures are the record low the page shows (`low`); a table written before
 * round eighty-seven carries none, and the count is then null, said as not counted, never as none (rule 2).
 */
import type { Prepared } from './engine';
import { DOORS } from '$dossier/starters';
import { slugify } from '$core/names';

export interface Cover {
  species: number;
  /** With a habitat climate. */
  ok: number;
  /** No habitat climate: no wild record placed in a verified range, a range not verified, or a cultigen. */
  none: number;
  /** No habitat climate: a source refused. */
  refused: number;
  /** No habitat climate yet: not built, or no GBIF key, so its records not asked. */
  pending: number;
  /** With a habitat climate and no record low shown; null where the table carries no record lows (not counted). */
  okNoLow: number | null;
}
export interface FamilyCover extends Cover { family: string; slug: string; door: string }
export interface Coverage { all: Cover; families: FamilyCover[] }

const empty = (): Cover => ({ species: 0, ok: 0, none: 0, refused: 0, pending: 0, okNoLow: 0 });
const KEY = { o: 'ok', n: 'none', r: 'refused', p: 'pending' } as const;

/** The families a grower asks about: the front page's doors' families, in the doors' order (`DOORS`). */
export const ASKED: ReadonlyArray<{ family: string; door: string }> = DOORS.flatMap((d) => d.families.map((family) => ({ family, door: d.label })));

/** The reference's coverage, and each asked family's that the reference holds. */
export function coverageOf(p: Prepared): Coverage {
  const t = p.t;
  const lows = Array.isArray(t.low) && t.low.length === t.n ? t.low : null;
  const all = empty();
  const famOf = new Map(t.families.map((f, i) => [f, i]));
  const per = new Map<number, Cover>();
  for (const a of ASKED) { const i = famOf.get(a.family); if (i !== undefined) per.set(i, empty()); }
  for (let i = 0; i < t.n; i++) {
    const k = KEY[t.climate[i] as keyof typeof KEY];
    const fc = per.get(t.family[i]);
    for (const c of fc ? [all, fc] : [all]) {
      c.species++;
      if (k) c[k]++;
      if (k === 'ok' && lows && lows[i] === null) c.okNoLow!++;
    }
  }
  if (!lows) { all.okNoLow = null; for (const c of per.values()) c.okNoLow = null; }
  const families = ASKED.flatMap((a) => { const c = per.get(famOf.get(a.family) ?? -9); return c ? [{ ...c, family: a.family, slug: slugify(a.family), door: a.door }] : []; });
  return { all, families };
}

/** Whether an answer is a coverage: whole counts, the parts adding to the whole. */
export function isCoverage(x: unknown): x is Coverage {
  const whole = (n: unknown) => typeof n === 'number' && Number.isInteger(n) && n >= 0;
  const cover = (c: unknown): boolean => {
    if (!c || typeof c !== 'object') return false;
    const o = c as Record<string, unknown>;
    if (![o.species, o.ok, o.none, o.refused, o.pending].every(whole)) return false;
    if ((o.ok as number) + (o.none as number) + (o.refused as number) + (o.pending as number) > (o.species as number)) return false;
    return o.okNoLow === null || (whole(o.okNoLow) && (o.okNoLow as number) <= (o.ok as number));
  };
  const o = x as Record<string, unknown> | null;
  return !!o && cover(o.all) && Array.isArray(o.families) && o.families.every((f) => cover(f) && typeof (f as FamilyCover).family === 'string');
}

/** Asks this site for its coverage; null when it does not answer, or the answer is not one. */
export async function liveCoverage(f: typeof fetch = fetch): Promise<Coverage | null> {
  try {
    const r = await f('/api/coverage');
    if (!r.ok) return null;
    const x = await r.json();
    return isCoverage(x) ? x : null;
  } catch {
    return null;
  }
}
