/**
 * The orders a list of growers' reports or guides can be read in (round 149; the owner's decision of 30 November 2026):
 * Newest (the lists' default), Oldest, and Most helpful, a choice the reader makes and never a default, since a
 * count of presses snowballs on what was seen first and can be pushed by one person with several browsers. A tie in
 * Most helpful goes to the newer; a species page keeps its own default, the reports nearest the reader's conditions.
 *
 * Round 411: `record`, for growers' reports alone: those from a record first, then the longest held, then the newest. The
 * order a species page and the front page pick reports by, and a choice on /growers/reports.
 */
export type SortBy = 'newest' | 'oldest' | 'helpful' | 'record';
export const SORTS: ReadonlyArray<{ k: SortBy; label: string }> = [
  { k: 'newest', label: 'Newest' },
  { k: 'oldest', label: 'Oldest' },
  { k: 'helpful', label: 'Most helpful' }
];
/** The orders of a list of reports alone (/growers/reports). */
export const REPORT_SORTS: ReadonlyArray<{ k: SortBy; label: string }> = [...SORTS, { k: 'record', label: 'From records first' }];
export const sortOf = (v: string | null | undefined, fallback: SortBy = 'newest', of: ReadonlyArray<{ k: SortBy }> = SORTS): SortBy => of.find((s) => s.k === v)?.k ?? fallback;

type Item = { posted?: string; updated?: string | null; written?: string; helpful?: number; report?: unknown };
type Held = { basis?: string; status?: { ageMonths?: number } } | undefined;
/** The day an item counts from: a report's change or its posting; a guide's update or its writing. */
const when = (x: Item) => x.updated ?? x.posted ?? x.written ?? '';
const first = (x: Item) => x.posted ?? x.written ?? '';

export function sortItems<T extends Item>(items: readonly T[], by: SortBy): T[] {
  const newest = (a: T, b: T) => (when(a) < when(b) ? 1 : when(a) > when(b) ? -1 : 0);
  const out = [...items];
  if (by === 'oldest') return out.sort((a, b) => (first(a) < first(b) ? -1 : first(a) > first(b) ? 1 : 0));
  // A report that does not say how long the plant was held stands after those that do.
  const held = (x: T) => (x.report as Held)?.status?.ageMonths ?? -1, mem = (x: T) => ((x.report as Held)?.basis === 'record' ? 0 : 1);
  if (by === 'record') return out.sort((a, b) => mem(a) - mem(b) || held(b) - held(a) || newest(a, b));
  if (by === 'helpful') return out.sort((a, b) => (b.helpful ?? 0) - (a.helpful ?? 0) || newest(a, b));
  return out.sort(newest);
}
