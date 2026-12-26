/**
 * This month at a plant's habitat (round 179; the review hand-off's 74, decision 7, mock 7): for the reader's month, the
 * same point in the habitat's year and its figures, with one line where the month is a turn in that year. Read on the
 * device from the species sheets the device already reads by hash bucket; nothing names a species to the server.
 *
 * The month: the reader's calendar month, moved six months where the species page moves it ("Show in my months",
 * `myMonthsShift`: the year can be moved and the reader's hemisphere is not the habitat's), else the same month. With no
 * hemisphere said it is the calendar's own month at the habitat (round 380): nothing is moved, and Today says so and asks.
 * The figures: CHELSA's median month across the habitat's grid cells, as the species page's year panel gives them (days the
 * mean daily high, nights the mean nightly low, rain the month's total).
 * The turns, by rules the species page already publishes (/about/how#season):
 *   - the habitat's driest month, or its wettest (every month tied with it as printed, `tiedMonths`);
 *   - the first or the last month of its rains, where the rain rule reads a rainy season: the smallest set of months that
 *     carries 70% of the year's rain (`growingYear`), not where the rain is under 120 mm a year or spread over eight
 *     months or more, which the species page reads as no rainy season.
 * Each is a fact about a place. Nothing here says what to do: never water, dry off or rest.
 */
import { growingYear, tiedMonths } from '$core/sheet';
import { MON } from '$core/runs';
import { myMonthsShift } from './my-months';
import type { Sheet, SheetMonth } from '$lib/dossier/sheet';

export type HabitatMonth = {
  /** The habitat's month, 1 to 12, and its name ("June"). */
  at: number;
  atName: string;
  /** The habitat's side of the equator, said beside its month until the reader has given theirs (the reviewer's reply 97). */
  south?: boolean;
  /** Whether the month was moved six months for the reader's hemisphere. */
  moved: boolean;
  m: SheetMonth;
  /** Round 414: weather stations show this habitat's rain far too high. */
  high?: true;
  /** The month's turn in the habitat's year, as a sentence, or null. */
  turn: string | null;
};

const mm = (v: number) => (Math.round(v * 10) / 10).toFixed(Math.abs(v) < 10 ? 1 : 0);

/** The habitat's month for a reader's month (1 to 12), or null where the sheet holds no year. */
export function habitatMonth(sheet: Pick<Sheet, 'climate' | 'habitatLat'>, readerMonth: number, readerLat: number | null | undefined): HabitatMonth | null {
  if (sheet.climate.status !== 'ok' || sheet.climate.months.length !== 12) return null;
  const months = sheet.climate.months;
  const year = growingYear(months, sheet.habitatLat);
  if (!year) return null;
  const shift = myMonthsShift(year.south, readerLat, year.shiftable);
  const at = ((readerMonth - 1 + shift) % 12) + 1;
  const i = at - 1;
  const rainMm = months.map((x) => x.precipMm);
  const turns: string[] = [];
  const dry = tiedMonths(rainMm, false, mm);
  const wet = tiedMonths(rainMm, true, mm);
  // A year with every month tied names no driest or wettest: all twelve would be both.
  if (dry.length < 12 && dry.includes(i)) turns.push(dry.length > 1 ? "One of its habitat's driest months" : "Its habitat's driest month");
  if (wet.length < 12 && wet.includes(i)) turns.push(wet.length > 1 ? "one of its habitat's wettest months" : "its habitat's wettest month");
  const rains = !year.fog && !year.spread && !year.none ? new Set(year.growMonths) : null;
  if (rains?.has(at)) {
    const prev = ((at + 10) % 12) + 1, next = (at % 12) + 1;
    const first = !rains.has(prev), last = !rains.has(next);
    if (first && last) turns.push("the one month of its habitat's rains");
    else if (first) turns.push("the first month of its habitat's rains");
    else if (last) turns.push("the last month of its habitat's rains");
  }
  const turn = turns.length ? `${turns.map((t, k) => (k ? t : t[0].toUpperCase() + t.slice(1))).join('; ')}.` : null;
  return { at, atName: MON[i], south: year.south, moved: shift !== 0, m: months[i], ...(sheet.climate.gauges === 'high' ? { high: true as const } : {}), turn };
}

/**
 * Round 360: the same turn after "This month where it grows wild:", where the habitat is already the subject: "the last
 * month of the rains", never "its habitat's". The words alone change; the rule is `habitatMonth`'s.
 */
export const turnHere = (turn: string): string => turn
  .replace(/\.$/, '')
  .replace(/one of its habitat's/gi, 'one of the')
  .replace(/its habitat's/gi, 'the')
  .replace(/^./, (c) => c.toLowerCase());

/**
 * Which rows are drawn first: a species whose month is a turn, then one with a month to show, then the one added last, then
 * by name (round 365, Design's reply 5; the longest held came first before).
 */
export function rowOrder<T extends { turn: boolean; shows: boolean; added: string | null; name: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => Number(b.turn) - Number(a.turn) || Number(b.shows) - Number(a.shows) || (b.added ?? '').localeCompare(a.added ?? '') || a.name.localeCompare(b.name));
}

/** Rows drawn before "Show all N species". */
export const HABITAT_ROWS = 5;
