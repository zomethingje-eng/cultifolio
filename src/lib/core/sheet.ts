/**
 * The cultivation sheet: the habitat figures a grower compares a bench with,
 * each with its source, and the readings two fixed rules make of the rain and
 * temperature curves, each labelled as a reading. Every row states its
 * sentence and where the sentence came from. Nothing on the sheet says what
 * the plant does, wants or tolerates, or what to do to it: those are practice,
 * and the sheet keeps to what was derived.
 *
 * Inputs: the dossier's median year at the habitat (CHELSA, across the
 * envelope cells), optionally its 10th and 90th percentile years, the
 * extremes (NASA POWER at a typical spot in the range), and the care archetype, which
 * supplies one figure: a convention for growing the group indoors, with no source,
 * shown apart from the habitat's figures and never changing the cold floor (round
 * sixty; self-review 3).
 */
import { COARSE_KM } from './coarse';
import { NO_GBIF_CLIMATE } from './no-gbif';
import { frostWording } from './extremes';
import { lowNoteOf } from './low-note';
import { spotIn } from './spot-words';
import { MON3 } from './months';
import { MON, runs, forReader, sideUnknown, atHabitat } from './runs';
export { runs, forReader };
import { lapseCause, causeSentence, causeTag, causeShort, type LapseCause } from './lapse';
import { archFor, type ArchGuess, type KewWords } from './arch';
import { temp, deltaT, rain, rainSay, ruleRain, ruleDeltaT, METRIC, type Units } from './units';

export interface Month {
  tmax: number;
  tmin: number;
  tmean: number;
  precipMm: number;
  dli?: number;
  rh?: number;
}
export interface Extremes {
  minAbs: number;
  minP01: number;
  maxP99: number;
  frostDaysPerYear: number;
  frostNights?: number;
  years: number;
  lapseAppliedM?: number;
}
export interface SheetInput {
  scientific: string;
  /**
   * The dossier's climate status when it is not ok, so a note can say which kind of absence it is. `unchecked`: a page
   * without a GBIF key (round seventy-nine; `$core/no-gbif`), whose climate is stored as pending: GBIF's records were not
   * asked, so it was not checked, and says why.
   */
  climateStatus?: 'ok' | 'pending' | 'refused' | 'none' | 'unchecked';
  /** How much of the weather cell the cold is read at is land (round 376: `frostWording`). */
  landFraction?: number | null;
  /** 10th and 90th percentile of the per-cell annual rain totals, when the dossier carries them. */
  annualP10?: number | null;
  annualP90?: number | null;
  /** The median of the per-cell annual rain totals, when the dossier carries it (round sixty-three). */
  annualP50?: number | null;
  /** Round 414: `high` where weather stations show the habitat's rain far too high; every sentence that prints the year's rain says so. */
  gauges?: string | null;
  family?: string | null;
  /**
   * Kew's own description of the species (the dossier's `distribution.kew`): a care group is taken only where its
   * lifeform agrees (`archFor`; round eighty-one, the owner's decision on review D2). Left out, no group is taken.
   */
  kew?: KewWords | null;
  /** The median year across the grid cells of the range. */
  months?: Month[] | null;
  /** The 10th and 90th percentile years, when the dossier carries them: the range the species is recorded in. */
  p10?: Pick<Month, 'tmin' | 'dli'>[] | null;
  p90?: Pick<Month, 'tmin' | 'dli'>[] | null;
  extremes?: Extremes | null;
  /** Why there are no extremes, when there are none: 'refused' (the source did not answer when the dossier was built) is said as not checked, never as none on file (round sixteen, 7). */
  extremesStatus?: 'ok' | 'none' | 'refused' | 'skipped' | 'sea' | 'lapse' | 'coarse' | null;
  /**
   * The series set aside, when `extremesStatus` is 'lapse' (the dossier's `extremesLapse`, a sheet's copy of it): its
   * cause is read from it and the months, and said (round eighty-four). Left out, the words say only that it was set aside.
   */
  extremesLapse?: { minAbs: number; minP01?: number; lapseAppliedM?: number } | null;
  /** Round 395: the records the climate rests on, said with its lows where they are few. */
  records?: number | null;
  /** Round 436: the page says some of its records may be of planted ones, so its count is of spots and not of wild ones. */
  planted?: boolean;
  /** Round 442: the page's note says the spot its cold is read at lies outside Kew's words for the range. */
  outside?: boolean;
  /** Habitat latitude (the map marker's), for the hemisphere. */
  lat?: number | null;
  /** The grower's latitude, if known: the one-sentence shorts print months for that hemisphere. */
  readerLat?: number | null;
  /** The months printed bare, where the page has said once whose they are (round 380: Compare): the habitat's own, or with `readerLat` the reader's (round 407). */
  habitatCalendar?: boolean;
  /** The reader's units; every figure in every sentence follows it. Metric when unset. */
  units?: Units;
}

export interface Row {
  /** The card this row belongs in. */
  card: string;
  k: string;
  s: string;
  why: string;
  /** Rests on this species' own habitat figures (as opposed to the archetype table). */
  hab: boolean;
  /**
   * The row in one sentence, written by the same rule at the same moment as
   * the row, so a condensed note is the rows and can never say something the
   * cards do not. Absent when the row is not worth a sentence in a summary.
   */
  short?: string;
  /**
   * The same sentence in a grower's words, fact first, and the rule and source it rests on apart, for the page to set in
   * grey after it (round fifty-eight; the first-impression review). Written by the same rule at the same moment as `s`
   * and `short`; a reading of the figures, never advice.
   */
  /** Round 265: `closed`, the season in a phrase with no figure, for the year's row on a phone (closed-lines.ts). */
  plain?: { lead: string; rule: string; closed?: string };
}

