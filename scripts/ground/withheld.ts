/**
 * Round 301, step 2: which wordings of `dataGeneralizations` and `informationWithheld` say the coordinates were moved, by
 * the reviewer's table (reply 13, part 1, 17 December), replacing the presence test (a field set means rounded), which was
 * wrong: "Libre acceso" (open access) and TAXREF's note on a name's history withhold no place.
 *
 *   1. ROUNDED if the wording, lower-cased, holds a pattern of the first list. Checked first: a wording that says both
 *      things is rounded.
 *   2. NOT ABOUT THE PLACE if it holds a pattern of the second list: the record is kept.
 *   3. Anything in neither list is rounded: the safe side (a kept record with a moved point puts rock under a place the
 *      plant never grew).
 *
 * A record is kept only if every flag value it carries, in both fields, is of class 2. The table is a file
 * (`scripts/ground/withheld-table.tsv`), printed on the data page as the other tables are. A pattern is lower-case text
 * held anywhere in the wording; parts joined by " + " must all be held by the same wording ("location + withheld": the
 * wording holds "location" and holds "withheld").
 */
import { readFileSync } from 'node:fs';

export type Pattern = readonly string[];
export interface WithheldTable { rounded: readonly Pattern[]; notPlace: readonly Pattern[] }
/** 1 rounded by a pattern, 2 not about the place, 3 in neither list (rounded). */
export type WithheldClass = 1 | 2 | 3;

const holds = (w: string, p: Pattern) => p.every((part) => w.includes(part));

export function withheldClass(table: WithheldTable, value: string | undefined): WithheldClass {
  if (value === undefined) return 3;
  const w = value.trim().toLowerCase();
  if (table.rounded.some((p) => holds(w, p))) return 1;
  if (table.notPlace.some((p) => holds(w, p))) return 2;
  return 3;
}

/**
 * The table file, read as UTF-8: a line `rounded` or `not the place`, a tab, the pattern, a tab, why, a tab, its rows on
 * the day; `#` lines are notes. Refused: another class, an empty pattern or reason, a pattern not in lower case (the
 * wordings are matched lower-cased, so one in capitals could never match).
 */
export function loadWithheldTable(file: string): WithheldTable {
  const rounded: Pattern[] = [], notPlace: Pattern[] = [];
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line.trim() || line.startsWith('#')) continue;
    const [cls, pattern, reason] = line.split('\t');
    if (!pattern?.trim() || !reason?.trim()) throw new Error(`${file}: "${line.slice(0, 60)}" has no pattern or no reason`);
    if (pattern !== pattern.toLowerCase()) throw new Error(`${file}: "${pattern}" is not in lower case`);
    const p = pattern.split(' + ').map((x) => x.trim());
    if (p.some((x) => !x)) throw new Error(`${file}: "${pattern}" has an empty part`);
    if (cls === 'rounded') rounded.push(p);
    else if (cls === 'not the place') notPlace.push(p);
    else throw new Error(`${file}: "${cls}" is neither "rounded" nor "not the place"`);
  }
  return { rounded, notPlace };
}
