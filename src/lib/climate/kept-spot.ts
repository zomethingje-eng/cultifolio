/**
 * Round 372 (the owner's yes of 23 December 2026, on the reviewer's reply 83): a page keeps its typical spot while it still
 * fits. Many cells are nearly as typical as the best, so a few records more or fewer handed the title to another, sometimes
 * a continent away: with one record in twenty left out at random, the average coldest night of 4.6% of pages moved by more
 * than 2 °C; with the spot kept as below, of 0.5% (`scripts/dev/r372-typical-proof.ts`; docs/REVIEW-ROUND-372.md).
 *
 * Kept while all five hold, chosen afresh otherwise by the rule a new page's is (`typicalOf`, provider.ts):
 * (a) a record the page keeps still stands in its cell;
 * (b) its coldest month's mean nightly low is no more than `KEEP_WITHIN_C` further from the median than the nearest cell's;
 * (c) the records read are not up or down by half or more since the spot was chosen, counted from that day;
 * (d) its weather cell is mostly land, and no more than `MAX_LAPSE_M` above or below it;
 * (e) round 374 (the reviewer's reply 90): its average coldest night is no more than `KEEP_NIGHTS_C` from the middle of the
 *     equally typical places' (`$climate/alike`), or none of them is nearer it by `NEARER_BY_C`.
 */
export const KEEP_WITHIN_C = 1;
/** (e): 3 and not the 2 a built page was moved at, so that a page is not moved back and forth across one line. */
export const KEEP_NIGHTS_C = 3;
/** (e): of two places as typical, each is as far from their middle as the other, and a page would go from one to the other for a rounding. */
export const NEARER_BY_C = 0.5;

/** The day a page's spot was chosen and the records its climate read then. */
export interface Chosen {
  /** YYYY-MM-DD. */
  on: string;
  records: number;
  /** The day is that of the first build known to have read the spot, not the day it was chosen: the page is older than this rule. */
  first?: true;
  /** A later build found it still fits. */
  kept?: true;
  /** Round 373: how many other cells are as near the median as the nearest is, within `TYPICAL_TIE_C` (`alikeOf` for an older page). */
  alike?: number;
}
/** The spot a page has, for its next build. */
export interface KeptSpot extends Omit<Chosen, 'kept' | 'alike'> { cell: string }

type Page = { climate: { status: string; cell?: string; records?: number; coarse?: unknown; chosen?: Chosen; src?: { envelope?: string } }; upstream?: Record<string, { at?: string } | undefined>; built?: string };

/** When a page's spot was chosen, as its record gives it, or as far back as it is known; null where it has none. */
export function chosenOf(d: Page | null | undefined): Chosen | null {
  const c = d?.climate;
  if (!c || c.status !== 'ok' || c.coarse || !c.cell || !c.records) return null;
  if (c.chosen) return c.chosen;
  const day = (d!.upstream?.climate?.at ?? d!.built ?? '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? { on: day, records: c.records, first: true } : null;
}
/**
 * How many other places are as close to the middle as the one shown (round 373; the reviewer's reply 84): cells of the climate
 * grid, not weather cells, so some can share one. An older page's own sentence counts them with the one shown among them.
 */
export function alikeOf(d: Page | null | undefined): number {
  const c = d?.climate;
  if (!c || c.status !== 'ok' || c.coarse) return 0;
  if (c.chosen?.alike != null) return c.chosen.alike;
  const m = /the (\d+) cells within [\d.]+ °C of the nearest count as equally near/.exec(c.src?.envelope ?? '');
  return m ? Number(m[1]) - 1 : 0;
}
export function keptSpotOf(d: Page | null | undefined): KeptSpot | undefined {
  const c = chosenOf(d);
  return c ? { cell: d!.climate.cell!, on: c.on, records: c.records, ...(c.first ? { first: true as const } : {}) } : undefined;
}
/** (c): half as many again, or half as many. */
export const changedALot = (was: number, now: number): boolean => now >= 1.5 * was || now <= 0.5 * was;
