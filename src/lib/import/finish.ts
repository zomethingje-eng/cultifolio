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
/** A watering or a repotting of a plant: `gone`, taken off; `moved`, its day changed after it was written (`collection.linesOf`). */
export type Line = { t: string; d: string; note?: string | null; gone?: boolean; moved?: boolean };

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

/** A dated line a sheet gives that is later than the plant's last of its kind; `held` is that last one's day, null where it has none. */
export interface LaterLine { line: Omit<PlantEvent, 'id'>; held: string | null }
/**
 * The waterings and repottings a line gives that are later than the plant's own (round 430; an outside review of 27
 * December 2026): a sheet kept up to date and imported again was told "already the same". Never an earlier day or the
 * same, and never one the grower took off. `corrected`: the grower changed the day of the line a sheet wrote, and the
 * sheet's may be the day they put right, so it is said and not offered.
 */
export function laterOf(r: ImportRow, a: Accession, lines: readonly Line[]): { lines: LaterLine[]; corrected: boolean } {
  const out: LaterLine[] = [];
  let corrected = false;
  for (const line of datedLines(r, a.id)) {
    const of = lines.filter((x) => x.t === line.t), sheets = (x: Line) => SHEET_LINE.test(x.note ?? '');
    const held = of.filter((x) => !x.gone).reduce<string | null>((m, x) => (m === null || x.d > m ? x.d : m), null);
    if ((held !== null && held >= line.d) || of.some((x) => x.gone && x.d === line.d && sheets(x))) continue;
    if (of.some((x) => x.moved && sheets(x))) { corrected = true; continue; }
    out.push({ line, held });
  }
  return { lines: out, corrected };
}
/** "a later watering for 3 plants and a later repotting for 1 plant". */
export function laterWords(all: ReadonlyArray<{ lines: LaterLine[] }>): string {
  const n = (t: string) => all.filter((x) => x.lines.some((l) => l.line.t === t)).length;
  return ([['watering', n('water')], ['repotting', n('repot')]] as const).filter(([, k]) => k).map(([w, k]) => `a later ${w} for ${k === 1 ? '1 plant' : `${k} plants`}`).join(' and ');
}

/** Whether a line left out answers to plants no import added: they were typed in here, and the grower said the line is them (round 457; an outside review: they were said to be "imported before"). */
export const typedHere = (plants: ReadonlyArray<Pick<Accession, 'importKey'>>): boolean => plants.length > 0 && plants.every((a) => !a.importKey);
/** Why lines of the sheet are left out: `n` of them in all, `typed` of those plants the grower had without an import. */
export function doneSaid(n: number, typed: number, removed = false): string {
  const k = n - typed, own = !typed ? '' : typed === 1 ? `one ${k ? 'more ' : 'line '}is a plant you have already` : `${typed} ${k ? 'more ' : 'lines '}are plants you have already`;
  const came = !k ? '' : `${k === 1 ? 'One line was' : `${k} lines were`} imported before (every plant ${k === 1 ? 'it makes is' : 'they make is'} here${removed ? ', or was removed here' : ''})`;
  const said = came && own ? `${came}, and ${own}` : came || own[0].toUpperCase() + own.slice(1);
  return `${said}, so ${n === 1 ? 'it is' : 'they are'} left out.`;
}

/** Of the lines imported before, those that import made (`keys`, its plants' import keys), with their plants here. */
export function landedOf(done: ImportRow[], keys: ReadonlySet<string>, plants: (r: ImportRow) => Accession[]): Landed[] {
  return done.filter((r) => [...(r.importKeys ?? []), ...(r.matchedKeys ?? [])].some((k) => keys.has(k))).map((r) => ({ r, plants: plants(r) }));
}
