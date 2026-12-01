/**
 * The orders a list of growers' reports or guides can be read in (round 149; the owner's decision of 30 November 2026):
 * Newest (the lists' default), Oldest, and Most helpful, a choice the reader makes and never a default, since a
 * count of presses snowballs on what was seen first and can be pushed by one person with several browsers. A tie in
 * Most helpful goes to the newer; a species page keeps its own default, the reports nearest the reader's conditions.
 */
export type SortBy = 'newest' | 'oldest' | 'helpful';
export const SORTS: ReadonlyArray<{ k: SortBy; label: string }> = [
  { k: 'newest', label: 'Newest' },
  { k: 'oldest', label: 'Oldest' },
  { k: 'helpful', label: 'Most helpful' }
];
export const sortOf = (v: string | null | undefined, fallback: SortBy = 'newest'): SortBy => (v === 'newest' || v === 'oldest' || v === 'helpful' ? v : fallback);

type Item = { posted?: string; updated?: string | null; written?: string; helpful?: number };
/** The day an item counts from: a report's change or its posting; a guide's update or its writing. */
const when = (x: Item) => x.updated ?? x.posted ?? x.written ?? '';
const first = (x: Item) => x.posted ?? x.written ?? '';

export function sortItems<T extends Item>(items: readonly T[], by: SortBy): T[] {
  const newest = (a: T, b: T) => (when(a) < when(b) ? 1 : when(a) > when(b) ? -1 : 0);
  const out = [...items];
  if (by === 'oldest') return out.sort((a, b) => (first(a) < first(b) ? -1 : first(a) > first(b) ? 1 : 0));
  if (by === 'helpful') return out.sort((a, b) => (b.helpful ?? 0) - (a.helpful ?? 0) || newest(a, b));
  return out.sort(newest);
}
