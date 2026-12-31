/**
 * What an import will do, worked out before anything is written (round sixty; the grower review's 2): the numbers each
 * plant will get, the places it goes to and the ones that would be made, and what was not read as given. The page shows
 * this as the review list; `commit.ts` then writes exactly it, through the collection's own add functions.
 */
import { PLANT_NUMBER_DIGITS, type NumberingScheme } from '$core/accession';
import type { AccStatus, NameKind, Provenance } from '$lib/db/types';
import { parseName } from '$core/names';
import { yearOf } from '$core/year';
import type { IdentFields } from '$core/identity';
import type { OwnKey } from '$core/own-fields';

export interface ImportRow {
  /** Stable for the review list. */
  key: string;
  /** Where it came from: a line of the paste or a row of the sheet (1-based, the header counted), for "line 12". */
  line: number;
  name: string;
  cultivar: string | null;
  fieldNumber: string | null;
  qty: number;
  /** A number the sheet gave; kept when free. */
  number: string | null;
  /** A place by its path ("Greenhouse › Bench 2"), from a sheet; a paste names one place for all by id instead. */
  placePath: string | null;
  placeId: string | null;
  acquired: string | null;
  source: string | null;
  notes: string | null;
  price: string | null;
  nameKind: NameKind | null;
  parentage: string | null;
  nameAsReceived: string | null;
  provenance: Provenance | null;
  status: AccStatus;
  lot: string | null;
  form: string | null;
  /** The identity and provenance fields the sheet gave, each read (round eighty-seven, t1; $core/identity's readIdentCells). */
  ident?: IdentFields;
  /** The grower's own fields the sheet gave (round 207; $core/own-fields), each as written. */
  own?: Partial<Record<OwnKey, string>>;
  /**
   * The number of the plant this one was taken from, as the sheet gave it, and how (one of `MOTHER_HOW`), from the
   * backup's "taken from" and "taken as" (round eighty-seven, F4). The number is read as a plant's after the plants land:
   * one of this import's, else one already here; a number that names no plant is kept in the notes and said.
   */
  mother?: string | null;
  motherHow?: string | null;
  /** The last watering and repotting the sheet gives for this line's plants, each one dated line, and the pot (round 181; the review hand-off's 75.9). */
  watered?: string | null;
  repotted?: string | null;
  pot?: string | null;
  /**
   * The notes in their parts (round 399), for an update of the plant the line names (`$lib/import/update`): the sheet's own
   * notes cell, the columns no field takes, each as "Column: value", and what was not read, as the notes keep it.
   */
  noteCell?: string | null;
  extraNotes?: string[];
  unread?: string[];
  /** What was not read as given, said on the row. */
  problems: string[];
  drop: boolean;
  /** The year an unread date names ("09/03/2024" left as written is still 2024): the plant is numbered for it, not for this year (round sixty-one; the grower review, 4). */
  numberYear?: number | null;
  /** The date text as the sheet gave it, when it was not read; it is in the notes too. */
  dateText?: string | null;
  /** Its number is held here by a plant of the same name: most likely a line a first, interrupted import already added (round sixty-one; the grower review, 6). */
  already?: boolean;
  /** The import key of each plant this line still makes, in order (`keyLines`): one per plant, so `qty` is its length. */
  importKeys?: string[];
  /**
   * The keys of the same plants without the columns no field takes, when the line has any: stored beside the import key
   * (`importKeyBare`), so a run of the sheet that has lost such a column finds them (round seventy; triage-69 R7, R47-16).
   */
  importKeysBare?: string[];
  /** The name as the sheet gave it, before the review changed it ("Use it", an edit): kept as the name as received when the name filed differs (round sixty-two; the records review, 2). */
  originalName?: string;
  /** Every plant this line makes is here already, by its import key: a first run added it (round sixty-two). */
  done?: boolean;
  /** How many of this line's plants are here already: the line offers only the rest. */
  partDone?: number;
  /** The record id a Cultifolio plants.csv gives in its id column: the same plant, when a live plant here has it. */
  recordId?: string | null;
  /**
   * The line's own number went to its first plant, here already (a line partly added): the rest are numbered on in the
   * sheet's pattern, and the line is not said as renumbered (round sixty-seven; triage-66 R5).
   */
  numberUsed?: boolean;
  /**
   * An unnumbered line whose name, date acquired and source match a plant an earlier import added from a line this sheet
   * no longer has: most likely that line, changed since (round sixty-seven; triage-66 R3). Said, and left out until the
   * grower adds it (round 393: a corrected sheet run again added a second plant for each corrected line).
   */
  changed?: boolean;
  /** The number of the plant here that such a line looks to be. */
  changedFrom?: string;
  /**
   * A line that may be a plant here, by its name and nothing that settles it (round 436; an outside review of 28 December
   * 2026: a plant kept with no date and no source hid a second plant of its name, left out with "Nothing new to add";
   * round 442: one agreeing in its source alone, and any beside a plant no import made). Shown beside that plant and not
   * added until the grower says which it is.
   */
  nameOnly?: boolean;
  /** The id of that plant. */
  hereId?: string;
  /**
   * That plant's name, where it is not the line's as written (round 457; an outside review: "Sophronitis coccinea" in a sheet
   * was a second plant beside the Cattleya coccinea it had been filed as, with no word), and how the two were put together:
   * the plant came under the line's name, or the reference gives the plant's name for the line's.
   */
  hereName?: string;
  via?: 'received' | 'reference';
  /** The day the grower left this line out of an earlier import (round 457; `./left`): it stays out until taken in. */
  leftOn?: string;
  /** What the grower said of such a line: another plant, or the same one. Absent until then. */
  decided?: 'new' | 'same';
  /** The line this one repeats in every cell of the sheet (round 393; $lib/import/rows). Said; each is a plant, as before. */
  sameAs?: number;
  /** Dropped in an earlier pass of this same sheet: left out of later passes, and counted (round sixty-seven; triage-66 R4). */
  droppedBefore?: boolean;
  /** Other keys a plant of this line may have been filed under, tried after its own (`keySheet`; round sixty-nine, triage-68 R1). */
  keyAlts?: KeyAlt[];
  /** The keys here that `markImported` took for this line's plants through `keyAlts`: this sheet makes them still (`markChanged`). */
  matchedKeys?: string[];
  /** Its number is held here by a plant of another name, "Lithops lesleii" for "Lithops lesliei": that name (round sixty-nine; triage-68 R1, R46-20). */
  alreadyAs?: string;
}

/**
 * Another key a plant of a line may have been filed under (round sixty-nine; triage-68 R1). `markImported` takes a plant
 * here by it, after the line's own key, only when the plant agrees with the line where the key cannot tell.
 */
