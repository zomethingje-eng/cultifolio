/**
 * The rest of an import whose page was closed (round 423; the fourth outside reviews of 26 December 2026). The sheet's
 * last waterings, repottings and mother plants are written after its plants, so a page closed part way left them off the
 * plants already in; the same sheet opened again added only the plants still missing, and My plants then said nothing.
 * Here is what such a plant is still owed by its line, asked of the plant and never of a count.
 */
import { SHEET_LINE } from '$lib/db/sheet-line';
import type { Accession, PlantEvent } from '$lib/db/types';
import type { ImportRow } from './plan';

/** A line of the sheet imported before the page closed, with the plants it made. */
export interface Landed { r: ImportRow; plants: Accession[] }
type Line = { t: string; d: string; note?: string | null };

/** The dated lines a line gives each of its plants, in the words every import writes them. `lastWatered` is the form's, for a line that gives none. */
export function datedLines(r: ImportRow, acc: string, lastWatered: string | null = null): Array<Omit<PlantEvent, 'id'>> {
  const out: Array<Omit<PlantEvent, 'id'>> = [];
  if (r.watered) out.push({ acc, d: r.watered, t: 'water', note: 'as given in the imported sheet' });
  else if (lastWatered) out.push({ acc, d: lastWatered, t: 'water', note: 'as given when the plant was imported' });
  if (r.repotted) out.push({ acc, d: r.repotted, t: 'repot', note: r.pot ? `into ${r.pot}, as given in the imported sheet` : 'as given in the imported sheet' });
  return out;
}

/**
 * What this plant lacks of what its line gives. `lines` are its waterings and repottings, those taken off among them: one
 * of that day, or one an import wrote (its day corrected since, or the line removed), means nothing is owed, so no line
 * is written twice and none the grower took off comes back.
 */
export function owedTo(r: ImportRow, a: Accession, lines: readonly Line[], lastWatered: string | null = null): { lines: Array<Omit<PlantEvent, 'id'>>; mother: boolean } {
  return {
    lines: datedLines(r, a.id, lastWatered).filter((e) => !lines.some((x) => x.t === e.t && (x.d === e.d || SHEET_LINE.test(x.note ?? '')))),
    mother: !!r.mother && !a.motherAcc && !/^Taken from: /m.test(a.notes ?? '')
  };
}

/** Of the lines imported before, those that import made (`keys`, its plants' import keys), with their plants here. */
export function landedOf(done: ImportRow[], keys: ReadonlySet<string>, plants: (r: ImportRow) => Accession[]): Landed[] {
  return done.filter((r) => [...(r.importKeys ?? []), ...(r.matchedKeys ?? [])].some((k) => keys.has(k))).map((r) => ({ r, plants: plants(r) }));
}
