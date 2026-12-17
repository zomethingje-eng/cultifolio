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

/**
 * Step 3 (the reviewer's reply 16, part 1): a pattern has a kind, how it is tested against the wording, lower-cased and
 * trimmed:
 *   holds   the wording holds the text anywhere; parts joined by " + " must all be held by that same wording
 *   whole   the whole wording is the text
 *   begins  the wording begins with the text
 *   date    the whole wording is digits, a slash, digits, a slash, digits ("1/1/2018"); the pattern column says so
 */
export type Kind = 'holds' | 'whole' | 'begins' | 'date';
export const KINDS: readonly Kind[] = ['holds', 'whole', 'begins', 'date'];
export const DATE_PATTERN = 'digits/digits/digits';
export interface Pattern { kind: Kind; parts: readonly string[] }
export interface WithheldTable { rounded: readonly Pattern[]; notPlace: readonly Pattern[] }
/** 1 rounded by a pattern, 2 not about the place, 3 in neither list (rounded). */
export type WithheldClass = 1 | 2 | 3;

const DATE = /^\d+\/\d+\/\d+$/;
export function matches(w: string, p: Pattern): boolean {
  switch (p.kind) {
    case 'holds': return p.parts.every((part) => w.includes(part));
    case 'whole': return w === p.parts[0];
    case 'begins': return w.startsWith(p.parts[0]);
    case 'date': return DATE.test(w);
  }
}

/** The pattern that decides a wording, and its class: the first rounded one, else the first kept one, else none (class 3). */
export function withheldMatch(table: WithheldTable, value: string | undefined): { cls: WithheldClass; at?: number } {
  if (value === undefined) return { cls: 3 };
  const w = value.trim().toLowerCase();
  let i = table.rounded.findIndex((p) => matches(w, p));
  if (i >= 0) return { cls: 1, at: i };
  i = table.notPlace.findIndex((p) => matches(w, p));
  if (i >= 0) return { cls: 2, at: table.rounded.length + i };
  return { cls: 3 };
}

export function withheldClass(table: WithheldTable, value: string | undefined): WithheldClass {
  return withheldMatch(table, value).cls;
}

/**
 * The table file, read as UTF-8: a line `rounded` or `not the place`, a tab, the kind, a tab, the pattern, a tab, why, a
 * tab, its rows on the day; `#` lines are notes. Refused: another class or kind, an empty pattern or reason, a pattern not
 * in lower case (the wordings are matched lower-cased, so one in capitals could never match), parts with any kind but
 * holds, a date line whose pattern is not "digits/digits/digits".
 */
export function loadWithheldTable(file: string): WithheldTable {
  const rounded: Pattern[] = [], notPlace: Pattern[] = [];
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line.trim() || line.startsWith('#')) continue;
    const [cls, kind, pattern, reason] = line.split('\t');
    if (!KINDS.includes(kind as Kind)) throw new Error(`${file}: "${kind}" is not a kind (${KINDS.join(', ')})`);
    if (!pattern?.trim() || !reason?.trim()) throw new Error(`${file}: "${line.slice(0, 60)}" has no pattern or no reason`);
    if (pattern !== pattern.toLowerCase()) throw new Error(`${file}: "${pattern}" is not in lower case`);
    if (pattern !== pattern.trim()) throw new Error(`${file}: "${pattern}" has spaces at an end`);
    const parts = kind === 'holds' ? pattern.split(' + ').map((x) => x.trim()) : [pattern];
    if (parts.some((x) => !x)) throw new Error(`${file}: "${pattern}" has an empty part`);
    if (kind !== 'holds' && pattern.includes(' + ')) throw new Error(`${file}: "${pattern}": only a "holds" pattern has parts`);
    if (kind === 'date' && pattern !== DATE_PATTERN) throw new Error(`${file}: a date line's pattern is "${DATE_PATTERN}"`);
    const p: Pattern = { kind: kind as Kind, parts };
    if (cls === 'rounded') rounded.push(p);
    else if (cls === 'not the place') notPlace.push(p);
    else throw new Error(`${file}: "${cls}" is neither "rounded" nor "not the place"`);
  }
  return { rounded, notPlace };
}