export interface KeyAlt {
  /** The key without its "#n": any plant filed under it may be this line's, as lines above it may have moved. */
  hash: string;
  /** The plant's date acquired must be one of these: a round-sixty-seven key, which gave 2024-01-05 and 2024-05-01 one key. */
  dates?: Array<string | null>;
  /** Each must be in the plant's notes: the columns no field takes, which a round-sixty-seven key left out, when another line of the sheet shares the key. */
  extras?: string[];
  /**
   * The other lines of the sheet that have this key too, by their own key's hash: it is taken only when each of them is
   * found by its own key, so of a pair one line unmatched takes the plant and two never take one (round seventy;
   * triage-69 R7, R47-16: the key without the columns no field takes was dropped whenever two lines shared it).
   */
  others?: string[];
}
/** A line's other key cells, as the sheet reader gives them to `keySheet`. */
export interface AltCells {
  cells: string[];
  /** Round sixty-seven's key ("i"), not this round's ("j"). */
  v67?: boolean;
  /** Taken only when no other line of the sheet has these cells. */
  onlyIfUnique?: boolean;
  dates?: Array<string | null>;
  extras?: string[];
}
/** What `markImported` knows of a plant here by its import key: true, or the plant, which lets an older key be checked. */
export type HerePlant = { acquired?: string | null; notes?: string | null };
export type HasKey = (key: string) => boolean | HerePlant | null | undefined;

export const blankRow = (key: string, line: number, name: string): ImportRow => ({ key, line, name, cultivar: null, fieldNumber: null, qty: 1, number: null, placePath: null, placeId: null, acquired: null, source: null, notes: null, price: null, nameKind: null, parentage: null, nameAsReceived: null, provenance: null, status: 'growing', lot: null, form: null, problems: [], drop: false, originalName: name });

/**
 * A line's cells as a key (round sixty-two; the records review, 1, the grower review, 3, A18, B6): each cell as the
 * import reads it (trimmed, the backup's guard apostrophe off), its spaces closed up and its case folded, the empty cells
 * at the end left off (a spreadsheet saving the sheet again may drop them), hashed (53 bits, cyrb53). Nothing of the
 * text is kept, and the same line always gives the same key, whatever its number, its name after the review, or where it
 * sits in the sheet. `v` is the key's version: "i" for a paste and for round sixty-seven's sheet keys, "j" for a sheet
 * line keyed by its exact day and its notes (round sixty-nine; triage-68 R1), so no key of one rule is read by the other.
 */
export function lineHash(cells: string[], v = 'i'): string {
  const norm = cells.map((c) => (c ?? '').replace(/^'(?='*\s*[=+\-@])/, '').normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase());
  while (norm.length && !norm[norm.length - 1]) norm.pop();
  const str = norm.join('\u001f');
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return v + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/**
 * The import key of every plant each line makes: the line's hash, then the plant's place among the plants that line and
 * the identical lines before it make ("i3k9…#1" to "#3" for a Qty of 3; a second identical line goes on at "#4"), so two
 * identical lines are two plants, and a line cut off after its first plant is known by its second.
 */
export function keyLines(lines: Array<{ cells: string[]; qty: number }>, v = 'i'): string[][] {
  const seen = new Map<string, number>();
  return lines.map((l) => {
    const h = lineHash(l.cells, v);
    const from = seen.get(h) ?? 0;
    seen.set(h, from + l.qty);
    return Array.from({ length: l.qty }, (_, i) => `${h}#${from + i + 1}`);
  });
}

/**
 * A sheet's import keys (round sixty-nine; triage-68 R1): each line's own, version "j" (`keyLines`), and the other keys
 * a plant of it may have been filed under (`AltCells`), each as a hash. An alternative that another line of the sheet
 * also has is ambiguous: dropped when it must be unique, and checked against the plant's notes when it names the
 * columns no field takes.
 */
export function keySheet(lines: Array<{ cells: string[]; qty: number; alts: AltCells[]; bare?: string[] }>): Array<{ keys: string[]; alts: KeyAlt[]; bare?: string[] }> {
  const keys = keyLines(lines, 'j');
  // Each plant's key without the columns no field takes, numbered among the lines that share it as `keyLines` numbers.
  // Numbered after the plants of the lines without such columns, whose own key is the same key: numbered among all the
  // lines, a plain line's own key and another line's bare key were one string for two plants.
  const plain = new Map<string, number>();
  for (const l of lines) if (!l.bare) { const h = lineHash(l.cells, 'j'); plain.set(h, (plain.get(h) ?? 0) + l.qty); }
  const counted = new Map<string, number>();
  const bareKeys = lines.map((l) => {
    if (!l.bare) return [];
    const h = lineHash(l.bare, 'j');
    const from = (plain.get(h) ?? 0) + (counted.get(h) ?? 0);
    counted.set(h, (counted.get(h) ?? 0) + l.qty);
    return Array.from({ length: l.qty }, (_, i) => `${h}#${from + i + 1}`);
  });
  const own = lines.map((l) => lineHash(l.cells, 'j'));
  const hashed = lines.map((l) => l.alts.map((a) => ({ a, hash: lineHash(a.cells, a.v67 ? 'i' : 'j') })));
  // The lines (by their own key) that have each key, as their own or as another.
  const holders = new Map<string, Set<string>>();
  const hold = (h: string, o: string) => (holders.get(h) ?? holders.set(h, new Set()).get(h)!).add(o);
  own.forEach((o) => hold(o, o));
  hashed.forEach((hs, i) => hs.forEach(({ hash }) => hold(hash, own[i])));
  return lines.map((_, i) => {
    const alts: KeyAlt[] = [];
    for (const { a, hash } of hashed[i]) {
      if (hash === own[i] || alts.some((x) => x.hash === hash)) continue;
      const unique = holders.get(hash)!.size === 1;
      const others = a.onlyIfUnique && !unique ? [...holders.get(hash)!].filter((o) => o !== own[i]) : null;
      alts.push({ hash, ...(a.dates ? { dates: a.dates } : {}), ...(!unique && a.extras?.length ? { extras: a.extras } : {}), ...(others ? { others } : {}) });
    }
    return { keys: keys[i], alts, ...(lines[i].bare ? { bare: bareKeys[i] } : {}) };
  });
}

/** How many numbers past the last key found are tried for a key's "#n" before giving up: lines dropped in a run leave gaps. */
const PROBE_GAP = 64;
/** The plant agrees with the line where the other key cannot tell (`KeyAlt`); a key whose plant is not given is taken only when nothing needs checking. */
function fits(a: KeyAlt, p: ReturnType<HasKey>): boolean {
  if (!a.dates && !a.extras) return true;
  if (!p || typeof p !== 'object') return false;
  if (a.dates && !a.dates.includes(p.acquired ?? null)) return false;
  return !a.extras || a.extras.every((x) => (p.notes ?? '').includes(x));
}

