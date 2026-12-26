/**
 * Units of display. Everything stored, exported and derived is metric (°C,
 * mm); this is the one place a figure is turned into the reader's unit, so
 * a sentence is never half converted. Two settings, not three: a grower who
 * reads Fahrenheit reads inches. Differences of temperature convert by 1.8
 * alone (a 4 °C range is a 7.2 °F range, not 39.2), which is the mistake
 * this module exists to make once, here, and nowhere else.
 */
export type Units = 'metric' | 'us';
export const METRIC: Units = 'metric';
export const US: Units = 'us';

export const cToF = (c: number) => c * 1.8 + 32;
export const fToC = (f: number) => (f - 32) / 1.8;
export const mmToIn = (mm: number) => mm / 25.4;
export const inToMm = (i: number) => i * 25.4;

export const tempUnit = (u: Units) => (u === 'us' ? '°F' : '°C');
export const rainUnit = (u: Units) => (u === 'us' ? 'in' : 'mm');

/** `toFixed` that never prints "-0": a night of -0.3 °C shown to no decimals is 0 °C, not a minus with nothing behind it. */
export function fixed(x: number, digits: number): string {
  const s = x.toFixed(digits);
  return /^-0(\.0*)?$/.test(s) ? s.slice(1) : s;
}
/**
 * The true minus sign (round 182, the review hand-off's 68.32, 68.36, 68.39 and 68.42): one page printed "−10.9 °C" on
 * its cards and "-10.9 °C" in its table, read-out, halves and Cultivation. Every temperature written for a reader goes
 * through `temp` or `tempN`, so both write U+2212; `fixed` stays ASCII for a figure that is read back as a number.
 */
export const MINUS = '−';
export const trueMinus = (s: string) => s.replace(/^-/, MINUS);
/**
 * The space between a figure and its unit (round 246, the second review's WebKit and Firefox pass, 5): a no-break space,
 * so "−3.2" never ends a line with "°C" starting the next, at 320 px or with the text made larger.
 */
export const UNIT_SPACE = '\u00a0';
/** A temperature, from °C, with `digits` decimals: "6.5 °C", "−3.2 °C" or "43.7 °F", joined by `UNIT_SPACE`. */
export function temp(c: number, u: Units, digits = 0): string {
  return `${tempN(c, u, digits)}${UNIT_SPACE}${tempUnit(u)}`;
}
/** The number alone, for an axis or a card value: "43.7", "−3.2". */
export function tempN(c: number, u: Units, digits = 0): string {
  return trueMinus(fixed(u === 'us' ? cToF(c) : c, digits));
}
/**
 * A range of temperatures as numbers (round 182, 68.32): "3–12", but "−12 to 1" and "−17 to −9" wherever an end is
 * negative, since "−12–1" and "−17–−9" read as arithmetic.
 */
export function tempRangeN(lo: number, hi: number, u: Units, digits = 0): string {
  const a = tempN(lo, u, digits), b = tempN(hi, u, digits);
  return a.startsWith(MINUS) || b.startsWith(MINUS) ? `${a} to ${b}` : `${a}–${b}`;
}
/** A difference of temperatures, from °C: "4.0 °C" or "7.2 °F". No offset. */
export function deltaT(dc: number, u: Units, digits = 1): string {
  return `${(u === 'us' ? dc * 1.8 : dc).toFixed(digits)}${UNIT_SPACE}${tempUnit(u)}`;
}
/** One formatter for whole millimetres ("1,234"), made once rather than per figure (round sixty). */
const MM = new Intl.NumberFormat('en-US');

/** Rain, from mm: "72 mm" or "2.8 in"; under an inch two decimals, under 10 mm one. */
export function rain(mm: number, u: Units): string {
  if (u === 'us') {
    const i = mmToIn(mm);
    return `${i < 1 ? i.toFixed(2) : i.toFixed(1)}${UNIT_SPACE}in`;
  }
  return `${mm < 10 && mm !== Math.round(mm) ? mm.toFixed(1) : MM.format(Math.round(mm))}${UNIT_SPACE}mm`;
}
/**
 * Rain in a running sentence (round 182, the review hand-off's 68.21, 68.26 and 68.40): "3.1 inches", since "Rain is 3.1
 * in a year" and "3.1 in in the median year" read "in" as the word. Millimetres as `rain` writes them.
 */