export interface Year {
  /**
   * What the rain rule read: a wet season in the cooler ('winter') or the warmer part of the year ('summer'), or neither ('even'); 'cool'
   * when there was no rainy season to read and the temperature rule named the cooler half instead. 'rainy' (round 427; the reviewer's
   * reply 131, 6): in the tropics, a wet season on average cooler than the dry months whose coldest month is a dry one: not a winter.
   * Round 436: nor is a cooler wet season anywhere, where under `WINTER_RAIN` of the rain falls in the winter half of the year; and
   * round 437 (the reviewer's reply 138): a warmer one is 'summer' only where that share or more falls in the summer half.
   */
  grow: 'winter' | 'summer' | 'even' | 'cool' | 'rainy';
  /** Round 436: the share of the rain that falls in the winter half of the year, where 'rainy' is for its being under `WINTER_RAIN`. */
  winterRain?: number;
  /** Round 437: the share that falls in the summer half, where a wet season warmer than the year is 'rainy' for its being under `WINTER_RAIN`. */
  summerRain?: number;
  /** Under 120 mm a year: no rainy season to read. `growMonths` then holds the temperature rule's reading, the cooler half. */
  fog: boolean;
  /**
   * The wet season the rule would call winter has a month whose mean nightly low is below 0 °C: no growing
   * season is read from it (round seventy-two; triage F1: 72 pages, Rubus parviflorus's "winter growing season" at a
   * wet-season mean of 4.1 °C, Colchicum kurdicum's at −4.9 °C). `grow` still says which half of the year the rain
   * falls in; every surface that names a growing season, and Today's resting months, read this first.
   */
  frozen: boolean;
  /** The wet months, habitat time, whose mean nightly low is below 0 °C (empty unless `frozen`). */
  frozenMonths: number[];
  /** 70% of the rain takes eight months or more: no short rainy season is read (a long rainy season may still be one). */
  spread: boolean;
  /** The rain has a sharp season but the temperature curve is flat (under 4 °C between the warmest and coldest month): the growing-season rule infers nothing from it. */
  flat: boolean;
  /** Under 120 mm and a flat curve too: no rainy season to read and no cooler half worth naming; `growMonths` is empty. */
  none: boolean;
  /**
   * Whether the months may be shifted six months for the other hemisphere. A flat temperature curve, or a habitat within
   * 10° of the equator, has no thermal season to reverse, so the shift rule does not apply and the months stay the habitat's.
   */
  shiftable: boolean;
  /** Habitat months (1–12) the reading names, in habitat time. May be two runs (a bimodal season). */
  growMonths: number[];
  /** The same months shifted six months, for the opposite hemisphere. */
  shifted: number[];
  south: boolean;
  wetMm: number;
  annualMm: number;
  /** Round 414: weather stations show that rain far too high (`$climate/rain-gauges`); set by the sheet, from its climate. */
  high?: true;
  /** Mean temperature of the wet months and of the year, and the year's range, °C. */
  wetT: number;
  meanT: number;
  rangeT: number;
  driest: number;
  wettest: number;
}

/** The tropics: a habitat nearer the equator than this, its latitude read to the tenth, as a rounded page gives it (so the page, the index and the page's own data agree). */
export const TROPICS_DEG = 23.5;
/** The share of the year's rain that the six months of winter hold, at least, where a wet season is called wet winters (round 436), and the six of summer, wet summers (round 437). */
export const WINTER_RAIN = 0.55;
const inTropics = (lat: number | null | undefined): boolean => lat != null && Math.round(Math.abs(lat) * 10) / 10 < TROPICS_DEG;

export const mon = (m: number) => MON[(m - 1 + 12) % 12];

/**
 * Every month whose figure shows the same as the highest (or lowest) as printed, calendar order, 0-based. A tie names every
 * month it holds: "warmest day 22 °C in January" was said of a year whose February was as warm, on every surface (round
 * sixty-one; visitor 5). `fmt` is the surface's own formatter, so a tie is a tie in what the reader sees.
 */
export function tiedMonths(values: number[], hi: boolean, fmt: (v: number) => string = (v) => String(v)): number[] {
  if (!values.length) return [];
  const best = values.reduce((b, v, i) => ((hi ? v > values[b] : v < values[b]) ? i : b), 0);
  const shown = fmt(values[best]);
  return values.map((v, i) => (fmt(v) === shown ? i : -1)).filter((i) => i >= 0);
}

/** Months by 0-based index as words: "January", "January and February", "Jan, Feb and Mar"; "every month" for all twelve. */
export function monthNames(idx: number[], style: 'long' | 'short' = 'long'): string {
  if (idx.length >= 12) return 'every month';
  const xs = idx.map((i) => (style === 'long' ? MON : MON3)[((i % 12) + 12) % 12]);
  return xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
}

/** The long form of `runs`, kept under its old name. */
export const span = (ms: number[]) => runs(ms, 'long');


/**
 * The growing year: what two fixed rules read from the rain and temperature
 * curves of the median year. The rain rule: the wet season is the smallest
 * set of months carrying 70% of the median year's rain; a wet season cooler than the
 * year's mean is called winter (in the tropics only where the coldest month,
 * by its mean nightly low, is a wet one), warmer summer. Eight or more wet months is no
 * season; so is a flat temperature curve (under 4 °C of range), whatever the
 * rain does; under 120 mm a year there is no rainy season to read at all, and
 * the temperature rule names the cooler half instead. A reading of curves.
 */
