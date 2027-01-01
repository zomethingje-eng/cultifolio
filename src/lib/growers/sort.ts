/**
 * The orders a list of growers' reports or guides can be read in (round 149; the owner's decision of 30 November 2026):
 * Newest (the lists' default), Oldest, and Most helpful, a choice the reader makes and never a default, since a
 * count of presses snowballs on what was seen first and can be pushed by one person with several browsers. A tie in
 * Most helpful goes to the newer; a species page keeps its own default, the reports nearest the reader's conditions, and the newest first where the device holds none (round 462).
 *
 * Round 411: `record`, for growers' reports alone: those from a record first, then the longest held, then the newest. The
 * order a species page and the front page pick reports by, and a choice on /guides.
 *
 * Round 424: "held" is what the report says of it (`heldMonths`): its age, else the months since it was got, else how long
 * it says the plant stood there; a report from memory that said "stood there 14 years" was filed with those that say
 * nothing. Within the order a report with words stands before one with none. `growerTurns` gives each grower one place
 * before anyone has a second: three reports by one grower filled the card and the section's first three.
 */
import { heldMonths } from './held';
import type { Report } from './report';
import { BOXES } from './says';

export type SortBy = 'newest' | 'oldest' | 'helpful' | 'record';
export const SORTS: ReadonlyArray<{ k: SortBy; label: string }> = [
  { k: 'newest', label: 'Newest' },
  { k: 'oldest', label: 'Oldest' },
  { k: 'helpful', label: 'Most helpful' }
];
/** The orders of a list of reports alone (/guides). */
export const REPORT_SORTS: ReadonlyArray<{ k: SortBy; label: string }> = [...SORTS, { k: 'record', label: 'From logs first' }];
export const sortOf = (v: string | null | undefined, fallback: SortBy = 'newest', of: ReadonlyArray<{ k: SortBy }> = SORTS): SortBy => of.find((s) => s.k === v)?.k ?? fallback;

type Item = { posted?: string; updated?: string | null; written?: string; helpful?: number; report?: unknown };
type Held = Report | undefined;
/** The day an item counts from: a report's change or its posting; a guide's update or its writing. */
const when = (x: Item) => x.updated ?? x.posted ?? x.written ?? '';
const first = (x: Item) => x.posted ?? x.written ?? '';

/** 1 for a report that holds none of its grower's words, in any of the boxes the form asks in. */
const mute = (x: Item): 0 | 1 => { const r = x.report as Held; return r && BOXES.some((k) => r[k]?.trim()) ? 0 : 1; };

/** The items as ordered, each grower's first before anyone's second, each second before anyone's third. */
export function growerTurns<T extends { grower: { id: string } }>(items: readonly T[]): T[] {
  const n = new Map<string, number>();
  const turn = items.map((x) => { const k = n.get(x.grower.id) ?? 0; n.set(x.grower.id, k + 1); return k; });
  return items.map((x, i) => ({ x, i })).sort((a, b) => turn[a.i] - turn[b.i] || a.i - b.i).map(({ x }) => x);
}

export function sortItems<T extends Item>(items: readonly T[], by: SortBy): T[] {
  const newest = (a: T, b: T) => (when(a) < when(b) ? 1 : when(a) > when(b) ? -1 : 0);
  const out = [...items];
  if (by === 'oldest') return out.sort((a, b) => (first(a) < first(b) ? -1 : first(a) > first(b) ? 1 : 0));
  // A report that does not say how long the plant was held stands after those that do.
  const held = (x: T) => heldMonths(x.report as Held) ?? -1, mem = (x: T) => ((x.report as Held)?.basis === 'record' ? 0 : 1);
  if (by === 'record') return out.sort((a, b) => mem(a) - mem(b) || mute(a) - mute(b) || held(b) - held(a) || newest(a, b));
  if (by === 'helpful') return out.sort((a, b) => (b.helpful ?? 0) - (a.helpful ?? 0) || newest(a, b));
  return out.sort(newest);
}

/** A list of reports as a page reads it (round 424): from records first with a turn a grower; the orders by date or by presses as they are. */
export const orderReports = <T extends Item & { grower: { id: string } }>(items: readonly T[], by: SortBy): T[] => (by === 'record' ? growerTurns(sortItems(items, by)) : sortItems(items, by));

/**
 * The three reports the card near the top of a species page gives, for the card and the section below it alike (round 431: the
 * section left out the loss the card showed). The first three from records first; round 425 (the reviewer's reply 128): where a
 * plant was lost, the newest such report is one of them, in the third's place if it was not among them.
 */
export function cardThree<T extends Item & { grower: { id: string } }>(cards: readonly T[]): T[] {
  const three = orderReports(cards, 'record').slice(0, 3), lost = sortItems(cards.filter((c) => (c.report as Held)?.status.state === 'lost'), 'newest')[0];
  if (lost && !three.includes(lost)) three[2] = lost;
  return three;
}
