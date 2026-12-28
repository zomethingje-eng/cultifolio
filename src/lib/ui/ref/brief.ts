/**
 * "Habitat in brief" (round 114; SPECIES 18 d): the six answers read aloud, one paragraph of fixed sentences filled from
 * the page's figures, in the HTML the server sends; and the page's title and description from the same figures.
 *
 * Rule 3: every sentence is fixed and filled by code, never written by hand or by a model; each says "in habitat" or "its
 * habitat", never "hardy to", "tolerates", "survives" or "needs". Rule 2: a sentence or clause whose figure is missing is
 * left out, never written as none or 0. Rule 1: each figure's source is on the line beneath, and every figure is the one
 * the six answers show, by the same rounding and the reader's units (`temp`, `rain`, `usdaRead`).
 *
 * The sentences, in order, each only when its figures are held (round 178, the review hand-off's 69: the mean of the
 * yearly lows first, the figure a zone is built on; the record low with its year; no "rarely", since one night in 100 is
 * three or four nights a year):
 * 1. "has a coldest night of the year averaging X at a typical spot (P), over N years." (the yearly lows' mean)
 * 2. "The lowest was X, in Y; the next lowest Z, in W" and the frost clause (`extremes.minAbs`; the yearly lows; the frost count)
 *    then "One night in 100 is colder than X, the cold floor." (`extremes.minP01`) and what the figures rest on where it is thin
 * 3. "That places its habitat in USDA zone Z and RHS B." (the hardiness the page shows)
 * 4. "Rain is X a year at the median across its range" and ", and N months bring under 5 mm"
 * 5. "The hottest 1 day in 100 at that spot reaches X." (`extremes.maxP99`)
 * 6. "Kew gives its climate as “P”; it is native to L." (Kew's climate field, quoted; the native list)
 * "In habitat, Name" opens whichever of 1 and 4 comes first.
 */
import { isPartSea, NO_FROST_READ } from '$core/extremes';
import { temp, rain, rainSay, ruleRain, type Units } from '$core/units';
import { usdaRead } from '$dossier/hardiness';
import { tooFewWords } from '$core/few-records';
import { lowNote } from '$core/low-note';
import { isHigh, rainTail, READS_HIGH } from '$core/rain-note';
import { yearLowsOf } from './cold-words';

type Month = { tmax: number; tmin: number; precipMm: number };
export interface BriefIn {
  name: string;
  months: readonly Month[] | null;
  annualRain?: { p50?: number | null } | null;
  /** Round 414: `high` where stations show that rain far too high; it is said at the figure. */
  gauges?: string | null;
  /** The daily extremes as the page shows them (null where none are shown: not read, set aside, or failed). */
  extremes?: { minP01: number; minAbs: number; maxP99: number; years: number; frostDaysPerYear: number; frostNights?: number; lows?: { from: number; t: ReadonlyArray<number | null> } } | null;
  hardiness?: { usda?: { meanC: number } | null; rhs?: { band: string } | null } | null;
  /** Kew's climate phrase, as Kew gives it ("desert or dry shrubland"). */
  kewClimate?: string | null;
  /** The native regions' names, as the header writes them. */
  native?: readonly string[];
  /** The record's source sentences, for the years each source line names. */
  src?: { normals?: string; extremes?: string } | null;
  /** Round 178: the typical spot's place ("Zhejiang, China") and the weather cell's land share where under 80%. */
  spot?: string | null;
  landFraction?: number | null;
  /** Round 178 (finding 69.14): a climate read from few records, or from records placed only to within `km` km. */
  few?: { records: number; cells: number } | null;
  coarse?: { km: number } | null;
  /** Round 178 (finding 69.6): the page has a habitat climate and no zone; the description says so. */
  noZone?: boolean;
  /** Round 395 (the owner's D229): the records, where they are too few for a zone. */
  tooFew?: number | null;
  /** Round 436: some of its records may be of planted ones: spots, not wild spots. */
  planted?: boolean;
}

/** The year a record low fell in, from the yearly lows (the same series), or null where none of them is it. */
export function lowYear(minAbs: number, lows: { from: number; t: ReadonlyArray<number | null> } | null | undefined): number | null {
  if (!lows) return null;
  const i = lows.t.findIndex((c) => c != null && Math.abs(c - minAbs) < 0.05);
  return i < 0 ? null : lows.from + i;
}
/** A run of the paragraph: plain, a figure (bold), or the name (italic). */
export type Run = { t: string; b?: true; i?: true };
export interface Brief { runs: Run[]; text: string; sources: string[] }

