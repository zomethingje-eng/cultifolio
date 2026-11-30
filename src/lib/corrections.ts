/**
 * Corrections (round 145; GROWERS 44 b): the public end of the log (rule 6). A dated list the editor keeps as a file in
 * the repo (corrections/corrections.json), read into the build and shown at /about/corrections: the page, what was wrong,
 * whose error it was (the source's, named, or this site's) and what was done (reported to the source; fixed in round N;
 * left, with the reason). An entry that does not hold is refused by the unit tests, and left out here, never guessed at.
 */
export type Correction = { day: string; page: string | null; what: string; whose: 'source' | 'site'; source?: string; done: 'reported' | 'fixed' | 'left'; round?: number; reason?: string };
export type Corrections = { from: string; entries: Correction[] };

export function checkCorrection(e: unknown): string | null {
  const c = e as Partial<Correction> | null;
  if (!c || typeof c !== 'object') return 'not an object';
  if (typeof c.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(c.day)) return 'day';
  if (c.page !== null && (typeof c.page !== 'string' || !/^[a-z0-9][a-z0-9-]{1,120}$/.test(c.page))) return 'page';
  if (typeof c.what !== 'string' || !c.what.trim() || c.what.length > 400) return 'what';
  if (c.whose !== 'source' && c.whose !== 'site') return 'whose';
  if (c.whose === 'source' && (typeof c.source !== 'string' || !c.source.trim())) return 'source';
  if (c.done !== 'reported' && c.done !== 'fixed' && c.done !== 'left') return 'done';
  if (c.done === 'fixed' && !(Number.isInteger(c.round) && c.round! > 0)) return 'round';
  if (c.done === 'left' && (typeof c.reason !== 'string' || !c.reason.trim())) return 'reason';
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

/** What was done, in the page's words. */
export const doneWords = (c: Correction) => (c.done === 'reported' ? `reported to ${c.source ?? 'the source'}` : c.done === 'fixed' ? `fixed in round ${c.round}` : `left: ${c.reason}`);