/**
 * The lines a first run already added, by the import keys on the plants here (`has`, removed plants included): a line
 * whose every plant is here is done, and left out; a line some of whose plants are here offers only the rest, under new
 * numbers, its own number having gone to the first (round sixty-two; the records review, 1, the grower review, 3, A18,
 * B6). A plant is found by the line's own key first, then by its other keys (`keyAlts`; round sixty-nine, triage-68 R1),
 * each plant here taken for one line at most.
 */
export function markImported(rows: ImportRow[], has: HasKey, isHere: (recordId: string) => boolean = () => false): ImportRow[] {
  const taken = new Set<string>();
  for (const r of rows) for (const k of r.importKeys ?? []) if (has(k)) taken.add(k);
  // The lines found whole by their own keys, by their own key's hash (`KeyAlt.others`; round seventy, R7).
  const whole = new Set<string>();
  for (const r of rows) if (r.importKeys?.length && r.importKeys.every((k) => taken.has(k))) whole.add(r.importKeys[0].replace(/#\d+$/, ''));
  const filed = new Map<string, string[]>();
  /** The keys here under one hash, "#1" on, read once. */
  const filedUnder = (h: string): string[] => {
    let ks = filed.get(h);
    if (!ks) {
      ks = [];
      for (let n = 1, miss = 0; miss < PROBE_GAP; n++) { if (has(`${h}#${n}`)) { ks.push(`${h}#${n}`); miss = 0; } else miss++; }
      filed.set(h, ks);
    }
    return ks;
  };
  // The plants each shared key still has to give, and the plants the sheet's lines not found whole still need from it
  // (round seventy-one; the self-review's D5): two plants filed from two like lines, and a column added that tells the
  // lines apart, are two lines and two plants, each line taking one; one plant and two such lines are still neither's.
  const need = new Map<string, number>();
  const before = new Set(taken);
  for (const r of rows) {
    const missing = (r.importKeys ?? []).filter((k) => !taken.has(k)).length;
    if (!missing) continue;
    const hs = new Set<string>([r.importKeys![0].replace(/#\d+$/, ''), ...(r.keyAlts ?? []).filter((a) => a.others).map((a) => a.hash)]);
    for (const h of hs) need.set(h, (need.get(h) ?? 0) + missing);
  }
  const free = new Map<string, number>();
  const enough = (h: string): boolean => {
    if (!free.has(h)) free.set(h, filedUnder(h).filter((k) => !before.has(k)).length);
    return free.get(h)! >= (need.get(h) ?? 0);
  };
  const other = (alts: KeyAlt[]): string | null => {
    for (const a of alts) {
      if (a.others && !a.others.every((o) => whole.has(o)) && !enough(a.hash)) continue;
      for (const k of filedUnder(a.hash)) if (!taken.has(k) && fits(a, has(k))) { taken.add(k); return k; }
    }
    return null;
  };
  return rows.map((r) => {
    // A backup's own plants.csv read back into the collection that wrote it: each line names its plant's record.
    if (r.recordId && isHere(r.recordId)) return { ...r, done: true, drop: true };
    const keys = r.importKeys;
    if (!keys?.length) return r;
    const here = keys.map((k) => !!has(k));
    const matchedKeys: string[] = [];
    if (r.keyAlts?.length) for (let i = 0; i < keys.length; i++) if (!here[i]) { const k = other(r.keyAlts); if (k) { here[i] = true; matchedKeys.push(k); } }
    const m = matchedKeys.length ? { matchedKeys } : {};
    const missing = keys.filter((_, i) => !here[i]);
    if (!missing.length) return { ...r, ...m, done: true, drop: true };
    if (missing.length === keys.length) return r;
    // The line's own number went to its first plant: kept on the row for the sheet's pattern, marked as used, so the rest
    // are numbered on in that pattern and not in this collection's scheme (round sixty-seven; triage-66 R5).
    return { ...r, ...m, importKeys: missing, qty: missing.length, partDone: keys.length - missing.length, ...(here[0] && r.number ? { numberUsed: true } : {}) };
  });
}

/**
 * The lines the grower dropped in an earlier pass of this same sheet, by their import keys (`dropped`), are settled: left
 * out of this pass and counted (round sixty-seven; triage-66 R4). A dropped line has no plant here, so its keys are not
 * here either, and read afresh in the next pass it came back as a line to add.
 */
export function markDroppedBefore(rows: ImportRow[], dropped: ReadonlySet<string>): ImportRow[] {
  if (!dropped.size) return rows;
  return rows.map((r) => (!r.done && r.importKeys?.length && r.importKeys.every((k) => dropped.has(k)) ? { ...r, droppedBefore: true, drop: true } : r));
}

/**
 * One pass of a sheet (round sixty-two; the records review, 5): the lines already here are left out and counted, the
 * lines that look already imported are kept (said, and overridable), and of the rest the first `max` are read; the
 * others wait for the next pass, which reads the same file again and finds these here.
 */
/**
 * Keys for lines of a later paste that a plant here already answers to, so they are filed as new plants when the grower
 * says they are (round eighty-five; review-w W10: a second pasted list of the same names in another order left 26 new
 * plants out as "imported before"). Each key "<hash>#n" becomes the first "<hash>#m", m ≥ n, that no plant here holds and
 * no earlier key of this batch took: a run of the same list then finds both plants.
 */
export function freshKeys(rows: ReadonlyArray<{ importKeys?: string[] }>, has: (key: string) => unknown): string[][] {
  const given = new Set<string>();
  return rows.map((r) => (r.importKeys ?? []).map((k) => {
    const m = /^(.*)#(\d+)$/.exec(k);
    if (!m) return k;
    let n = Number(m[2]);
    let key = k;
    for (let steps = 0; (has(key) || given.has(key)) && steps < 1_000_000; steps++) key = `${m[1]}#${++n}`;
    given.add(key);
    return key;
  }));
}

export function passOf(rows: ImportRow[], max: number): { rows: ImportRow[]; done: number; later: number; droppedBefore: number } {
  const out: ImportRow[] = [];
  let done = 0, taken = 0, later = 0, droppedBefore = 0;
  for (const r of rows) {
    if (r.done) { done++; continue; }
    if (r.droppedBefore) { droppedBefore++; continue; } // round sixty-seven; triage-66 R4
    if ((r.already || r.changed || r.nameOnly || r.leftOn) && r.drop) { out.push(r); continue; }
    if (taken < max) { out.push(r); taken++; } else later++;
  }
  return { rows: out, done, later, droppedBefore };
}

export interface NumberPlan {
  /** By row key: the numbers its plants will get, in order, and whether the sheet's own number was kept. */
  byRow: Map<string, { numbers: string[]; kept: boolean; given: string | null }>;
  /** Rows whose given number is taken (by a plant here, or earlier in the same file: `inFile` is that row's line): they get the next free one. */
  renumbered: Array<{ key: string; line: number; given: string; got: string; inFile?: number }>;
  /** The order the rows are written in: rows keeping their own number first, so a number minted for another row cannot take it. */
  order: string[];
  /**
   * The number the import numbered on from, when the sheet's numbers share one pattern that is not this collection's
   * scheme (`sheetPattern`) and a plant was numbered in it: the highest number of that pattern in the sheet or here,
   * before the first number it gave (round sixty-three; the fix pass, R2 5: it named the sheet's highest beside a line
   * that got one past this collection's). Null when no plant was numbered in the sheet's pattern: a renumbered line then
   * takes this collection's next number, as before.
   */
  onFrom: string | null;
  /** True when `onFrom` is a plant's number here, higher than any in the sheet; false when it is the sheet's own highest. */
  onFromHere: boolean;
  /** How many further plants of a line of several (Qty) were numbered in the sheet's pattern (the fix pass, R2 6). */
  extrasOn: number;
  /** Whether the sheet's numbers do not share one pattern, so a renumbered line took this collection's next number (said on the review). */
  mixed: boolean;
  /** Whether the sheet numbers as this collection does (a Cultifolio export, over several years too), so a renumbered line took this collection's next number by its own rule (the fix pass, R2 4). */
  own: boolean;
}

/** A number as a pattern: what comes before its last run of digits, and how many digits. */
const PATTERN = /^(.*?)(\d+)$/;
/** A run of digits padded with a leading zero ("0007"; a lone "0" is not padding). */
const padded = (digits: string) => digits.length > 1 && digits[0] === '0';
/** A number in a pattern, as the sheet writes it: zero-padded to the width, or unpadded when the width is 0. */
const inPattern = (prefix: string, width: number, n: number) => prefix + (width ? String(n).padStart(width, '0') : String(n));
/**
 * The pattern the sheet's own numbers share, when they share one (round sixty-three; the round-sixty grower review,
 * finding 10): the same prefix, and the same width of digits (0001 to 0300, A001 to A095) or, when no number is
 * zero-padded, digits of any width (1 to 300, A9 to A95), recorded as width 0 (the fix pass, R2 3: the commonest
 * spreadsheet numbering, and the grower review's own A9 to A95, were told they followed no pattern). A renumbered line in
 * a collection numbered 0001 to 0300 was given 2026-0009. A sheet that numbers as this collection does (2026-0001 under
 * the year scheme, over one year or several, GH-001 under a GH prefix of width 3) is not a pattern of its own: this
 * collection's rule numbers it, the year of a plant included, and 'own' says so (the fix pass, R2 4).
 */
export function sheetPattern(rows: ImportRow[], scheme: NumberingScheme): { prefix: string; width: number; top: number; last: string } | 'mixed' | 'own' | null {
  const nos = rows.map((r) => r.number?.trim()).filter((g): g is string => !!g);
  if (!nos.length) return null;
  const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const ownRe = new RegExp(`^${scheme.mode === 'year' ? '\\d{4}' : esc(scheme.prefix ?? 'ACC')}-\\d{${scheme.width},}$`);
  if (nos.every((g) => ownRe.test(g))) return 'own';
  let prefix: string | null = null, top = -1, last = '';
  const widths = new Set<number>();
  let anyPadded = false;
  for (const g of nos) {
    const m = PATTERN.exec(g);
    if (!m) return 'mixed';
    if (prefix === null) prefix = m[1];
    else if (m[1] !== prefix) return 'mixed';
    widths.add(m[2].length);
    anyPadded ||= padded(m[2]);
    const n = Number(m[2]);
    if (n > top) { top = n; last = g; }
  }
  // Unpadded numbers carry on unpadded, whatever their widths; padded ones only at one width.
  if (anyPadded && widths.size > 1) return 'mixed';
  return { prefix: prefix!, width: anyPadded ? [...widths][0] : 0, top, last };
}

/**
 * The numbers an import gives, as the collection would mint them: a number the sheet gives is kept when no plant here has
 * ever had it and no earlier row keeps it; every other plant gets the next free number for its year (the date acquired,
 * or the year an unread date names, else this year), by the collection's own rule: one past the highest number of that
 * year. The highest is found once per year and then carried as the plan goes (round sixty-one; the records review, 16):
 * asking `nextAccession` again for each plant scanned every number each time, and 2,000 rows took seconds. A row of
 * several plants keeps its number on the first, as the add form does. The page plans once, and the plan is frozen while
 * the rows are written.
 */
export function planNumbers(rows: ImportRow[], taken: Iterable<string>, scheme: NumberingScheme, thisYear: number, isTaken: (no: string) => boolean = () => false): NumberPlan {
  const used = new Set(taken);
  const live = rows.filter((r) => !r.drop);
  const byRow = new Map<string, { numbers: string[]; kept: boolean; given: string | null }>();
  const renumbered: NumberPlan['renumbered'] = [];
  const keeps = new Set<string>();
  const keptBy = new Map<string, number>();
  const here = new Set(used);
  for (const r of live) {
    const g = r.numberUsed ? null : r.number?.trim() || null;
    if (g && !used.has(g) && !isTaken(g)) { used.add(g); keeps.add(r.key); keptBy.set(g, r.line); byRow.set(r.key, { numbers: [g], kept: true, given: g }); }
  }
  const order = [...live.filter((r) => keeps.has(r.key)), ...live.filter((r) => !keeps.has(r.key))].map((r) => r.key);
  // The running highest number per prefix, as `nextAccession` finds it (the same prefix and width), read once.
  const top = new Map<string, number>();
  const next = (year: number): string => {
    const prefix = scheme.mode === 'year' ? String(year) : (scheme.prefix ?? 'ACC');
    let n = top.get(prefix);
    if (n === undefined) {
      n = 0;
      // Fifteen digits at most count, as `nextAccession` reads them (round eighty-five; outside review A10).
      const re = new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-(\\d{1,${PLANT_NUMBER_DIGITS}})$`);
      for (const id of used) { const m = re.exec(id); if (m) n = Math.max(n, Number(m[1])); }
    }
    let id: string;
    let steps = 0;
    do {
      id = `${prefix}-${String(++n).padStart(scheme.width, '0')}`;
      if (++steps > used.size + 1_000_000) throw new Error('No free plant number was found.'); // bounded (A10)
    } while (used.has(id) || isTaken(id));
    top.set(prefix, n);
    used.add(id);
    return id;
  };
  // A line whose own number is taken is numbered on in the sheet's own pattern, when the sheet has one, past the sheet's
  // highest number and this collection's in that pattern; past the pattern's width, by this collection's rule (round sixty-three).
  const found = sheetPattern(rows, scheme);
  const pat = found !== null && typeof found === 'object' ? found : null;
  // In the pattern: the same prefix, and the same width (padded) or no zero padding (unpadded, width 0).
  const fits = (m: RegExpExecArray) => !!pat && m[1] === pat.prefix && (pat.width ? m[2].length === pat.width : !padded(m[2]));
  let patTop = pat ? pat.top : 0, hereTop = -1, startN: number | null = null;
  if (pat) for (const id of here) { const m = PATTERN.exec(id); if (m && fits(m)) hereTop = Math.max(hereTop, Number(m[2])); }
  if (pat) for (const id of used) { const m = PATTERN.exec(id); if (m && fits(m)) patTop = Math.max(patTop, Number(m[2])); }
  const nextInSheet = (): string | null => {
    if (!pat) return null;
    const from = patTop;
    let id: string;
    do {
      // A sheet numbered past the safe integers (9007199254740993) counted in floats, and `++patTop` stopped moving: the
      // tab hung (round sixty-seven; triage-66 R3, the outside review's 15). Past that, this collection's rule numbers it.
      if (!Number.isSafeInteger(patTop + 1)) return null;
      const n = String(++patTop);
      if (pat.width && n.length > pat.width) return null;
      id = inPattern(pat.prefix, pat.width, Number(n));
    } while (used.has(id) || isTaken(id));
    used.add(id);
    startN ??= from; // the number the import numbered on from: the highest in the pattern, here or in the sheet, before its first
    return id;
  };
  let extrasOn = 0;
  for (const r of live) {
    const year = yearOf(r.acquired) ?? r.numberYear ?? thisYear;
    // A line partly added already used its own number (`numberUsed`): the rest are numbered in the sheet's pattern, and
    // the line is not said as renumbered (round sixty-seven; triage-66 R5).
    const plan = byRow.get(r.key) ?? { numbers: [], kept: false, given: r.numberUsed ? null : r.number?.trim() || null };
    const inSheet = !!plan.given || !!r.numberUsed;
    // Every plant of a line that gave a number, kept or renumbered, is numbered in the sheet's pattern when it has one: a
    // kept line's further plants took this collection's scheme while a renumbered line's took the sheet's, two schemes in
    // one import (the fix pass, R2 6). A line with no number keeps this collection's rule.
    while (plan.numbers.length < r.qty) {
      const n = inSheet ? nextInSheet() : null;
      if (n && plan.numbers.length) extrasOn++;
      plan.numbers.push(n ?? next(year));
    }
    byRow.set(r.key, plan);
    if (plan.given && !plan.kept) {
      const earlier = keptBy.get(plan.given);
      renumbered.push({ key: r.key, line: r.line, given: plan.given, got: plan.numbers[0], ...(earlier !== undefined && !here.has(plan.given) && !isTaken(plan.given) ? { inFile: earlier } : {}) });
    }
  }
  const onFrom = pat && startN !== null ? inPattern(pat.prefix, pat.width, startN) : null;
  return { byRow, renumbered, order, onFrom, onFromHere: onFrom !== null && startN === hereTop && hereTop > pat!.top, extrasOn, mixed: found === 'mixed' && renumbered.length > 0, own: found === 'own' && renumbered.length > 0 };
}

/**
 * Rows whose number a plant here already holds: said as "looks already imported" (round sixty-one; the grower review,
 * 6), and dropped unless the grower adds them anyway (round sixty-seven; triage-66 R3). The import keys (`markImported`)
 * decide what a first run added, and a line they settle is left alone; this catches a line whose key changed (a sheet
 * saved again, a cell edited) and a plant with no key (added by hand, or by an import before round sixty-two). A plant an
 * import filed matches on its number alone (round sixty-nine; triage-68 R1, R46-20): a line whose name was corrected
 * since ("Lithops lesleii" to "Lithops lesliei") was added again under a new number. That plant's name is said on the
 * row (`alreadyAs`). A plant added by hand matches only under the same species and cultivar, as before: a sheet's 0010
 * that a hand-added Aloe vera holds is another plant, renumbered and said. A second sheet that starts its numbering again
 * ("7 Lithops lesliei") is the case "Add anyway" is for. `held` lists the plants here that carry a number, removed ones
 * included.
 */
export function markAlreadyImported(rows: ImportRow[], held: (no: string) => Array<{ taxonName: string; cultivar?: string | null; importKey?: string | null }>): ImportRow[] {
  return rows.map((r) => {
    const g = r.number?.trim();
    if (!g || r.done || r.partDone || r.droppedBefore) return r;
    const plants = held(g);
    const same = plants.some((a) => sameName(r, a));
    const filed = same ? null : plants.find((a) => a.importKey);
    if (!same && !filed) return r;
    // Dropped, whatever the plant's import key (round sixty-seven; triage-66 R3, the outside review's 15): a sheet edited
    // or saved again keyed its lines anew, kept them, and CF-001 came back as CF-004. "Add anyway" keeps them.
    return { ...r, already: true, drop: true, ...(filed ? { alreadyAs: `${filed.taxonName}${filed.cultivar ? ` '${filed.cultivar}'` : ''}` } : {}) };
  });
}

/**
 * Every mark a sheet's lines get against the plants here, in order (round sixty-nine; triage-68 R1): done by the import
 * keys, dropped in an earlier pass, numbered as a plant here, and changed since. A plant found by another of a line's
 * keys is one this sheet still makes, so it explains no other line as changed.
 */
type SheetHere = { has: HasKey; isHere?: (recordId: string) => boolean; dropped: ReadonlySet<string>; held: Parameters<typeof markAlreadyImported>[1]; plants: Parameters<typeof markChanged>[1]; siteGiven?: (no: string) => boolean; /** The lines left out of earlier imports, by key, with the day (round 457). */ left?: Readonly<Record<string, string>> };
export function markSheet(rows: ImportRow[], here: SheetHere): ImportRow[] {
  // A plant is found by the key it was filed under without the columns no field takes too (`importKeyBare`): a run of the
  // sheet that has lost such a column keys its line so (round seventy; triage-69 R7, R47-16).
  const bare = new Map<string, (typeof here.plants)[number]>();
  // Not a plant this sheet still finds by its own key: its line, column and all, is here, and the bare key would give it
  // to a second line too (a new plain line beside it).
  const own = new Set(rows.flatMap((r) => r.importKeys ?? []));
  for (const a of here.plants) if (typeof a.importKeyBare === 'string' && !(a.importKey && own.has(a.importKey))) bare.set(a.importKeyBare, a);
  const has: HasKey = bare.size ? (k) => here.has(k) || (bare.get(k) as ReturnType<HasKey>) : here.has;
  const imported = markDroppedBefore(markImported(rows, has, here.isHere), here.dropped);
  const numbered = markLeft(markAlreadyImported(imported, here.held), here.left ?? {});
  const c = comparable(rows, numbered, here);
  return markChanged(numbered, c.plants, c.sheetKeys, here.siteGiven);
}
/** The plants a sheet's lines may still be compared with, and its keys: `rows` as read, `marked` as `markSheet` marked them. */
function comparable(rows: ImportRow[], marked: ImportRow[], here: Pick<SheetHere, 'held' | 'plants'>): { plants: PlantHere[]; sheetKeys: Set<string> } {
  const sheetKeys = new Set([...rows.flatMap((r) => r.importKeys ?? []), ...marked.flatMap((r) => r.matchedKeys ?? [])]);
  // The plants a line already answers to, by its number or its record id: no other line asks about them (round 442).
  const claimed = new Set<unknown>();
  for (const r of marked) {
    if (r.done && r.recordId) claimed.add(r.recordId);
    if (r.already && r.number) for (const a of here.held(r.number.trim())) if (sameName(r, a) || a.importKey) claimed.add(a);
  }
  return { plants: claimed.size ? here.plants.filter((a) => !claimed.has(a) && !claimed.has(a.id)) : here.plants, sheetKeys };
}
/**
 * The review's lines compared again once the reference has answered (round 457; an outside review): by its name for each
 * line, and by a name put right since ("Use it", or typed). Made as the sheet is read, and asked after every check. `rows`
 * are the lines of the review; a line answered, left out or taken in by the grower is not asked again, and a plant one line
 * is beside is not put beside another.
 */
export function compareAgain(rows: ImportRow[], marked: ImportRow[], here: Pick<SheetHere, 'held' | 'plants' | 'siteGiven'>): (review: ImportRow[], also: (r: ImportRow) => string | null) => ImportRow[] {
  const c = comparable(rows, marked, here);
  return (review, also) => {
    const beside = new Set(review.map((r) => r.hereId).filter(Boolean));
    return markChanged(review, beside.size ? c.plants.filter((a) => !a.id || !beside.has(a.id)) : c.plants, c.sheetKeys, here.siteGiven, also);
  };
}
/** The lines the grower left out of an earlier import, on this device (round 457): out again, and said with the day. A line of several plants, some of them here, is not one. */
export function markLeft(rows: ImportRow[], left: Readonly<Record<string, string>>): ImportRow[] {
  return rows.map((r) => {
    const day = !r.drop && r.importKeys?.length && r.importKeys.every((k) => left[k]) ? left[r.importKeys[0]] : undefined;
    return day ? { ...r, leftOn: day, drop: true } : r;
  });
}

/** The line names the plant's species and cultivar, as the import files them. */
function sameName(r: ImportRow, a: { taxonName: string; cultivar?: string | null }): boolean {
  const p = parseName(r.name);
  const cv = (r.cultivar ?? p.cultivar ?? '').toLowerCase();
  return a.taxonName.toLowerCase() === p.scientific.toLowerCase() && (a.cultivar ?? '').toLowerCase() === cv;
}
/** A number as compared for "looks already imported": its case folded and the leading zeros of its digits dropped, as a spreadsheet saving 0012 writes 12. */
export const numberKey = (no: string): string => no.trim().toLowerCase().replace(/\d+/g, (d) => d.replace(/^0+(?=\d)/, ''));

/**
 * Unnumbered lines that look already imported, changed since (round sixty-seven; triage-66 R3, the outside review's 15):
 * the line's name, date acquired and source match a plant here that an earlier import added from a line this sheet no
 * longer makes (its import key is none of `sheetKeys`). A note edited, or a column the key reads changed, gave the line
 * a new key and it was offered again with no word. Each plant here explains one line at most.
 *
 * Left out until the grower adds it (round 393; the outside reviews of 24 December 2026): said and added all the same, a
 * corrected sheet of 30 plants made 33. The line says which plant it looks to be and one press adds it.
 *
 * Only where both the date and the source are given and are the same on both (round 442; the outside reviews of 29
 * December 2026). Two seedlings of one club, neither dated, counted as one plant: where either is blank or missing the
 * line is a question, `nameOnly`, which "All 30 are the same plants" answers at once for a corrected sheet. Round 436
 * asked only where neither agreed.
 *
 * A plant no import made (typed in, from a batch, from the photo walk) is asked about too (round 442): a collector who
 * had typed in two plants to try the site, then brought the sheet, had both twice, with no word. Nothing says it is the
 * line, so it is always a question and never left out by itself. A line with a number of its own is asked about only
 * beside such a plant whose number the site gave (`siteGiven`): a number the grower gave it and another in the sheet are
 * two plants.
 *
 * The name is compared as written, then with the name each plant was received under, then, once the reference has answered
 * (`also`), by its name for the line (round 457; an outside review). By the reference's name it is always a question:
 * nothing in the sheet says the line is that plant.
 */
type PlantHere = { id?: string; acc?: string | null; taxonName: string; nameAsReceived?: string | null; cultivar?: string | null; acquired?: string | null; sourceFrom?: string | null; importKey?: string | null; importKeyBare?: string | null; importKeySame?: string[] | null };
const foldCell = (s: string | null | undefined) => (s ?? '').trim().toLowerCase();
/** A number as the site gives them, in the collection's scheme: "2026-0001", or its prefix. */
export const siteNumber = (scheme: NumberingScheme) => {
  const re = new RegExp(`^${scheme.mode === 'year' ? '\\d{4}' : (scheme.prefix ?? 'ACC').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-\\d{${scheme.width},}$`, 'i');
  return (no: string): boolean => re.test(no.trim());
};
export function markChanged(rows: ImportRow[], plants: PlantHere[], sheetKeys: ReadonlySet<string>, siteGiven: (no: string) => boolean = siteNumber({ mode: 'year', width: 4 }), also: (r: ImportRow) => string | null = () => null): ImportRow[] {
  const free = plants.filter((a) => !(a.importKey && sheetKeys.has(a.importKey)) && !(a.importKeyBare && sheetKeys.has(a.importKeyBare)) && !a.importKeySame?.some((k) => sheetKeys.has(k)));
  if (!free.length) return rows;
  const byName = new Map<string, number[]>(), byReceived = new Map<string, number[]>();
  const nameOf = (taxon: string, cv: string | null | undefined) => `${taxon.toLowerCase()}\n${(cv ?? '').toLowerCase()}`;
  free.forEach((a, k) => {
    const n = nameOf(a.taxonName, a.cultivar);
    (byName.get(n) ?? byName.set(n, []).get(n)!).push(k);
    const p = a.nameAsReceived ? parseName(a.nameAsReceived) : null, m = p?.epithet ? nameOf(p.scientific, p.cultivar ?? a.cultivar) : n; // "Aloe sp." names no plant
    if (m !== n) (byReceived.get(m) ?? byReceived.set(m, []).get(m)!).push(k);
  });
  const used = new Set<number>();
  const from = new Map<ImportRow, number>(), via = new Map<ImportRow, ImportRow['via']>();
  /** The plants a line's name may be, by one way of putting them together. */
  const named = (r: ImportRow, by: ImportRow['via']): number[] | undefined => {
    const name = by === 'reference' ? also(r) : r.name;
    if (!name) return undefined;
    const p = parseName(name);
    if (by === 'reference' && !p.epithet) return undefined;
    return (by === 'received' ? byReceived : byName).get(nameOf(p.scientific, r.cultivar ?? p.cultivar));
  };
  /** The plant's value is the line's, or (`filled`) the plant has none and the line gives one, or (`either`, beside a plant no import made) one of the two is blank. */
  type How = 'same' | 'filled' | 'either';
  const agrees = (here: string | null | undefined, line: string | null | undefined, how: How) => foldCell(here) === foldCell(line) || (how !== 'same' && !foldCell(here)) || (how === 'either' && !foldCell(line));
  for (const how of ['same', 'filled', 'either'] as const) for (const by of [undefined, 'received', 'reference'] as const) for (const r of rows) {
    if (from.has(r) || r.done || r.partDone || r.already || r.droppedBefore || r.changed || r.nameOnly || r.decided || r.drop || r.leftOn) continue;
    const no = r.number?.trim();
    const i = named(r, by)?.find((k) => {
      const a = free[k];
      if (used.has(k) || (how === 'either' && a.importKey) || (no && (a.importKey || !siteGiven(a.acc ?? '')))) return false;
      return agrees(a.acquired, r.acquired, how) && agrees(a.sourceFrom, r.source, how);
    });
    if (i !== undefined) { used.add(i); from.set(r, i); via.set(r, by); }
  }
  return rows.map((r) => {
    const i = from.get(r);
    if (i === undefined) return r;
    const a = free[i], no = a.acc ?? a.id, c = inCommon(r, a), by = via.get(r);
    const beside = { ...(no ? { changedFrom: no } : {}), ...(a.id ? { hereId: a.id } : {}), ...(by ? { via: by, hereName: `${a.taxonName}${a.cultivar ? ` '${a.cultivar}'` : ''}` } : {}) };
    return { ...r, ...(a.importKey && c.date && c.source && by !== 'reference' ? { changed: true } : { nameOnly: true }), drop: true, ...beside };
  });
}
/** Whether the line and the plant give the same date, and the same source; blank on both is not the same. */
export function inCommon(r: Pick<ImportRow, 'acquired' | 'source'>, a: Pick<PlantHere, 'acquired' | 'sourceFrom'>): { date: boolean; source: boolean } {
  const same = (x: string | null | undefined, y: string | null | undefined) => !!foldCell(x) && foldCell(x) === foldCell(y);
  return { date: same(a.acquired, r.acquired), source: same(a.sourceFrom, r.source) };
}
/** What such a line shares with the plant beside it, said over the two (round 442); and, where their names differ, what puts them together (round 457). */
export function sharedWords(c: { date: boolean; source: boolean }, via?: ImportRow['via']): string {
  if (via) {
    const why = via === 'received' ? 'The plant here came under the name on this line' : 'The reference has the name on this line as the name of the plant here';
    if (c.date && c.source) return `${why}. Same date and source.`;
    if (c.date || c.source) return `${why}. Same ${c.date ? 'date' : 'source'}; no ${c.date ? 'source' : 'date'} to compare.`;
    return `${why}. No date or source in common.`;
  }
  if (c.date && c.source) return 'Same name, date and source as a plant no import made.';
  if (c.date || c.source) return `Same name and ${c.date ? 'date' : 'source'}; no ${c.date ? 'source' : 'date'} to compare.`;
  return 'Same name only: no date or source in common.';
}
/** A line that may be a plant here, and the grower has not said which it is (round 436). */
export const undecided = (r: ImportRow): boolean => !!r.nameOnly && !r.decided;
/** The lines among `keys` as the grower decided them: another plant is added, the same plant is left out. */
export const decide = (rows: ImportRow[], keys: ReadonlySet<string>, as: 'new' | 'same'): ImportRow[] =>
  rows.map((r) => (r.nameOnly && keys.has(r.key) ? { ...r, decided: as, drop: as === 'same' } : r));
/**
 * What a line of the last reading keeps when the sheet is read again: a name corrected, a line dropped or taken in. A line
 * the reading itself left out keeps nothing of that where it is read another way now, or a source column matched late
 * would leave the line out with no word (round 436).
 */
export function keptChoices(r: ImportRow, b: ImportRow | undefined): ImportRow {
  if (!b || r.done) return r;
  const name = b.name !== b.originalName ? b.name : r.name;
  // Asked about by the reference's name, which the reading alone does not know yet: the answer stands (round 457).
  if (b.via && b.nameOnly && b.decided && !r.nameOnly && !r.changed && !r.already) return { ...r, name, nameOnly: true, decided: b.decided, drop: b.drop, changedFrom: b.changedFrom, hereId: b.hereId, via: b.via, hereName: b.hereName };
  if (r.nameOnly || b.nameOnly) return r.nameOnly && b.nameOnly && b.decided ? { ...r, name, decided: b.decided, drop: b.drop } : { ...r, name };
  return { ...r, name, drop: b.drop };
}

/**
 * A place path as written in a sheet: split on the app's own separator, " › " with its spaces, and nothing else (round
 * sixty-one; the records review, 7). A place may be called "Shelf >1 m" or "Front/back"; the sheet a backup writes joins a
 * path with " › ", and a ">" or "/" inside a name is the name's.
 */
export const splitPath = (p: string): string[] => p.split(' › ').map((s) => s.trim()).filter(Boolean);

/**
 * Where a place cell written with ">" or "/" steps down a path (round sixty-two; the grower review, 6, and the
 * verification grower review, 6). Outside brackets only: "Cold frame (N/S)" is one place. A ">" between letters or with
 * spaces on both sides ("Greenhouse > Bench 2", "Greenhouse>Bench 2"; not "Shelf >1 m"). A "/" with spaces on both sides
 * ("Greenhouse / Bench 2"); a "/" with none only between two words of three letters or more when the part before it
 * names a place here ("Greenhouse/Bench 2" with a Greenhouse here): "S/W window", "N/E bench", "Shelf 1/2" and a
 * "Front/back" that is no place here are each one place, and a slash made junk places of their halves ("S" with "W
 * window" inside). The parts, trimmed; one part when the cell is no path.
 */
function pathParts(cell: string, places: PlaceNode[]): string[] {
  const parts: string[] = [];
  let depth = 0, from = 0;
  const letter = (ch: string | undefined) => !!ch && /\p{L}/u.test(ch);
  const alnum = (ch: string | undefined) => !!ch && /[\p{L}\p{N}]/u.test(ch);
  for (let i = 0; i < cell.length; i++) {
    const ch = cell[i];
    if ('([{'.includes(ch)) depth++;
    else if (')]}'.includes(ch)) depth = Math.max(0, depth - 1);
    if (depth || (ch !== '>' && ch !== '/')) continue;
    const before = cell.slice(from, i), after = cell.slice(i + 1);
    const spaced = /\s$/.test(before) && /^\s/.test(after);
    const l = before.trimEnd().at(-1), r = after.trimStart()[0];
    let step: boolean;
    if (ch === '>') step = (letter(l) && letter(r)) || (spaced && alnum(l) && alnum(r));
    else if (spaced) step = alnum(l) && alnum(r);
    else {
      const wl = /\p{L}+$/u.exec(before)?.[0] ?? '', wr = /^\p{L}+/u.exec(after)?.[0] ?? '';
      step = Array.from(wl).length >= 3 && Array.from(wr).length >= 3 && 'id' in resolvePlace([...parts, before.trim()].join(' › '), places);
    }
    if (!step) continue;
    parts.push(before.trim());
    from = i + 1;
  }
  parts.push(cell.slice(from).trim());
  return parts.filter(Boolean);
}
/**
 * The sheet's place cells written with ">" or "/" for a path, as a keyboard writes one (round sixty-two; the grower
 * review, 6): asked once for the sheet, "Read > and / as a path". `paths` is how many cells have one; `yes` is the
 * default, yes when the first part names a place here or is the first part of another such cell, which a place called
 * "Front/back" is not.
 */
export function loosePaths(cells: Array<string | null>, places: PlaceNode[]): { paths: number; yes: boolean; example: string | null } {
  const firsts = new Map<string, number>();
  let paths = 0;
  let example: string | null = null;
  for (const c of new Set(cells.filter((x): x is string => !!x))) {
    if (places.some((p) => same(p.name.trim(), c.trim()))) continue; // a place here by that whole name is that place
    const parts = pathParts(c, places);
    if (parts.length < 2) continue;
    paths++;
    example ??= c;
    const first = parts[0].toLowerCase();
    firsts.set(first, (firsts.get(first) ?? 0) + 1);
  }
  const here = (n: string) => places.some((p) => p.parentId === null && same(p.name.trim(), n));
  const yes = [...firsts].some(([f, n]) => n > 1 || here(f));
  return { paths, yes, example };
}
/** A place cell read with ">" and "/" as a path: written the app's way, "Greenhouse › Bench 2". `places` are the places here, which a "/" with no spaces must start from. */
export const asPath = (p: string, places: PlaceNode[] = []): string => pathParts(p, places).join(' › ');
const same = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'accent' }) === 0;

export interface PlaceNode { id: string; name: string; parentId: string | null }
/**
 * Places by name, from the top of the tree down: "Greenhouse › Bench 2" is the Bench 2 inside the Greenhouse, not any
 * Bench 2. A path whose places are all here is that place; otherwise the part that is here and the names that would be
 * made under it, which are made only when the grower says so. A place whose whole name is the cell is that place, before
 * any split: a place here called "Shelf › 1 m" is found by its own name.
 */
export function resolvePlace(path: string, places: PlaceNode[]): { id: string } | { under: string | null; make: string[] } {
  const whole = path.trim();
  const named = places.filter((p) => same(p.name.trim(), whole));
  const pick = named.find((p) => p.parentId === null) ?? (named.length === 1 ? named[0] : undefined);
  if (pick) return { id: pick.id };
  const segs = splitPath(path);
  let parent: string | null = null;
  for (let i = 0; i < segs.length; i++) {
    const hit: PlaceNode | undefined = places.find((p) => p.parentId === parent && same(p.name, segs[i]));
    if (!hit) return { under: parent, make: segs.slice(i) };
    parent = hit.id;
  }
  return parent ? { id: parent } : { under: null, make: [] };
}

/** Every place an import would make, each path once, parents before children, as display paths. */
export function placesToMake(paths: string[], places: PlaceNode[]): string[][] {
  const out = new Map<string, string[]>();
  for (const p of paths) {
    const r = resolvePlace(p, places);
    if ('id' in r || !r.make.length) continue;
    const segs = splitPath(p);
    const have = segs.length - r.make.length;
    for (let i = have + 1; i <= segs.length; i++) {
      const sub = segs.slice(0, i);
      const k = sub.map((s) => s.toLowerCase()).join('\0');
      if (!out.has(k)) out.set(k, sub);
    }
  }
  return [...out.values()].sort((a, b) => a.length - b.length);
}

/**
 * "Use it": the reference's species put in place of the species part of the name as typed, and nothing else (round
 * sixty-two; the records review, 2). "Copiapoa cf. cinera" becomes "Copiapoa cf. cinerea", "Copiapoa cinera subsp.
 * haseltoniana (white spines)" becomes "Copiapoa cinerea subsp. haseltoniana (white spines)": the qualifier, the rank
 * and what follows it, the cultivar and the aside stay. The sheet's own text is kept apart (`originalName`) for the name
 * as received.
 */
export function useSpecies(typed: string, species: string): string {
  const p = parseName(typed);
  const [g, ...ep] = species.trim().split(/\s+/);
  const toks = p.scientific.split(' ');
  const tail = p.qualifier ? toks.slice(p.epithet ? 3 : 2) : toks.slice(p.epithet ? 2 : 1);
  const name = [g, p.qualifier, ...ep, ...tail].filter(Boolean).join(' ');
  return `${name}${p.cultivar ? ` '${p.cultivar}'` : ''}${p.aside ? ` (${p.aside})` : ''}`;
}