const minus = (s: string) => s.replace(/(^|[\s(])-(?=\d)/g, '$1−');
const t1 = (c: number, u: Units) => minus(temp(c, u, 1));

/** The places as one phrase: "Angola and Namibia"; past three, "A, B and N more regions". */
export function placesPhrase(xs: readonly string[]): string {
  if (xs.length <= 1) return xs.join('');
  if (xs.length <= 3) return `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
  return `${xs.slice(0, 2).join(', ')} and ${xs.length - 2} more regions`;
}

/** The frost count the Cold answer reads, or null where it is not held. */
const frostCount = (e: NonNullable<BriefIn['extremes']>) => e.frostNights ?? (Number.isFinite(e.frostDaysPerYear) ? Math.round(e.frostDaysPerYear * e.years) : null);

export function habitatBrief(b: BriefIn, u: Units): Brief | null {
  const m = b.months && b.months.length === 12 ? b.months : null;
  const e = b.extremes ?? null;
  if (!m && !e) return null;
  const runs: Run[] = [];
  const say = (t: string) => runs.push({ t });
  const fig = (t: string) => runs.push({ t, b: true });
  const sources: string[] = [];
  const src = (s: string) => { if (!sources.includes(s)) sources.push(s); };
  const opener = () => { say('In habitat, '); runs.push({ t: b.name, i: true }); };
  const powerYears = (() => {
    const l = e?.lows;
    if (l && l.t.length) return `${l.from}–${l.from + l.t.length - 1}`;
    const x = /daily (\d{4})\D(\d{4})/.exec(b.src?.extremes ?? '');
    return x ? `${x[1]}–${x[2]}` : null;
  })();
  const power = `NASA POWER${powerYears ? `, daily ${powerYears}` : ''}`;
  const chelsaYears = /CHELSA V2\.1 (\d{4})\D(\d{4})/.exec(b.src?.normals ?? '');
  const chelsa = chelsaYears ? `CHELSA V2.1, ${chelsaYears[1]}–${chelsaYears[2]}` : 'CHELSA V2.1';

  let opened = false;
  // 1. The mean of the yearly lows, the figure a USDA zone is built on (round 178; finding 69.8).
  if (e) {
    opener(); opened = true;
    const yl = yearLowsOf(e.lows);
    const meanC = yl?.mean ?? null; // round 355: the exact mean, the tile's own
    // Round 412: the mean too, the one low of the first sentence, which is all a phone shows of this paragraph.
    // Round 404: "reads warm" at the figure; the records behind it are a sentence of this paragraph (`few` below).
    const warm = lowNote(null, isPartSea(b.landFraction)), low = (c: number) => { fig(t1(c, u)); if (warm) say(` (${warm})`); };
    const at = `at a typical spot${b.spot ? ` (${b.spot})` : ''}`;
    if (yl && meanC != null) {
      say(' has a coldest night of the year averaging '); low(meanC); say(` ${at}, over ${yl.n} years. `);
      // 2. The lowest with its year, the next lowest, and the frost (finding 69.5).
      say('The lowest was '); low(e.minAbs);
      const y = lowYear(e.minAbs, e.lows);
      if (y != null) say(`, in ${y}`);
      const next = y != null && yl.next && yl.low.year === y ? yl.next : null;
      if (next) say(`; the next lowest ${t1(next.c, u)}, in ${next.year}`);
    } else {
      say(` had a lowest night of `); low(e.minAbs); say(` in ${e.years} years of records ${at}`);
    }
    src(power);
    // The frost its own sentence after the two years, so it is never read as the next lowest year's.
    const frost = frostCount(e);
    const ownLine = !!(yl && meanC != null);
    if (frost === 0 && isPartSea(b.landFraction)) say(ownLine ? `. ${NO_FROST_READ[0].toUpperCase()}${NO_FROST_READ.slice(1)} in those years` : `, with ${NO_FROST_READ}`);
    else if (frost === 0) say(ownLine ? '. No frost nights in those years' : ', with no frost nights');
    // Round 182 (68.36): a total over 44 years read as a year's ("with 6,279 frost nights"): a year's share where it is one
    // or more a year, the count in those years where it is rarer.
    else if (frost != null && e.years > 0 && frost / e.years >= 1) say(`${ownLine ? '. Frost' : ', with frost'} on about ${Math.round(frost / e.years).toLocaleString('en-GB')} night${Math.round(frost / e.years) === 1 ? '' : 's'} a year`);
    else if (frost != null) say(ownLine ? `. ${frost.toLocaleString('en-GB')} frost night${frost === 1 ? '' : 's'} in those years` : `, with ${frost.toLocaleString('en-GB')} frost night${frost === 1 ? '' : 's'} in those years`);
    say('. ');
    say('One night in 100 is colder than '); fig(t1(e.minP01, u)); say(', the cold floor. ');
    if (b.landFraction != null && isPartSea(b.landFraction)) say(`The weather cell they are read at is ${Math.round(b.landFraction * 100)}% land, and a cell part sea reads its nights warmer. `);
  }
  // What the figures rest on, where it is thin (finding 69.14).
  if (b.coarse && (m || e)) say(`Read from records placed only to within ${b.coarse.km}\u00a0km. `);
  else if (b.few && (m || e)) say(`Read from only ${b.few.records.toLocaleString('en-GB')} ${b.planted ? '' : 'wild '}spot${b.few.records === 1 ? '' : 's'} in ${b.few.cells.toLocaleString('en-GB')} cell${b.few.cells === 1 ? '' : 's'}${b.tooFew ? ', too few for a zone' : ''}. `);
  // 3. The hardiness of the habitat, as the page shows it.
  const zone = e && b.hardiness?.usda ? usdaRead(b.hardiness.usda, e.lows).zone : null;
  const band = e && b.hardiness?.rhs ? b.hardiness.rhs.band : null;
  if (zone || band) {
    say('That places its habitat in ');
    if (zone) fig(`USDA zone ${zone}`);
    if (zone && band) say(' and ');
    if (band) fig(`RHS ${band}`);
    say('. ');
  }
  // 4. The rain.
  if (m) {
    const added = m.reduce((s, x) => s + x.precipMm, 0);
    const across = b.annualRain?.p50 != null;
    const mm = across ? b.annualRain!.p50! : added;
    const dry = m.filter((x) => x.precipMm < 5).length;
    const how = across ? ' at the median across its range' : ', its monthly medians added';
    // Round 182 (68.21, 68.40): "inches" in full, and the dry-month rule's threshold in the reader's unit with its own figure.
    if (!opened) { opener(); opened = true; say(' gets '); fig(`${rainSay(mm, u)}`); say(` of rain a year${how}${isHigh(b) ? ` (${READS_HIGH})` : ''}`); }
    else { say('Rain is '); fig(`${rainSay(mm, u)} a year`); say(`${isHigh(b) ? ` (${READS_HIGH})` : ''}${how}`); }
    if (dry) say(`, and ${dry} month${dry === 1 ? '' : 's'} bring${dry === 1 ? 's' : ''} under ${ruleRain(5, u)}`);
    say('. ');
    src(chelsa);
  }
  // 5. The hottest day in 100.
  if (e) { say('The hottest 1 day in 100 at that spot reaches '); fig(t1(e.maxP99, u)); say('. '); }
  // 6. Kew's phrase and the native list.
  const kew = b.kewClimate?.trim() || null;
  const native = b.native?.length ? placesPhrase(b.native) : null;
  const stop = native?.endsWith('.') ? '' : '.'; // round 399: "Canary Is." ends the sentence itself
  // Round 182 (68.26, 68.33 (4)): the field is Kew's climate, quoted; "Kew places it in temperate" added a noun Kew did not write.
  if (kew && native) say(`Kew gives its climate as “${kew}”; it is native to ${native}${stop}`);
  else if (kew) say(`Kew gives its climate as “${kew}”.`);
  else if (native) say(`It is native to ${native}${stop}`);
  if (kew || native) src('Kew, Plants of the World Online');
  // Tidy the runs: no trailing space, adjacent plain runs joined.
  const out: Run[] = [];
  for (const r of runs) { const last = out[out.length - 1]; if (last && !last.b && !last.i && !r.b && !r.i) last.t += r.t; else out.push({ ...r }); }
  if (out.length) out[out.length - 1].t = out[out.length - 1].t.trimEnd();
  return { runs: out, text: out.map((r) => r.t).join(''), sources };
}

/**
 * The title's words after the names (round 178, findings 69.4 and 69.12; SPECIES 18 d before): the search words kept and
 * attached to the habitat, so "hardiness zone" never follows the plant's name without "habitat" before it; null where the
 * page holds neither a zone nor its nights, so the title stays as round 103 makes it.
 */
export function titleWords(o: { hardiness: boolean; extremes: boolean }): string | null {
  if (!o.hardiness && !o.extremes) return null;
  return o.hardiness ? 'habitat hardiness zone and climate' : 'habitat climate and coldest night';
}
/** The title: the name, the English name in brackets where the whole stays within `TITLE_FIT` characters, then the words. */
export const TITLE_FIT = 70;
export function coldTitle(name: string, common: string | null, words: string): string {
  const full = `${name}${common ? ` (${common})` : ''}: ${words}`;
  return full.length <= TITLE_FIT || !common ? full : `${name}: ${words}`;
}

/**
 * The description from the same figures (round 188; the review hand-off's 73.6): the zone first, as the title promises
 * it, then the cold floor in both units, since a search engine keeps one copy of the page for every reader, then the
 * rain: "Acer palmatum in habitat: USDA zone 8a (NASA POWER); 1 night in 100 below −10.9 °C (12.4 °F; NASA POWER), lowest
 * … ; 1,656 mm of rain a year (CHELSA)." At most 160 characters (SPECIES 18 d): too long, the cold line loses its lowest
 * night and frost first, then the rain; the zone stays. Each figure keeps its source in brackets (rule 1).
 */
export function briefDescription(b: BriefIn, u: Units): string | null {
  const m = b.months && b.months.length === 12 ? b.months : null;
  const e = b.extremes ?? null;
  if (!m && !e) return null;
  const zone = e && b.hardiness?.usda ? usdaRead(b.hardiness.usda, e.lows).zone : null;
  const band = e && b.hardiness?.rhs ? b.hardiness.rhs.band : null;
  const head = zone ? `USDA zone ${zone} (NASA POWER)` : band ? `habitat RHS ${band} (NASA POWER)` : e && b.tooFew ? tooFewWords(b.tooFew, b.planted) : e && b.noZone ? (isPartSea(b.landFraction) ? 'no hardiness zone, nights read warm' : 'no hardiness zone derived') : null; // round 398: a search engine prints this line away from the page
  let coldFull: string | null = null, coldShort: string | null = null;
  if (e) {
    const frost = frostCount(e);
    const n = e.lows ? e.lows.t.filter((x) => x != null).length : e.years;
    const other: Units = u === 'us' ? 'metric' : 'us';
    const floor = `1 night in 100 below ${t1(e.minP01, u)} (${t1(e.minP01, other)}; NASA POWER)`;
    coldShort = floor;
    coldFull = `${floor}, lowest ${t1(e.minAbs, u)} in ${n} years${frost === 0 ? `, ${isPartSea(b.landFraction) ? NO_FROST_READ : 'no frost'}` : frost != null ? `, ${frost.toLocaleString('en-GB')} frost night${frost === 1 ? '' : 's'}` : ''}`;
  }
  let wet: string | null = null;
  if (m) {
    const across = b.annualRain?.p50 != null;
    const mm = across ? b.annualRain!.p50! : m.reduce((s, x) => s + x.precipMm, 0);
    // The monthly medians added are the median year's total, and said so (round sixty-seven; triage-66 N11).
    wet = across ? `${rainSay(mm, u)} of rain a year (CHELSA${rainTail(isHigh(b))})` : `${rainSay(mm, u)} of rain in the median year (CHELSA)`;
  }
  const line = (xs: Array<string | null>) => `${b.name} in habitat: ${xs.filter(Boolean).join('; ')}.`;
  const tries = [[head, coldFull, wet], [head, coldShort, wet], [head, coldFull], [head, coldShort], [head, wet], [head]];
  for (const t of tries) if (t.some(Boolean) && line(t).length <= 160) return line(t);
  return line([head ?? coldShort ?? wet]);
}

/**
 * Round 265 (UX-3's round 109, item 3): the brief's first sentence, whole, and the rest, for a phone's "more". The brief's
 * own sentences end ". " in a plain run (`say`); a figure (bold) or a name (italic) never ends one, so "4.5 °C" or
 * "subsp." is never taken for an end. Nothing is rewritten: the two parts joined are the runs as made. No end found:
 * the whole brief is the first part.
 */
export function firstSentence<R extends { t: string; b?: boolean; i?: boolean }>(runs: R[]): { first: R[]; rest: R[] } {
  for (let k = 0; k < runs.length; k++) {
    const r = runs[k];
    if (r.b || r.i) continue;
    const at = r.t.indexOf('. ');
    if (at < 0) continue;
    const head = r.t.slice(0, at + 1), tail = r.t.slice(at + 2);
    const first = [...runs.slice(0, k), { ...r, t: head }];
    const rest = [...(tail ? [{ ...r, t: tail }] : []), ...runs.slice(k + 1)];
    return rest.some((x) => x.t.trim()) ? { first, rest } : { first: runs, rest: [] };
  }
  return { first: runs, rest: [] };
}