export function growingYear(months: Month[], lat: number | null | undefined): Year | null {
  if (months.length !== 12) return null;
  const annual = months.reduce((a, m) => a + m.precipMm, 0);
  const wettest = months.reduce((b, m, i) => (m.precipMm > months[b].precipMm ? i : b), 0) + 1;
  const driest = months.reduce((b, m, i) => (m.precipMm < months[b].precipMm ? i : b), 0) + 1;
  const order = [...months.keys()].sort((a, b) => months[b].precipMm - months[a].precipMm);
  let wet: number[] = [];
  let cum = 0;
  for (const i of order) {
    wet.push(i + 1);
    cum += months[i].precipMm;
    if (annual > 0 && cum >= annual * 0.7) break;
  }
  wet.sort((a, b) => a - b);
  const meanT = months.reduce((a, m) => a + m.tmean, 0) / 12;
  const rangeT = Math.max(...months.map((m) => m.tmean)) - Math.min(...months.map((m) => m.tmean));
  const fog = annual < 120;
  let none = false;
  if (fog) {
    // The cooler six months, but only when they are cooler: with every month within a degree of every other the six
    // are chosen by calendar order alone, which is not a season, and the rule names none.
    const byT = [...months.keys()].sort((a, b) => months[a].tmean - months[b].tmean);
    const coolT = byT.slice(0, 6).reduce((a, i) => a + months[i].tmean, 0) / 6;
    const warmT = byT.slice(6).reduce((a, i) => a + months[i].tmean, 0) / 6;
    none = warmT - coolT < 1;
    wet = none ? [] : byT.slice(0, 6).map((i) => i + 1).sort((a, b) => a - b);
  }
  const wetT = wet.length ? wet.reduce((a, m) => a + months[m - 1].tmean, 0) / wet.length : meanT;
  const wetMm = wet.reduce((a, m) => a + months[m - 1].precipMm, 0);
  const spread = !fog && wet.length >= 8;
  const flat = !fog && !spread && rangeT < 4;
  // Winter or summer by the wet season's mean against the year's: within half a degree neither word is earned, and the
  // season is called even rather than given a half of the year it does not have.
  const coldest = (ms: number[]) => Math.min(...ms.map((m) => months[m - 1].tmin));
  const dryMonths = [...months.keys()].map((i) => i + 1).filter((m) => !wet.includes(m));
  // Round 436: nor is it winter where less than `WINTER_RAIN` of the rain falls in the winter half of its year, October to March north of
  // the equator (Aloe vera's 51%, in January to April and again in July and August): two rains a year, or a spring one.
  const winterRain = annual > 0 ? months.reduce((a, m, i) => a + ((i < 3 || i > 8) !== (lat ?? 0) < 0 ? m.precipMm : 0), 0) / annual : 0;
  // Without a latitude there is no telling which half is winter's, and the word stands. One with freezing nights loses the word as any other and keeps its frost (220 pages; the reviewer's reply 137).
  const tropical = inTropics(lat) && coldest(dryMonths) < coldest(wet), split = !tropical && lat != null && winterRain < WINTER_RAIN;
  const cooler: Year['grow'] = tropical || split ? 'rainy' : 'winter';
  // Round 437: and no summer is read where under the same share falls in the summer half, in the tropics or out of them (217 pages).
  const summerRain = 1 - winterRain, warmSplit = lat != null && annual > 0 && summerRain < WINTER_RAIN;
  const grow: Year['grow'] = fog ? 'cool' : spread || flat ? 'even' : wetT < meanT - 0.5 ? cooler : wetT > meanT + 0.5 ? (warmSplit ? 'rainy' : 'summer') : 'even';
  // The cooler wet season only: a summer wet season whose shoulder month dips below freezing (Echinocereus coccineus's December at
  // −0.5 °C beside a May to October monsoon) is still the warm half's rain, and 40 pages would lose a true reading.
  const warm = wetT > meanT;
  const frozenMonths = grow === 'winter' || (grow === 'rainy' && !warm) ? wet.filter((m) => months[m - 1].tmin < 0) : [];
  const frozen = frozenMonths.length > 0;
  const south = (lat ?? 0) < 0;
  const shiftable = !none && !flat && rangeT >= 4 && Math.abs(lat ?? 40) >= 10;
  const shifted = shiftable ? wet.map((m) => ((m + 5) % 12) + 1).sort((a, b) => a - b) : wet;
  return { grow, ...(grow === 'rainy' && warm ? { summerRain } : grow === 'rainy' && split ? { winterRain } : {}), fog, frozen, frozenMonths, none, shiftable, spread, flat, growMonths: wet, shifted, south, wetMm, annualMm: annual, wetT, meanT, rangeT, driest, wettest };
}

// The reader's units, set at the top of cultivationSheet() from its input and read by every formatter below: one
// setting, so a card and its short form are never in different units. Metric until a sheet says otherwise.
let U: Units = METRIC;
const T = (c: number) => temp(c, U, 0);
const T1 = (c: number) => temp(c, U, 1);
const DT = (dc: number) => deltaT(dc, U, 1);
const RAIN = (mm: number) => rainSay(mm, U); // round 182 (68.21): "inches" in full in a sentence

/**
 * The cold figure a page leads with, with its provenance. `habitat` is the 1st-percentile night when the daily extremes
 * are on file (`kind: 'night'`, a cold floor), else the coldest month's mean night from CHELSA (`kind: 'mean'`, named
 * as what it is and never as a floor). Nothing else stands in: the care groups' indoor conventions, which had no source,
 * were removed in round eighty-one (the owner's decision), so a species with no habitat figure has no cold figure.
 */
export interface ColdFloor {
  habitat: number;
  kind: 'night' | 'mean';
  s: string;
  short: string;
  hab: boolean;
  plain: { lead: string; rule: string; closed?: string };
}
/**
 * Why there is no daily extremes series, as its own sentence: a refusal is "not checked", never an absence (rule 2). A set
 * of extremes set aside names the cause that applied (round eighty-four; D1, S1, A3, B2): `cause` from the dossier's
 * `extremesLapse` (`lapseCause`); without it (a sheet built before) only that they were set aside.
 */
