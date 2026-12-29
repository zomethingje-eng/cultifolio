/**
 * "Set it beside where you grow" (round 359): the sentences that set a grower's own figure beside the habitat's, in one
 * place. The species page's box (`SetBeside.svelte`), a plant's own page (its card, its fold and the line after a plant is
 * added) read them from here, so the two pages answer one question with one figure and one set of words.
 *
 * Like is set beside like:
 * - the coldest at the plant, one night, beside the average coldest night of the year: the mean of the yearly lows
 *   (`meanOfLows`), the figure the Cold card shows;
 * - a room at night, an ordinary night, beside the average nightly low in the habitat's coldest month;
 * - a page with no yearly lows holds nothing like a coldest night: both figures are given, no difference is, and the
 *   sentence says why;
 * - a light reading is one moment and the habitat's light is a whole day, so the two are compared only once the hours are
 *   given. Nothing is assumed for a figure that is not there.
 *
 * Every temperature goes through `tempN`, converted once and rounded last, and the difference is the difference of the two
 * figures as printed, so a reader who subtracts one from the other gets the third, in either unit. No sentence says what a
 * plant needs, wants or tolerates.
 */
import { tempN, tempUnit, UNIT_SPACE, MINUS, type Units } from './units';
import { meanOfLows } from '../dossier/hardiness';
import { besideLine, rangeText, spanOf, within } from './alike-words';
import { isPartSea, seaWarning } from './extremes';
import { fromRecords } from './few-records';
import type { Alike } from '../climate/alike';

/** Under every comparison, always. */
export const BESIDE_CLOSING = 'A comparison of two climates, not a prediction for your plant.';

/** The habitat's side: every figure null where the page does not hold it. */
export interface BesideHabitat {
  /** The average coldest night of the year, °C: the exact mean of the yearly lows, and how many years it is of. */
  yearLowC: number | null;
  years: number;
  /** The average nightly low in the coldest month, °C (the median year, CHELSA). */
  coldMonthC: number | null;
  /** The open sky's light in the darkest month, mol/m²/day. */
  darkest: number | null;
  /** What the other places as typical read (round 374); absent where the page does not hold it. */
  alike?: Alike | null;
  /** Round 376: the weather cell's share of land where it is part sea; every comparison with its nights then ends in the warning. */
  seaLand?: number;
  /** Round 395: "from 3 records", where the climate rests on too few for a zone; said with its coldest night. */
  from?: string;
  /** Round 442: the spot its cold is read at lies outside Kew's words for the range. */
  outside?: true;
}
type Climate = { records?: number | null; planted?: boolean; outside?: boolean; landFraction?: number | null; alike?: Alike | null; months: ReadonlyArray<{ tmin: number; dli?: number }>; extremes?: { lows?: { t: ReadonlyArray<number | null> } | null } | null };
export function besideHabitat(c: Climate): BesideHabitat {
  const lows = c.extremes?.lows;
  const dli = c.months.map((m) => m.dli).filter((v): v is number => v != null);
  return {
    yearLowC: meanOfLows(lows),
    years: (lows?.t ?? []).filter((x) => typeof x === 'number' && Number.isFinite(x)).length,
    coldMonthC: c.months.length ? Math.min(...c.months.map((m) => m.tmin)) : null,
    darkest: dli.length === 12 ? Math.min(...dli) : null,
    ...(c.alike ? { alike: c.alike } : {}),
    ...(isPartSea(c.landFraction) ? { seaLand: c.landFraction! } : {}),
    ...(fromRecords(c.records) ? { from: fromRecords(c.records, c.planted) } : {}),
    ...(c.outside ? { outside: true as const } : {})
  };
}

/** The grower's side, as a space holds or inherits it (`collection.conditions`). */
export interface BesideYours {
  floorC: number | null;
  /** Held by a heater, and the room's figure rather than the plant's: at most one of them is true. */
  floorHeld?: boolean;
  floorRoom?: boolean;
  ppfd: number | null;
  lightHours: number | null;
}

export type BesideKind = 'year' | 'night' | 'nearest' | 'light' | 'reading' | 'lamp' | 'outdoors';
/** One sentence, what it compares, and whose the habitat's figure in it is; null where it holds none. */
export interface Beside { k: BesideKind; text: string; src: 'NASA POWER' | 'CHELSA' | null; at?: BesideAt }
/** Round 379: the two figures a sentence sets side by side, as numbers and as it prints them, with the typical places' span
 *  where it gives one, for the species page's box to draw. Absent where the two are not alike. */
export interface BesideAt { yours: number; its: number; yoursS: string; itsS: string; lo?: number; hi?: number; within?: true }