export function rainSay(mm: number, u: Units): string {
  return u === 'us' ? rain(mm, u).replace(/\u00a0in$/, '\u00a0inches') : rain(mm, u);
}
/** The number alone: "2.8". */
export function rainN(mm: number, u: Units): string {
  return rain(mm, u).replace(/\u00a0(mm|in)$/, '');
}
/** A rule's metric threshold, with the metric figure kept beside the converted one so the rule stays checkable: "4.7 in (120 mm)". */
export function ruleRain(mm: number, u: Units): string {
  return u === 'us' ? `${rain(mm, u)} (${mm}\u00a0mm)` : `${mm}\u00a0mm`;
}
export function ruleDeltaT(dc: number, u: Units): string {
  return u === 'us' ? `${deltaT(dc, u, dc === Math.round(dc) ? 1 : 1)} (${dc}\u00a0°C)` : `${dc}\u00a0°C`;
}

/** The units a first visit gets: US for an en-US reader, metric for everyone else. */
/** The climograph's dry-panel label: the millimetre threshold, in the reader's units, with the rule's own figure kept. */
export const dryLabel = (u: Units) => (u === 'us' ? 'no month reaches 0.04\u00a0in (1\u00a0mm)' : 'no month reaches a millimetre');

export function unitsForLocale(lang: string | null | undefined): Units {
  return /^en-US\b/i.test((lang ?? '').split(',')[0].trim()) ? 'us' : 'metric';
}
export function parseUnits(v: string | null | undefined): Units | null {
  return v === 'us' || v === 'metric' ? v : null;
}

/**
 * A typed number field as Svelte binds it: '' before anything is typed, null once a figure is cleared, else a number
 * or a string. Blank either way is "not given", never zero (round twelve, 5).
 */
export const blank = (v: unknown): boolean => v == null || v === '' || (typeof v === 'number' && Number.isNaN(v));
/**
 * A figure in an edit form is the stored one, turned to the reader's unit and rounded; saved as it stands, the rounding
 * was written back (round 410: 4 mm, shown as 0.2 in, became 5.1 mm by a Save that touched nothing). Where what is typed
 * is what was shown, the stored figure stays.
 */
export const keepStored = (stored: unknown, typed: number, shown: (v: number) => number, store: (v: number) => number): number =>
  typeof stored === 'number' && shown(stored) === typed ? stored : store(typed);

export const numberOrNull = (v: unknown): number | null => (blank(v) || Number.isNaN(Number(v)) ? null : Number(v));

/**
 * Bottom heat as typed, in the reader's units, checked once for both sowing forms: blank is no heat; outside 5–45 °C is
 * refused with the likely reason (a figure in the wrong units), because seed is not sown at 77 °C.
 */
export function bottomHeat(raw: unknown, u: Units): { c: number | null; msg: string } {
  const n = numberOrNull(raw);
  if (n == null) return { c: null, msg: '' };
  const c = u === 'us' ? fToC(n) : n;
  if (c > 45) return { c: null, msg: `${n}\u00a0${tempUnit(u)} would cook seed${u === 'metric' && c <= 113 ? `; did you mean ${n}\u00a0°F (${Math.round(fToC(n))}\u00a0°C)?` : '.'}` };
  if (c < 5) return { c: null, msg: `${n}\u00a0${tempUnit(u)} is colder than no heat at all; bottom heat is 5 to 45\u00a0°C.` };
  return { c: +c.toFixed(2), msg: '' };
}

/** A plant's measurement, stored in mm, in the reader's units: "120 mm" or "4.72 in". Heads and leaves carry no unit and pass through. */
export function lengthUnit(u: Units): string {
  return u === 'us' ? 'in' : 'mm';
}
export function length(mm: number, u: Units): string {
  return u === 'us' ? `${fixed(mmToIn(mm), 2)}${UNIT_SPACE}in` : `${fixed(mm, mm === Math.round(mm) ? 0 : 1)}${UNIT_SPACE}mm`;
}
/** The number alone, for a card or a form box: "4.72". */
export function lengthN(mm: number, u: Units): number {
  return u === 'us' ? Number(fixed(mmToIn(mm), 2)) : mm;
}
/** A typed length in the reader's units, as the millimetres the log stores (round forty, R2-2): a US grower's "2" is 50.8 mm, never 2 mm. */
export function lengthToMm(typed: number, u: Units): number {
  return u === 'us' ? Math.round(inToMm(typed) * 10) / 10 : typed;
}