const extremesWhy = (exStatus?: SheetInput['extremesStatus'], cause?: LapseCause | null): string =>
  exStatus === 'refused' ? 'The daily extremes were not checked: NASA POWER did not answer when this page was built.' : exStatus === 'skipped' ? 'The daily extremes were not asked for when this page was built.' : exStatus === 'sea' ? 'The daily extremes were read at a weather cell that is mostly sea and are not used.' : exStatus === 'coarse' ? `The daily extremes were not derived: this climate rests on records placed only to within ${COARSE_KM}\u00a0km, and a cold floor is read at one point, which such records cannot fix.` : exStatus === 'lapse' ? (cause ? `The daily extremes were read and set aside: ${causeSentence(cause, U)}.` : 'The daily extremes were read and set aside; the species page says why.') : 'No daily extremes are on file.';
/**
 * Why a page, compare or the share card has no floor to print, in the few words the glance row gives beside the mean
 * nightly low (rule 2: a refusal is "not checked", a skip "not asked for"). One wording for every surface (round
 * sixty-two; visitor-words 11: the card gave no reason at all); a set-aside series by its own cause (round eighty-four).
 */
export const extremesWhyTag = (exStatus?: string | null, cause?: LapseCause | null, units: Units = METRIC): string =>
  exStatus === 'refused' ? 'extremes not checked' : exStatus === 'skipped' ? 'extremes not asked for' : exStatus === 'sea' ? 'extremes not used (sea cell)' : exStatus === 'coarse' ? `extremes not derived (records placed to ${COARSE_KM}\u00a0km)` : exStatus === 'lapse' ? causeTag(cause ?? null, units) : 'no extremes series';
/** The same as a clause for a sentence, in a grower's words; exported for a plant's page, which says it beside its own figures. */
export const extremesWhyShort = (exStatus?: SheetInput['extremesStatus'], cause?: LapseCause | null, units: Units = U): string =>
  exStatus === 'refused' ? 'the daily extremes were not checked' : exStatus === 'skipped' ? 'the daily extremes were not asked for' : exStatus === 'sea' ? 'the daily extremes fell on a sea cell and are not used' : exStatus === 'coarse' ? `the records are placed only to within ${COARSE_KM}\u00a0km, so no floor is derived` : exStatus === 'lapse' ? causeShort(cause ?? null, units) : 'no daily extremes on file';
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
// The third and sixth places (the group, the climate status) are kept for callers written before round eighty-one: a
// care group gives no figure since then, so neither changes the answer.
export function coldFloor(m: Month[] | null, ex: Extremes | null, _group?: ArchGuess | null, units: Units = U, exStatus?: SheetInput['extremesStatus'], _climateStatus?: SheetInput['climateStatus'], setAside?: SheetInput['extremesLapse'], outside?: boolean): ColdFloor | null {
  U = units;
  if (ex) {
    const f = ex.minP01, at = spotIn(outside);
    return { habitat: f, kind: 'night', s: `Cold floor: ${T1(f)}, which is the 1st-percentile night over ${ex.years} years ${at} (NASA POWER).`, short: `Cold floor (1 night in 100) ${T1(f)}, ${at} (NASA POWER).`, hab: true, plain: { lead: `Cold floor ${T1(f)}: one night in a hundred ${at} is colder.`, rule: `NASA POWER, ${ex.years} years` } };
  }
  if (m) {
    // A month's mean night is not a floor: it is the mean of a month's lows, above the nights a floor is read from. Headed
    // "Cold floor" over a sea notice that printed a colder figure, it told a grower the coast was safer than it is (round
    // thirty-seven, R1-2). It is named as what it is wherever it stands in, and why there are no extremes is its own
    // sentence, so the figure's sentence keeps its verb (round sixty; words 9).
    const i = m.reduce((b, x, j) => (x.tmin < m[b].tmin ? j : b), 0);
    const f = m[i].tmin;
    // Every month that ties for the coldest night, as printed (round sixty-one; visitor 5).
    const at = monthNames(tiedMonths(m.map((x) => x.tmin), false, T1));
    const cause = exStatus === 'lapse' && setAside ? lapseCause({ months: m, extremes: setAside }) : null;
    // The floor's state in the glossary's words, never "none read" of extremes that were read (round eighty-five; W13, S8):
    // set aside where the checks set them aside, not checked or not asked where the source did not answer or was skipped.
    const state = exStatus === 'lapse' || exStatus === 'sea' ? 'set aside' : exStatus === 'coarse' ? 'not derived' : exStatus === 'refused' ? 'not checked' : exStatus === 'skipped' ? 'not asked' : 'none on file';
    return { habitat: f, kind: 'mean', s: `Cold floor: ${state}. The nearest figure is ${T1(f)}, the coldest month's mean nightly low, ${at}, in the median year (CHELSA); a month's mean of its nightly lows is warmer than the nights a floor is read from. ${extremesWhy(exStatus, cause)}`, short: `Coldest month, mean nightly low ${T1(f)} (CHELSA; no floor read).`, hab: true, plain: { lead: `Coldest month, mean nightly low ${T1(f)}, not a cold floor: ${extremesWhyShort(exStatus, cause, U)}.`, rule: 'CHELSA' } };
  }
  return null;
}

/**
 * Months tied for a place: "wettest month March at 40 mm", or "wettest months (3 at 40 mm)" when several share the figure
 * as printed, and nothing named at all when every month does (round sixty; words 20: "wettest January at 0 mm, driest
 * January at 0 mm" named one of seven tied months).
 */
/** Round 412: a month moved to the reader's calendar with the habitat's own beside it, "January (July there)"; alone where the two are one. */
export const monthThere = (moved: string, own: string): string => (moved === own ? moved : `${moved} (${own} there)`);