/** A name the sheet gave is said as the word it is: "your windowsill", not "your Windowsill". A grower's own stands. */
export const said = (name: string) => (/^(windowsill|greenhouse|cold frame|lights|garden)$/i.test(name.trim()) ? name.trim().toLowerCase() : name.trim());
const possessive = (name: string) => (/s$/i.test(name) ? `${name}'` : `${name}'s`);

const COLD_MONTH = "the average nightly low in its habitat's coldest month";
const YEAR_LOW = 'the average coldest night of the year where it grows wild';

/** A figure as printed, to one decimal, and as the number that print stands for. */
const print = (c: number, u: Units) => { const s = tempN(c, u, 1); return { s, n: Number(s.replace(MINUS, '-')) }; };
/** The grower's own figure as they would write it: "55 °F", not "55.0 °F". */
const own = (c: number, u: Units) => `${tempN(c, u, 1).replace(/\.0$/, '')}${UNIT_SPACE}${tempUnit(u)}`;
export const ownTemp = own;
/** The habitat's figure, to a tenth always. */
export const theirs = (c: number, u: Units) => `${tempN(c, u, 1)}${UNIT_SPACE}${tempUnit(u)}`;

/** Yours less its, in the reader's unit: the difference of the two figures as printed (round 378: the space's table reads it too). */
export const apart = (yoursC: number, itsC: number, u: Units): number => Math.round((print(yoursC, u).n - print(itsC, u).n) * 10) / 10;

/**
 * Which of the habitat's cold figures a space's temperature is like, the one decision behind the sentence below and the
 * space page's table (round 378): 'night', a room's night beside the coldest month's average nightly low; 'year', a held or
 * lowest temperature beside the average coldest night of the year; 'nearest', a page with no yearly lows, whose monthly
 * figure is no coldest night, so no difference is given. Null where the space or the habitat holds none.
 */
export function coldPair(y: Pick<BesideYours, 'floorC' | 'floorHeld' | 'floorRoom'>, h: BesideHabitat): { k: 'night' | 'year' | 'nearest'; itsC: number } | null {
  if (y.floorC == null) return null;
  if (y.floorRoom && !y.floorHeld) return h.coldMonthC == null ? null : { k: 'night', itsC: h.coldMonthC };
  if (h.yearLowC != null) return { k: 'year', itsC: h.yearLowC };
  return h.coldMonthC == null ? null : { k: 'nearest', itsC: h.coldMonthC };
}

/** "0.4 °F warmer than X (54.6 °F)", or "the same as X (54.6 °F)": the difference of the two figures as printed. */
function against(yoursC: number, itsC: number, what: string, u: Units, from?: string): string {
  const d = apart(yoursC, itsC, u);
  const its = `${what} (${theirs(itsC, u)}${from ? `, ${from}` : ''})`;
  return d === 0 ? `the same as ${its}` : `${Math.abs(d).toFixed(1)}${UNIT_SPACE}${tempUnit(u)} ${d > 0 ? 'warmer' : 'colder'} than ${its}`;
}

/** The space's temperature beside its like; null where the space or the habitat holds none. `on`: whose page says it. */
export function coldBeside(o: { name: string; yours: BesideYours; habitat: BesideHabitat; units: Units; on?: 'species' | 'plant' }): Beside | null {
  const { yours: y, habitat: h, units: u } = o;
  const pair = coldPair(y, h);
  if (y.floorC == null || !pair) return null;
  const t = own(y.floorC, u);
  if (pair.k === 'night') return { k: 'night', text: `Your room at night, ${t}, is ${against(y.floorC, pair.itsC, COLD_MONTH, u)}.`, src: 'CHELSA', at: { yours: y.floorC, its: pair.itsC, yoursS: t, itsS: theirs(pair.itsC, u) } };
  const name = said(o.name);
  if (pair.k === 'year') {
    const who = y.floorHeld ? `Your ${name}, held at ${t},` : `Your ${possessive(name)} coldest night, ${t},`;
    // Round 374 (the reviewer's replies 85 and 86): inside what the typical places read, neither warmer nor colder is said;
    // outside it, or on a page with no span, the difference, and then the span or why there is none.
    const s = spanOf(h.alike, pair.itsC), sea = h.seaLand != null ? ` ${seaWarning(h.seaLand)}` : '';
    const at = { yours: y.floorC, its: pair.itsC, yoursS: t, itsS: theirs(pair.itsC, u), ...(s ? { lo: s.lo, hi: s.hi } : {}) };
    if (s && within(h.alike, y.floorC, u, pair.itsC)) return { k: 'year', text: `${who} is within what ${s.most ? 'most of ' : ''}this plant's typical places read, ${rangeText(s.lo, s.hi, u, 1)}. The place shown reads ${theirs(pair.itsC, u)}${h.from ? `, ${h.from}` : ''}.${sea}`, src: 'NASA POWER', at: { ...at, within: true } };
    const line = besideLine(h.alike, u, pair.itsC);
    return { k: 'year', text: `${who} is ${against(y.floorC, pair.itsC, YEAR_LOW, u, h.from)}.${line ? ` ${line}` : ''}${sea}`, src: 'NASA POWER', at };
  }
  const who = y.floorHeld ? `Your ${name} is held at ${t}.` : `Your ${possessive(name)} coldest night is ${t}.`;
  return { k: 'nearest', text: `${who} ${COLD_MONTH[0].toUpperCase()}${COLD_MONTH.slice(1)} is ${theirs(pair.itsC, u)}. ${o.on === 'plant' ? 'Its species page' : 'This page'} has no yearly lows, so the nearest figure is an average, not a coldest night.`, src: 'CHELSA' };
}

