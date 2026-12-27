/**
 * Corrections (round 145; GROWERS 44 b): the public end of the log (rule 6). A dated list the editor keeps as a file in
 * the repo (corrections/corrections.json), read into the build and shown at /about/corrections: the page, what was wrong,
 * whose error it was (the source's, named, or this site's) and what was done (reported to the source; fixed, with the round whose record is linked;
 * left, with the reason). An entry that does not hold is refused by the unit tests, and left out here, never guessed at.
 */
export type Correction = { day: string; page: string | null; what: string; whose: 'source' | 'site'; source?: string; done: 'reported' | 'fixed' | 'left' | 'withheld'; round?: number; reason?: string; withheld?: Withheld; against?: string[] };
/**
 * Round 264 (the owner's answer of 14 December 2026, item 2): `done: "withheld"` keeps one source's figure off one page,
 * where other sources contradict it. It names the page, the source (`source`), the figure (`withheld`: the size table's
 * source, the figure as the source writes it, its unit and what it is), the reason, and the sources that contradict it
 * by name (`against`). scripts/size-table.ts reads it and leaves the figure out; an entry whose figure is not that
 * source's row on that page stops the table (scripts/size/size-lib.ts, `applyWithheld`).
 */
export type Withheld = { table: string; figure: string; unit: string; what: string };
/** The size table's sources a figure may be withheld from (scripts/size/size-lib.ts, `RowSource`). */
export const WITHHELD_TABLES: ReadonlySet<string> = new Set(['try', 'cactecodb', 'austraits', 'eflora', 'palmtraits', 'try55040-a', 'try55040-b']);
const text = (x: unknown, max = 400) => typeof x === 'string' && !!x.trim() && x.length <= max;
export type Corrections = { from: string; entries: Correction[] };

export function checkCorrection(e: unknown): string | null {
  const c = e as Partial<Correction> | null;
  if (!c || typeof c !== 'object') return 'not an object';
  if (typeof c.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(c.day)) return 'day';
  if (c.page !== null && (typeof c.page !== 'string' || !/^[a-z0-9][a-z0-9-]{1,120}$/.test(c.page))) return 'page';
  if (typeof c.what !== 'string' || !c.what.trim() || c.what.length > 400) return 'what';
  if (c.whose !== 'source' && c.whose !== 'site') return 'whose';
  if (c.whose === 'source' && (typeof c.source !== 'string' || !c.source.trim())) return 'source';
  if (c.done !== 'reported' && c.done !== 'fixed' && c.done !== 'left' && c.done !== 'withheld') return 'done';
  if (c.done === 'fixed' && !(Number.isInteger(c.round) && c.round! > 0)) return 'round';
  if ((c.done === 'left' || c.done === 'withheld') && (typeof c.reason !== 'string' || !c.reason.trim())) return 'reason';
  if (c.done === 'withheld') {
    // One figure of one named source on one page, and the sources that contradict it, by name.
    if (c.page === null) return 'page';
    if (c.whose !== 'source') return 'whose';
    const w = c.withheld as Partial<Withheld> | undefined;
    if (!w || typeof w !== 'object' || typeof w.table !== 'string' || !WITHHELD_TABLES.has(w.table) || typeof w.figure !== 'string' || !/^\d+(?:\.\d+)?$/.test(w.figure) || !['m', 'cm', 'mm'].includes(w.unit as string) || !text(w.what, 80)) return 'withheld';
    if (!Array.isArray(c.against) || !c.against.length || !c.against.every((a) => text(a, 200))) return 'against';
  }
  return null;
}

export function readCorrections(raw: unknown): Corrections {
  const r = raw as { from?: unknown; entries?: unknown } | null;
  const from = typeof r?.from === 'string' ? r.from : '';
  const entries = Array.isArray(r?.entries) ? (r!.entries as unknown[]).filter((e): e is Correction => checkCorrection(e) === null) : [];
  return { from, entries: [...entries].sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0)) };
}

const file = import.meta.glob('/corrections/corrections.json', { import: 'default', eager: true }) as Record<string, unknown>;
export const corrections = (): Corrections => readCorrections(file['/corrections/corrections.json']);

/** A hand list's reason as the page says it: a bracket naming the list's own papers (a finding, a ruling, a decision) is the record's, not a reader's (round 426: "(finding 67.3)" was on the page). */
export const reasonShown = (why: string) => why.replace(/\s*\((?:findings?\b|the owner's\b)[^()]*\)/g, '');

/** What was done, in the page's words. */
export const doneWords = (c: Correction) => (c.done === 'reported' ? `reported to ${c.source ?? 'the source'}` : c.done === 'fixed' ? 'fixed' : c.done === 'withheld' ? `kept off the page: ${c.reason} (${(c.against ?? []).join('; ')})` : `left: ${c.reason}`);
/** Whose it was, in the page's words: a withheld figure is the source's figure, not called its error (rule 3: two sources disagree). */
export const whoseWords = (c: Correction) => (c.whose === 'site' ? "This site's error" : c.done === 'withheld' ? `${c.source}'s figure` : `${c.source}'s error`);
