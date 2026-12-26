/**
 * The lens's Outdoors view, in words (round 126; SPECIES 20): the reader's site set against the habitat, figure by
 * figure. Every line names two figures, the reader's and the habitat's, and none says what the plant will do, want, need
 * or tolerate (rule 3). A line whose input is missing is not drawn. The site's months are the reader's calendar; the
 * habitat's are its own, and the comparison of a month is of the same season (`shift`, as the year panel moves them).
 *
 * The site's yearly lowest night is not compared: the site's tiles hold monthly normals only (docs/PLAN-SITE-CLIMATE.md,
 * option A), as the hand-off allows. Round 178 (the review hand-off's 69, finding 69.1): the view opens like for like, the
 * reader's coldest month's average night against the habitat's coolest month's, as the Greenhouse view does; the cold
 * floor is said after it with the words that the site's climate holds no coldest night to set against it (round 405; it
 * said "not read" beside a night the reader had just given, which SetBeside compares).
 * It set the reader's average night against the habitat's 1-in-100 night before, which reassured when it should not.
 */
import { rainTail } from '../core/rain-note';
import type { SiteMonth } from './site-climate';
import { dayLengths } from './day-length';

const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
type HabitatMonth = { tmin: number; precipMm: number };
export type OutdoorsLine = { k: 'nights' | 'floor' | 'rain' | 'day'; text: string };
export const CLOSING = 'It compares. It does not say what the plant will do.';

/** Months (0 to 11) as runs of names: "November to April", "June", "March and April; October". */
export function monthRunsText(ms: number[]): string {
  if (!ms.length) return '';
  const set = new Set(ms);
  if (set.size === 12) return 'every month';
  // start each run after a month not in the set, so a run across December and January stays one run
  const start = [...Array(12).keys()].find((m) => set.has(m) && !set.has((m + 11) % 12)) ?? ms[0];
  const runs: number[][] = [];
  for (let i = 0; i < 12; i++) {
    const m = (start + i) % 12;
    if (!set.has(m)) continue;
    const last = runs[runs.length - 1];
    if (last && last[last.length - 1] === (m + 11) % 12) last.push(m); else runs.push([m]);
  }
  return runs.map((r) => (r.length === 1 ? MONTH[r[0]] : r.length === 2 ? `${MONTH[r[0]]} and ${MONTH[r[1]]}` : `${MONTH[r[0]]} to ${MONTH[r[r.length - 1]]}`)).join('; ');
}

export function outdoorsLines(o: {
  site: SiteMonth[]; siteLat: number; habitat: HabitatMonth[]; habitatLat: number; floorC: number | null; /** Round 395: "from 3 records", where they are few. */ from?: string;
  temp: (c: number) => string; mm: (n: number) => string; dtemp?: (c: number) => string;
  /** Round 182 (68.15): the year's rain the page's card gives (the cells' own yearly totals' median), where the page holds it. */
  habitatYearMm?: number | null;
  /** Round 414: weather stations show that rain far too high. */
  high?: boolean;
}): OutdoorsLine[] {
  const out: OutdoorsLine[] = [];
  const dtemp = o.dtemp ?? ((c: number) => o.temp(c).replace(/^-/, ''));
  if (o.site.length && o.habitat.length) {
    const y = Math.min(...o.site.map((m) => m.tmin)), its = Math.min(...o.habitat.map((m) => m.tmin));
    const d = y - its, shown = dtemp(Math.abs(d)); // converted first, rounded once (round 268; UX-5 10.12)
    out.push({ k: 'nights', text: `Your coldest month's average night, ${o.temp(y)}: ${Number.parseFloat(shown) === 0 ? 'the same as' : `${shown} ${d > 0 ? 'warmer' : 'colder'} than`} its coolest month's average night (${o.temp(its)}).` });
  }
  if (o.floorC != null) out.push({ k: 'floor', text: `Its cold floor is ${o.temp(o.floorC)}${o.from ? `, ${o.from}` : ''}: 1 night in 100 is colder. Your location's climate is monthly averages, with no coldest night to set against it or its record low. A coldest night you gave is compared under the six figures.` });
  const yours = o.site.reduce((a, m) => a + m.precipMm, 0), its = o.habitatYearMm ?? o.habitat.reduce((a, m) => a + m.precipMm, 0);
  const yDry = Math.min(...o.site.map((m) => m.precipMm)), yWet = Math.max(...o.site.map((m) => m.precipMm));
  const iDry = Math.min(...o.habitat.map((m) => m.precipMm)), iWet = Math.max(...o.habitat.map((m) => m.precipMm));
  const second = yDry > iWet ? ` Your driest month (${o.mm(yDry)}) is wetter than its wettest (${o.mm(iWet)}).` : yWet < iDry ? ` Your wettest month (${o.mm(yWet)}) is drier than its driest (${o.mm(iDry)}).` : '';
  out.push({ k: 'rain', text: `Your rain a year: ${o.mm(yours)}; its habitat's: ${o.mm(its)}${rainTail(o.high)}.${second}` });
  const yd = dayLengths(o.siteLat), id = dayLengths(o.habitatLat);
  const span = (d: number[]) => `${Math.min(...d).toFixed(1)} to ${Math.max(...d).toFixed(1)}\u00a0h`;
  out.push({ k: 'day', text: `Your day length: ${span(yd)} through the year; its habitat's: ${span(id)}.` });
  return out;
}