/** µmol/m²/s held for some hours, as mol/m²/day (/about/how's sum). */
export const molADay = (ppfd: number, hours: number) => (ppfd * hours * 3600) / 1e6;
const DAY = `mol/m²/day`;

/** The words that point to the flora's quotation, a link to it where they are drawn (round 436). */
export const FLORA_WORDS = "the flora's words on its habitat";
/** The space's light: a day's figure beside a day's figure, or the reading alone and what it lacks; null with no reading. */
export function lightBeside(o: { name: string; yours: BesideYours; habitat: BesideHabitat; lamp?: boolean; /** Round 432: whether the page quotes a flora on where the plant grows; not given off a species page, and then nothing is said of it. */ flora?: boolean }): Beside | null {
  const { yours: y, habitat: h } = o;
  if (y.ppfd == null) return null;
  const where = o.lamp ? "Your lamp's light" : `Light at your ${said(o.name)}`;
  const reading = `${y.ppfd}${UNIT_SPACE}µmol/m²/s`;
  if (y.lightHours == null) return { k: 'reading', text: `${where}: ${reading} when it was read. The habitat's figure is for a whole day, so setting the two side by side needs the hours of light a day.`, src: null };
  const mine = molADay(y.ppfd, y.lightHours).toFixed(1);
  const made = `${mine}${UNIT_SPACE}${DAY} (${reading} held for ${y.lightHours}${UNIT_SPACE}h)`;
  if (h.darkest == null) return { k: 'reading', text: `${where} comes to ${made}. The habitat's light is not in its figures, so nothing is set beside it.`, src: null };
  const its = h.darkest.toFixed(1), d = Math.round((Number(mine) - Number(its)) * 10) / 10;
  // Round 412 (the outside reviews of 25 December 2026): the two figures first, then how far apart they are, then what the
  // comparison cannot know. "23.8 less than the open sky" read as a shortfall to correct. A lamp does not change through the day.
  const apart = d === 0 ? 'The two are the same.' : `The two are ${Math.abs(d).toFixed(1)}${UNIT_SPACE}${DAY} apart.`;
  // Round 432: "Its shade in the wild is not known" stood on pages that quote a flora on where the plant grows.
  const unknown = `This comparison does not count shade${o.flora == null ? '' : o.flora ? `; ${FLORA_WORDS} are on this page` : '; how shaded it stands in the wild is not known here'}.${o.lamp ? '' : ' One reading can miss changes through the day.'}`;
  return { k: 'light', text: `${where} comes to ${made}. The open sky over its habitat gives ${its}${UNIT_SPACE}${DAY} in the darkest month. ${apart} ${unknown}`, src: 'CHELSA', at: { yours: Number(mine), its: Number(its), yoursS: `${mine}${UNIT_SPACE}${DAY}`, itsS: `${its}${UNIT_SPACE}${DAY}` } };
}

/** A lamp with its hours alone: its hours beside the habitat's day, shortest to longest (`dayLengths`). */
export function lampBeside(hours: number, days: ReadonlyArray<number>): Beside | null {
  if (!days.length) return null;
  return { k: 'lamp', text: `Your lamp is on ${hours}${UNIT_SPACE}h a day. Where this plant grows wild, the day is ${Math.min(...days).toFixed(1)} to ${Math.max(...days).toFixed(1)}${UNIT_SPACE}h long through the year.`, src: null };
}

/** Outdoors: the location's coldest month beside the habitat's, both CHELSA's averages. Its coldest nights are not read. */
export function outdoorsBeside(o: { coldMonthC: number; habitat: BesideHabitat; units: Units }): Beside | null {
  if (o.habitat.coldMonthC == null) return null;
  return { k: 'outdoors', text: `Your coldest month's average nightly low, ${theirs(o.coldMonthC, o.units)}, is ${against(o.coldMonthC, o.habitat.coldMonthC, COLD_MONTH, o.units)}.`, src: 'CHELSA', at: { yours: o.coldMonthC, its: o.habitat.coldMonthC, yoursS: theirs(o.coldMonthC, o.units), itsS: theirs(o.habitat.coldMonthC, o.units) } };
}
