/**
 * The table "A climate like yours" is read from (round 451; the rule is `$climate/like`'s), made by the index step as it reads each page for
 * its sheet, and what each page says against its own figures: records outside Kew's words for its range, one far more often seen planted
 * than wild, rain a gauge shows too high, a cold read in a weather cell part sea. The caution on a food plant is the lists' (`marks.json`).
 */
import { growingYear } from '$core/sheet';
import { isHigh } from '$core/rain-note';
import { isPartSea } from '$core/extremes';
import { wetMask, MARK, type LikeTable } from '$climate/like';
import { meanOfLows } from './hardiness';
import { rangeNote } from './range-words';
import { grownNote, type Records } from './grown-note';
import { setAsideExtremes, type Dossier } from './schema';

const tenths = (x: number | null | undefined): number | null => (typeof x === 'number' && Number.isFinite(x) ? Math.round(x * 10) : null);
const whole = (x: number | null | undefined): number | null => (typeof x === 'number' && Number.isFinite(x) ? Math.round(x) : null);
/**
 * The side of the equator all the page's wild spots lie on; 0 where they lie on both, or none is held. By the positions the page holds, the
 * cell its climate is typical of, and the build's count by side, which takes in the records whose licence keeps their positions off the page.
 */
export function sideOf(d: Pick<Dossier, 'occurrences' | 'climate'>): 1 | -1 | 0 {
  const c = d.climate.status === 'ok' ? d.climate : null, at = c?.at?.lat ?? 0;
  let north = at > 0 || !!c?.hemispheres?.north, south = at < 0 || !!c?.hemispheres?.south;
  for (const [lat] of d.occurrences.open) { if (lat > 0) north = true; else if (lat < 0) south = true; }
  return north === south ? 0 : north ? 1 : -1;
}
export class LikeTally {
  readonly table: LikeTable = { v: 1, at: [], night: [], nightLow: [], nightHigh: [], day: [], dayLow: [], dayHigh: [], rain: [], rainLow: [], rainHigh: [], low: [], spots: [], wet: [], side: [], marks: [] };
  /** The page `d` at place `i` of the index, with its count in cultivation; one with no habitat climate is not in the table. */
  add(i: number, d: Dossier, grown: number | null | undefined): void {
    const c = setAsideExtremes(d.climate);
    if (c.status !== 'ok' || c.months.length !== 12) return;
    const cold = c.months.reduce((a, m, k, l) => (m.tmin < l[a].tmin ? k : a), 0), warm = c.months.reduce((a, m, k, l) => (m.tmax > l[a].tmax ? k : a), 0);
    const t = this.table, r = c.annualRain;
    t.at.push(i);
    t.night.push(tenths(c.months[cold].tmin)!); t.nightLow.push(tenths(c.p10?.[cold]?.tmin)); t.nightHigh.push(tenths(c.p90?.[cold]?.tmin));
    t.day.push(tenths(c.months[warm].tmax)!); t.dayLow.push(tenths(c.p10?.[warm]?.tmax)); t.dayHigh.push(tenths(c.p90?.[warm]?.tmax));
    t.rain.push(whole(r?.p50 ?? c.months.reduce((s, m) => s + m.precipMm, 0))!); t.rainLow.push(whole(r?.p10)); t.rainHigh.push(whole(r?.p90));
    const lows = c.extremes?.lows;
    t.low.push(lows ? tenths(meanOfLows(lows)) : null);
    t.spots.push(c.records ?? 0);
    t.wet.push(wetMask(growingYear(c.months, c.at.lat), c.at.lat));
    t.side.push(sideOf(d));
    t.marks.push((rangeNote(d) ? MARK.outside : 0) | (grownNote(true, grown, d.occurrences as Records, '', c.records) ? MARK.grown : 0) | (isHigh(c) ? MARK.high : 0) | (isPartSea(c.landFraction) && c.extremes ? MARK.sea : 0));
  }
}
