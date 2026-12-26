/**
 * Sizes this site rounded (round 413; the reviewer's reply 108). From round 203 (4 December 2026), when a line already
 * saved could first be corrected, to round 410 (26 December), the form showed a size in inches to one decimal and saved
 * the shown figure back: 4 mm read 0.2 in, and a Save that only added a note stored 5.1 mm. The collection is a log and
 * keeps the value before, so such a change is known by its own arithmetic: the new value is exactly the old one shown in
 * inches and read back.
 *
 * Read only; nothing is put back unless the grower says so. Only the last change of a size counts: one typed again since
 * is the grower's. A correction after those days could be the same arithmetic by the grower's own hand (4 mm reads 0.16
 * in now, and 0.2 typed over it is 5.1 mm), so later ones are not read.
 */
import { hlcCompare } from './hlc';
import { hlcWall, type Change } from './log';
import { fixed, inToMm, mmToIn } from './units';

/** Round 203's day, and the end of round 410's, by the clock of the device that wrote. */
export const ROUNDED_FROM = Date.UTC(2026, 11, 4), ROUNDED_TO = Date.UTC(2026, 11, 27);
/** What the old form stored for a size left as it showed it. */
export const roundedBack = (mm: number): number => Math.round(inToMm(Number(fixed(mmToIn(mm), 1))) * 10) / 10;
/** Whether a stored size could be such a figure at all: a whole number of tenths of an inch. Only these lines' logs are read. */
export const couldBeRounded = (mm: unknown): mm is number => typeof mm === 'number' && Number.isFinite(mm) && roundedBack(mm) === mm;

export interface Rounded { key: string; from: number; to: number }
/** The sizes of one log line (`keys`: those kept in millimetres) that our rounding changed and nothing has changed since. */
export function roundedIn(changes: readonly Change[], keys: ReadonlySet<string>, skip: ReadonlySet<string> = new Set()): Rounded[] {
  const seen = changes.filter((c) => c.field === 'measures' && !skip.has(c.t)).sort((a, b) => hlcCompare(a.t, b.t));
  const at = (c: Change | undefined, k: string): number | null => { const v = (c?.value as Record<string, unknown> | null | undefined)?.[k]; return typeof v === 'number' ? v : null; };
  const out: Rounded[] = [];
  for (const key of keys) {
    let i = seen.length - 1;
    const to = at(seen[i], key);
    if (to === null) continue;
    while (i > 0 && at(seen[i - 1], key) === to) i--; // back to the change that wrote it
    const from = i > 0 ? at(seen[i - 1], key) : null;
    const wall = hlcWall(seen[i].t);
    if (from !== null && roundedBack(from) === to && wall >= ROUNDED_FROM && wall < ROUNDED_TO) out.push({ key, from, to });
  }
  return out;
}