function extremeMonths(m: Month[], idx: number, fmt: (v: number) => string, word: 'wettest' | 'driest', by = 0): string {
  const v = fmt(m[idx].precipMm);
  const n = m.filter((x) => fmt(x.precipMm) === v).length;
  return n > 1 ? `${word} months (${n} at ${v})` : `${word} month ${monthThere(mon(idx + 1 + by), mon(idx + 1))} at ${v}`;
}

export function cultivationSheet(input: SheetInput): { rows: Row[]; arch: ArchGuess | null; year: Year | null; floor: ColdFloor | null } {
  U = input.units ?? METRIC;
  const rows: Row[] = [];
  const add = (card: string, k: string, s: string, why: string, hab = false, short?: string, plain?: Row['plain']) => rows.push({ card, k, s, why, hab, short, plain });
  const guess = archFor(input.scientific, input.family, input.kew);
  let floorOut: ColdFloor | null = null;
  const m = input.months && input.months.length === 12 ? input.months : null;
  const p10 = input.p10 && input.p10.length === 12 ? input.p10 : null;
  const p90 = input.p90 && input.p90.length === 12 ? input.p90 : null;
  const ex = input.extremes ?? null;
  const year = m ? growingYear(m, input.lat) : null;
  if (year && input.gauges === 'high') year.high = true;
  const dlis = m ? m.map((x) => x.dli).filter((x): x is number => x != null) : [];
  const ENV = 'median year across the grid cells of the range, CHELSA';
  // The median year's total said as that in every sentence, the long one of the season reading too: it said "a year"
  // beside the top card's other figure, the cells' own median (round sixty-seven; triage-66 N11, S-F3).
  const ENV_YEAR = 'across the grid cells of the range, CHELSA';

  /* ---- its year ---- */
  if (m && year) {
    // Round 182 (68.34): the share the two figures give, never a fixed "70%" beside figures that work out to 72%.
    const wetPct = year.annualMm > 0 ? Math.round((year.wetMm / year.annualMm) * 100) : 0;
    const home = year.south ? 'southern' : 'northern';
    const away = year.south ? 'northern' : 'southern';
    const at = runs(year.growMonths);
    const shifted = runs(year.shifted);
    const reader = runs(forReader(year, input.readerLat));
    const readerSide = input.readerLat != null && input.readerLat < 0 ? 'southern' : 'northern';
    // Round 380 (the reviewer's reply 91): a reader who has not said where they grow reads the habitat's own months, with its
    // hemisphere named; until then they were read as northern. `habitatCalendar` prints them bare, where the page has said once
    // whose months every row holds.
    const bare = !!input.habitatCalendar;
    // Round 407: how far the reader's calendar is from the habitat's, by the shift rule; 0 while their side is not known.
    const by = year.shiftable && input.readerLat != null && (input.readerLat < 0) !== year.south ? 6 : 0;
    const unsaid = sideUnknown(year, input.readerLat);
    const nearEq = Math.abs(input.lat ?? 40) < 10;
    // The rule the code applies, said as that rule: under 4 °C of range, or within 10° of the equator, the shift does not
    // apply. "No thermal season there there" asserted a fact of an 8 °C curve that only its latitude was tested for
    // (round sixty; words 8).
    const hemi = year.shiftable
      ? `Months are the habitat's, ${home} hemisphere; shifted six months for a ${away}-hemisphere collection: ${shifted}.`
      : nearEq
        ? `Months are the habitat's, ${home} hemisphere. The habitat lies within 10° of the equator, where the shift rule does not apply, so they are not shifted for a collection elsewhere.`
        : `Months are the habitat's, ${home} hemisphere. The temperature curve moves under ${ruleDeltaT(4, U)} between the warmest and coldest month, where the shift rule does not apply, so they are not shifted for a collection elsewhere.`;
    // What the reader-side clause says: the shifted months in their hemisphere, or the habitat's own when no shift applies.
    // Round 412: on Compare a moved span has the habitat's own beside it, as on a species page.
    const bareSpan = monthThere(reader, at);
    const forYou = bare ? bareSpan : unsaid ? `${at} ${atHabitat(year)}` : year.shiftable ? `${reader} in the ${readerSide} hemisphere` : `${at} at the habitat (not shifted)`;
    let s: string;
    let short: string;
    let lead: string;
    // Round 265 (UX-3's round 109, item 4): the year's closed row says the season with no figure: the rain in mm is the
    // Rain tile's, so the arid leads cannot stand there.
    let closed: string;
    // The closed row names one set of months: the reader's where the shift applies, else the habitat's, which are the
    // same (the open section says which, and why). Two rainy spells with the bracket ran to three lines at 390 px.
    const once = bare ? reader : !year.shiftable ? at : unsaid ? `${at} ${atHabitat(year)}` : reader;
    // The reader's months first, the habitat's once in brackets: one hemisphere per sentence (round fifty-eight).
    const yours = bare ? bareSpan : unsaid ? `${at} ${atHabitat(year)}` : year.shiftable ? `${reader}${reader !== at ? ` (${at} at the habitat)` : ''}` : `${at} (the habitat's months, not shifted)`;
    // Round 414: where weather stations show the rain far too high, each sentence that prints the year's total says so.
    const high = input.gauges === 'high', YR = `${RAIN(year.annualMm)}${high ? ' (reads high)' : ''}`;
    // Round 412: the rule said by what it asks, not "under 120 mm", which beside a year's own 78 mm read as another figure of it.
    const FROM_120 = `The rain rule names a rainy season only where the median year brings ${ruleRain(120, U)} or more,`;
    /** Why a cooler wet season is a rainy season and not wet winters (rounds 427 and 436), or a warmer one and not wet summers (round 437). */
    const warm = year.summerRain != null;
    const why = warm ? `Under ${Math.round(WINTER_RAIN * 100)}% of the year's rain falls in ${year.south ? 'October to March' : 'April to September'}, the summer half of the year there, so it is not called wet summers.` : `${year.winterRain != null ? `Under ${Math.round(WINTER_RAIN * 100)}% of the year's rain falls in ${year.south ? 'April to September' : 'October to March'}, the winter half of the year there` : 'The habitat is in the tropics and its coldest nights are in a dry month'}, so it is not called wet winters.`;
    if (year.none) {
      s = `Rain at the habitat is ${YR} in the median year (${ENV_YEAR}). ${FROM_120} so it reads none here. The temperature curve moves ${DT(year.rangeT)} between the warmest and coldest month and the coolest six months are within a degree of the warmest six, so the temperature rule names no cooler half either.`;
      short = `Rain rule: no rainy season to read (${YR} in the median year); the temperature curve is flat (${DT(year.rangeT)} of range), so no cooler half is named.`;
      lead = `${RAIN(year.annualMm)} of rain in the median year${high ? ' (reads high)' : ''}, too little for a rainy season to be named (one is named from ${ruleRain(120, U)} a year), and an even temperature: no season to read.`;
      closed = 'No rainy season read, and an even temperature';
    } else if (year.fog) {
      s = `Rain at the habitat is ${YR} in the median year (${ENV_YEAR}). ${FROM_120} so it reads none here. The temperature rule reads the cooler six months as ${at}. ${hemi}`;
      short = `Rain rule: no rainy season to read (${YR} in the median year); the temperature rule's cooler six months are ${forYou}.`;
      lead = `${RAIN(year.annualMm)} of rain in the median year${high ? ' (reads high)' : ''}, too little for a rainy season to be named (one is named from ${ruleRain(120, U)} a year); the cooler six months are ${yours}.`;
      closed = `No rainy season read; the cooler months are ${once}`;
    } else if (year.spread) {
      // What the rule reads: the rain is spread, so no short rainy season; eight wet months can still be a long one (round sixty; the round forty-two review).
      s = `The rain rule reads no short rainy season: ${wetPct}% of the median year's rain (${RAIN(year.wetMm)} of ${RAIN(year.annualMm)}; the rule asks for 70%) takes ${year.growMonths.length} months, ${at}. Mean temperature moves ${DT(year.rangeT)} between the warmest and coldest month. ${hemi}`;
      short = `Rain rule: rain spread over ${year.growMonths.length} months, ${unsaid && !bare ? `${forYou}, so no short rainy season` : `so no short rainy season (${bare && reader !== at ? `${reader}; ${at} there` : forYou})`}.`;
      // Not a second year's total beside the glance card's (round eighty; the desktop review's 12: "51.6 in" on the card and
      // "51.9 in in the median year" here, and "12 months of 25 mm" against "spread over 8 months"): the months the rule counts, said as what they are.
      lead = `Rain spread: at least 70% of the median year's rain takes ${year.growMonths.length} months, so no short rainy season.`;
      closed = `Rain spread over ${year.growMonths.length} months, no short rainy season`;
    } else if (year.flat) {
      s = `The rain rule reads a sharp season: ${wetPct}% of the median year's rain (${RAIN(year.wetMm)} of ${RAIN(year.annualMm)}; the rule asks for 70%) falls in ${at}. The temperature curve is flat, ${DT(year.rangeT)} between the warmest and coldest month, so the rule calls the rainy season neither winter nor summer. ${hemi}`;
      short = `Rain rule: a sharp rainy season, ${forYou}; the temperature curve is flat (${DT(year.rangeT)} of range).`;
      lead = `A sharp rainy season, ${yours}, in a year of even temperature.`;
      closed = `A sharp rainy season, ${once}`;
    } else if (year.grow === 'even') {
      s = `The rain rule reads a rainy season with no name: ${wetPct}% of the median year's rain (${RAIN(year.wetMm)} of ${RAIN(year.annualMm)}; the rule asks for 70%) falls in ${at}, whose mean temperature, ${T1(year.wetT)}, is within ${U === 'us' ? 'a degree Fahrenheit (half a degree Celsius)' : 'half a degree'} of the year's, ${T1(year.meanT)}, so it is neither the cooler nor the warmer part of the year. ${hemi}`;
      short = `Rain rule: a rainy season, ${forYou}, at the year's mean temperature, so called neither winter nor summer.`;
      lead = `A rainy season, ${yours}, neither the cool nor the warm half of the year.`;
      closed = `A rainy season, ${once}`;
    } else if (year.frozen) {
      // A wet season with nights below freezing is said with its frost, whichever half of the year it falls in (round seventy-two; triage F1);
      // since round 257 (OUTSIDE 99) no sentence names a growing season: the site says what the habitat is, never what the plant does (rule 3).
      // Counted from 1, where `monthNames` counts from 0: until round 407 each was named as the month after it.
      const frost = (turn: number) => monthNames(year.frozenMonths.map((x) => (x - 1 + turn) % 12).sort((a, b) => a - b));
      const named = year.grow === 'rainy' ? 'a rainy season' : 'wet winters'; // round 457: as the line under the heading says it, on 2,657 pages
      s = `The rain rule reads ${named}: ${wetPct}% of the median year's rain (${RAIN(year.wetMm)} of ${RAIN(year.annualMm)}; the rule asks for 70%) falls in ${at}, the cooler part of the year, with the mean nightly low below freezing in ${frost(0)}. ${hemi}`;
      short = `Rain rule: ${named}, ${forYou}, with mean nightly lows below freezing in ${bare ? monthThere(frost(by), frost(0)) : frost(by)}.`;
      if (year.grow === 'rainy') s = s.replace(` ${hemi}`, ` ${why} ${hemi}`);
      lead = `${year.grow === 'rainy' ? 'A rainy season' : 'Wet winters: the rain comes'}${year.grow === 'rainy' ? ',' : ''} ${yours}, with nights below freezing.`;
      closed = `${year.grow === 'rainy' ? 'A rainy season' : 'Wet winters'}, ${once}, nights below freezing`;
    } else if (year.grow === 'rainy') {
      // Round 427 (the reviewer's reply 131, 6): "cooler than the rest of the year" would be contradicted by the page's own chart, where a dry month is the coldest.
      s = `The rain rule reads a rainy season: ${wetPct}% of the median year's rain (${RAIN(year.wetMm)} of ${RAIN(year.annualMm)}; the rule asks for 70%) falls in ${at}, on average ${warm ? 'warmer' : 'cooler'} than the dry months (wet-season mean ${T1(year.wetT)} against a yearly mean of ${T1(year.meanT)}). ${why} ${hemi}`;
      short = `Rain rule: a rainy season, ${forYou}, on average ${warm ? 'warmer' : 'cooler'} than the dry months.`;
      lead = `A rainy season, ${yours}, on average ${warm ? 'warmer' : 'cooler'} than the dry months.`;
      closed = `A rainy season, ${once}`;
    } else {
      s = `The rain rule reads wet ${year.grow === 'winter' ? 'winters' : 'summers'}: ${wetPct}% of the median year's rain (${RAIN(year.wetMm)} of ${RAIN(year.annualMm)}; the rule asks for 70%) falls in ${at}, ${year.grow === 'winter' ? 'cooler' : 'warmer'} than the year (wet-season mean ${T1(year.wetT)} against a yearly mean of ${T1(year.meanT)}). ${hemi}`;
      // The habitat's months once, and only when they differ from the reader's (round sixty; words 7).
      short = `Rain rule: wet ${year.grow === 'winter' ? 'winters' : 'summers'}, ${forYou}${!bare && year.shiftable && reader !== at ? ` (${at} at the habitat, ${home})` : ''}.`;
      lead = `Wet ${year.grow === 'winter' ? 'winters' : 'summers'}: the rain comes ${yours}, ${year.grow === 'winter' ? 'cooler' : 'warmer'} than the year.`;
      closed = `Wet ${year.grow === 'winter' ? 'winters' : 'summers'}, ${once}`;
    }
    add('Seasons', 'Its year', s, `Read from the median year of CHELSA monthly rainfall and mean temperature across the grid cells of the range: the rain rule takes the smallest set of months carrying 70% of the rain and calls it winter when its mean is more than ${U === 'us' ? 'a degree Fahrenheit (0.5\u00a0°C)' : 'half a degree'} below the year's (only where ${Math.round(WINTER_RAIN * 100)}% of the rain falls in the winter half of the year, or a wet month's nights are below freezing; in the tropics only where the month of the coldest nights is among them), summer when more than that above (only where ${Math.round(WINTER_RAIN * 100)}% falls in the summer half), and neither in between; the temperature rule, used only under ${ruleRain(120, U)}, names the cooler six months when they are at least ${U === 'us' ? '1.8\u00a0°F (1\u00a0°C)' : 'a degree'} cooler than the other six. Months are shifted for the other hemisphere only where the temperature curve moves ${ruleDeltaT(4, U)} or more and the habitat lies 10° or more from the equator. A reading of the curves, not an observation of the plant.`, true, short, { lead, closed, rule: year.fog || year.none ? 'rain and temperature rules, CHELSA' : 'rain rule, CHELSA' });

    /* ---- rain ---- */
    const dry = m.filter((x) => x.precipMm < 5).length;
    const wetSpanText = year.fog ? '' : `, ${RAIN(year.wetMm)} of it ${at}`;
    const even = m.every((x) => RAIN(x.precipMm) === RAIN(m[0].precipMm));
    const wd = even ? `The same in every month, ${RAIN(m[0].precipMm)}` : `${cap(extremeMonths(m, year.wettest - 1, RAIN, 'wettest'))}, ${extremeMonths(m, year.driest - 1, RAIN, 'driest')}`;
    // The source in a sentence of its own: "under 0.20 in (5 mm) (median year …)" was two brackets in a row (round sixty; words 20).
    // The median year's total is named as that wherever it is said, and the cells' median is said whenever the dossier has
    // it, not only when the 10th and 90th percentiles differ: the glance card's "Rain a year (median across the range)"
    // and this row's figure are two different numbers (round sixty-three; the fix pass, R2 1).
    const cellSpread = input.annualP10 != null && input.annualP90 != null && Math.round(input.annualP10) !== Math.round(input.annualP90) ? ` Across the grid cells of the range the year's total runs ${RAIN(input.annualP10)} to ${RAIN(input.annualP90)}, the 10th to 90th percentile of each cell's own year.` : '';
    const cellMedian = input.annualP50 != null ? ` The median of the cells' own yearly totals, ${RAIN(input.annualP50)}, is the year's rain at the top of the page; the ${RAIN(year.annualMm)} here is the median year's, the twelve monthly medians added, which the rain rule reads.` : '';
    add('Rain', 'Rain', `${YR} in the median year at the habitat${wetSpanText}. ${wd}${dry ? `; ${dry} month${dry === 1 ? '' : 's'} under ${ruleRain(5, U)}` : ''}.${cellSpread}${cellMedian} Habitat calendar, ${home} hemisphere; ${ENV}.`, `CHELSA monthly precipitation, ${ENV.replace(', CHELSA', '')}. The rain that falls where the species is recorded; nothing about how the plant takes water.`, true, `Habitat rain ${YR} in the median year, ${even ? `the same in every month` : `${extremeMonths(m, year.wettest - 1, RAIN, 'wettest', bare ? by : 0)}, ${extremeMonths(m, year.driest - 1, RAIN, 'driest', bare ? by : 0)}`} (CHELSA${input.habitatCalendar ? '' : `; habitat calendar, ${home} hemisphere`}).`, { lead: `${YR} of rain in the median year${dry ? `, ${dry === 12 ? 'every month' : `${dry} month${dry === 1 ? '' : 's'}`} under ${ruleRain(5, U)}` : ''}.`, rule: 'CHELSA' });
  }

  /* ---- light ---- */
  if (dlis.length) {
    const lo = Math.round(Math.min(...dlis)), hi = Math.round(Math.max(...dlis));
    const lo10 = p10 ? p10.map((x) => x.dli).filter((x): x is number => x != null) : [];
    const hi90 = p90 ? p90.map((x) => x.dli).filter((x): x is number => x != null) : [];
    const rlo = lo10.length ? Math.round(Math.min(...lo10)) : lo, rhi = hi90.length ? Math.round(Math.max(...hi90)) : hi;
    // The cells' spread, stated as what it is: the lowest 10th-percentile month to the highest 90th-percentile month. Omitted when it adds nothing.
    const range = lo10.length && hi90.length && (rlo !== lo || rhi !== hi) ? `; the lowest 10th-percentile month across the cells is ${rlo}, the highest 90th-percentile month ${rhi}` : '';
    add('Light', 'Light', `Open sky over the habitat: ${lo} to ${hi}\u00a0mol/m²/day across the year (daily light integral, ${ENV}${range}).`, 'CHELSA shortwave radiation at each envelope cell, a daily-mean flux taken to a daily total and converted at 2.07\u00a0mol of PAR per MJ. The sky over the habitat, measured; what reaches a plant under a rock, a shrub or a shade cloth is not.', true, `Open sky over the habitat: ${lo} to ${hi}\u00a0mol/m²/day (CHELSA shortwave).`, { lead: `Open-sky light of ${lo} to ${hi} DLI across the year.`, rule: 'CHELSA shortwave' });
  }

  /* ---- warmth ---- */
  if (m) {
    const coldI = m.reduce((b, x, j) => (x.tmin < m[b].tmin ? j : b), 0);
    const hotI = m.reduce((b, x, j) => (x.tmax > m[b].tmax ? j : b), 0);
    const bits: string[] = [];
    if (ex) {
      const frost = frostWording(ex, input.landFraction);
      bits.push(`Coldest: the 1st-percentile night over ${ex.years} years ${spotIn(input.outside)}${lowNoteOf(input) ? `, ${lowNoteOf(input)},` : ''} is ${T1(ex.minP01)}, the absolute minimum ${T1(ex.minAbs)}, ${frost} (NASA POWER daily minima). Warmest: the 99th-percentile day is ${T1(ex.maxP99)}.`);
    }
    const spread10 = p10 && p90 ? ` (across the grid cells of the range ${T1(p10[coldI].tmin)} to ${T1(p90[coldI].tmin)})` : '';
    // Every month that ties, as printed, for the coldest night and the warmest day (round sixty-one; visitor 5).
    const coldAt = monthNames(tiedMonths(m.map((x) => x.tmin), false, T1));
    const hotAt = monthNames(tiedMonths(m.map((x) => x.tmax), true, T1));
    // Named as the labels name them, "mean nightly low" and "mean daily high" (round sixty-two; the words review's 5).
    bits.push(`Monthly means: the coldest month's mean nightly low ${T1(m[coldI].tmin)} in ${coldAt}${spread10}, the warmest month's mean daily high ${T1(m[hotI].tmax)} in ${hotAt} (${ENV}).`);
    floorOut = coldFloor(m, ex, null, U, input.extremesStatus, undefined, input.extremesLapse, input.outside);
    const floor = floorOut;
    if (floor) bits.push(floor.s);
    // The series' own length, never a fixed "1981–2024" (round sixty; words 20); the convention is never part of the floor (round sixty).
    // The dossier records a correction of 0 m and no correction alike (`lapseAppliedM: 0`), so a 0 is said as either,
    // never as "without lapse correction" (round sixty-two; the outside triage's 3, outside review A3).
    const lapse = ex?.lapseAppliedM == null ? '' : ex.lapseAppliedM !== 0 ? `, lapse-corrected ${ex.lapseAppliedM > 0 ? '+' : ''}${ex.lapseAppliedM}\u00a0m to its elevation` : ', with a lapse correction of 0\u00a0m or none (the two are recorded alike)';
    add('Warmth and air', 'Temperature', bits.join(' '), `${ex ? `NASA POWER daily minima and maxima over ${ex.years} years ${spotIn(input.outside)}${lapse}; ` : ''}CHELSA monthly means, ${ENV.replace(', CHELSA', '')}. ${ex ? 'The cold floor is the 1st-percentile night named in its sentence.' : "No cold floor is read without a daily extremes series; the coldest month's mean nightly low named in its sentence is not one."} Not a measured survival limit for any plant in a pot.`, true, floor?.short, floor?.plain);
    const rhs = m.map((x) => x.rh).filter((x): x is number => x != null);
    if (rhs.length) add('Warmth and air', 'Humidity', `Relative humidity at the habitat: ${Math.round(Math.min(...rhs)) === Math.round(Math.max(...rhs)) ? `${Math.round(Math.min(...rhs))}% all year` : `${Math.round(Math.min(...rhs))} to ${Math.round(Math.max(...rhs))}% across the year`} (monthly means, ${ENV}). A figure about the air, saying nothing about how the plant takes water.`, `CHELSA relative humidity, ${ENV.replace(', CHELSA', '')}.`, true);
  }
  // Without the monthly means there is no habitat figure, and nothing stands in for one: the care groups' indoor
  // conventions, which had no source, were removed in round eighty-one (the owner's decision).

  return { rows, arch: guess, year, floor: floorOut };
}

export const CARD_ORDER = ['Seasons', 'Rain', 'Light', 'Warmth and air'];
