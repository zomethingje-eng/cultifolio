/**
 * The lens's views that read the reader's own spaces (round 127; SPECIES 20): Greenhouse, Windowsill and Under lights,
 * and which view the panel opens on. As with Outdoors (`lens-outdoors.ts`), every line names two figures, the reader's
 * and the habitat's, and none says what the plant will do, want, need or tolerate (rule 3). A line whose input is missing
 * is not drawn; the panel names the missing input and links to where it is set. Nothing here asks anything of anyone:
 * the spaces are read from the collection on the device.
 *
 * The sums, as the hand-off gives them and /about/how says them:
 * - mol/m²/day = µmol/m²/s × hours × 3,600 ÷ 1,000,000;
 * - a reading in lux × 0.0185 = µmol/m²/s, Apogee Instruments' factor for sunlight (credited to Thimijan and Heins,
 *   1983), daylight through glass taken as sunlight;
 * - a lamp's µmol/m²/s at the plant for a share of a day's light = mol/m²/day × share × 1,000,000 ÷ (hours × 3,600).
 */
import type { LocationKind } from '$lib/db/types';
import type { Alike } from './alike';
import { besideLine, rangeText, spanOf, within } from '$core/alike-words';
import { isPartSea, seaWarning } from '../core/extremes';
import type { Units } from '$core/units';
import { rainTail } from '../core/rain-note';

export type LensView = 'none' | 'outdoors' | 'greenhouse' | 'windowsill' | 'lights' | 'species';
export const LENS_VIEWS: Array<{ k: LensView; label: string }> = [
  { k: 'none', label: 'Nothing' },
  { k: 'outdoors', label: 'Outdoors' },
  { k: 'greenhouse', label: 'Greenhouse' },
  { k: 'windowsill', label: 'Windowsill' },
  { k: 'lights', label: 'Under lights' },
  { k: 'species', label: 'Another species' }
];
export const isLensView = (v: unknown): v is LensView => LENS_VIEWS.some((x) => x.k === v);

/** Apogee Instruments' factor from lux to µmol/m²/s for sunlight. */
export const LUX_TO_PPFD = 0.0185;
/** To the whole µmol/m²/s, and to a tenth under 100 (round 442): 185 lux is 3.4, and 3 was an eighth off. */
export const luxToPpfd = (lux: number): number => { const v = lux * LUX_TO_PPFD; return v < 100 ? Math.round(v * 10) / 10 : Math.round(v); };
/** The reading in lux that is saved as this, for a box whose unit is changed. */
export const ppfdToLux = (ppfd: number): number => Math.round(ppfd / LUX_TO_PPFD);
/** A figure a form put in its light box, with the reading it stands for: saved as that while its text is untouched (round 442). */
export interface LightHeld { text: string; umol: number }
export const heldAs = (umol: number | null, unit: 'umol' | 'lux'): LightHeld | null => (umol == null || !Number.isFinite(umol) ? null : { text: String(unit === 'lux' ? ppfdToLux(umol) : umol), umol });
/** The light box read as µmol/m²/s: null when empty, NaN when it is not a number. */
export function lightOf(text: string, unit: 'umol' | 'lux', held: LightHeld | null = null): number | null {
  if (held && text === held.text) return held.umol;
  const s = text.trim();
  if (!s) return null;
  const v = Number(s.replace(/^\+/, '').replace('−', '-'));
  return unit === 'lux' && Number.isFinite(v) ? luxToPpfd(v) : v;
}
export const molADay = (ppfd: number, hours: number): number => (ppfd * hours * 3600) / 1e6;
export const LAMP_HOURS = [12, 14, 16] as const;
export const LAMP_SHARES = [0.25, 0.5, 0.75, 1] as const;
/** µmol/m²/s at the plant that gives `mol` a day over `hours`. */
export const ppfdFor = (mol: number, hours: number): number => Math.round((mol * 1e6) / (hours * 3600));

/** The view a space's kind opens: the hand-off's table; a room, shelf, bench, tray or other space with lamp hours is under lights. */
export function viewOfKind(kind: LocationKind | string | null | undefined, lampHours: number | null): LensView | null {
  if (kind === 'garden' || kind === 'outdoor') return 'outdoors';
  if (kind === 'greenhouse' || kind === 'coldframe') return 'greenhouse';
  if (kind === 'windowsill') return 'windowsill';
  if (kind === 'room' || kind === 'shelf' || kind === 'bench' || kind === 'tray' || kind === 'other') return lampHours != null && lampHours > 0 ? 'lights' : 'windowsill';
  return null;
}

/**
 * Which view opens: the space of the reader's plant of this species (with several, the one whose log was written last,
 * else the one added last), by its kind; else the view used last; else Nothing.
 */
export function openingView(plants: Array<{ space: { kind: LocationKind | string | null | undefined; lampHours: number | null } | null; latest: string }>, last: unknown): { view: LensView; from: 'plant' | 'last' | 'none'; index: number } {
  const placed = plants.map((p, i) => ({ p, i })).filter((x) => x.p.space && viewOfKind(x.p.space.kind, x.p.space.lampHours));
  if (placed.length) {
    const top = placed.reduce((a, b) => (b.p.latest > a.p.latest ? b : a));
    return { view: viewOfKind(top.p.space!.kind, top.p.space!.lampHours)!, from: 'plant', index: top.i };
  }
  if (isLensView(last) && last !== 'none') return { view: last, from: 'last', index: -1 };
  return { view: 'none', from: 'none', index: -1 };
}

type HabitatMonth = { tmax: number; tmin: number; dli?: number };
export type SpaceLine = { k: string; text: string };
type Fmt = { temp: (c: number) => string; dtemp: (c: number) => string };

const coolestNight = (h: HabitatMonth[]) => Math.min(...h.map((m) => m.tmin));
/** "0.5 °C under the average coldest night … (5.5 °C)", "over", or "at", in the reader's units. */
// Round 268 (UX-5 10.12): a difference is converted to the reader's unit first and rounded once, as shown; it was rounded
// to a tenth of a °C and then multiplied, so a °F difference could be a tenth off. "At" and "the same as" are said when
// the difference as shown is nought.
export const shownZero = (shown: string): boolean => Number.parseFloat(shown) === 0;
/** `from` (round 395): "from 3 records", with a figure that rests on too few for a zone. */
function against(yours: number, its: number, what: string, f: Fmt, from?: string): string {
  const d = yours - its, shown = f.dtemp(Math.abs(d));
  const fig = `${f.temp(its)}${from ? `, ${from}` : ''}`;
  return shownZero(shown) ? `at ${what} (${fig})` : `${shown} ${d < 0 ? 'under' : 'over'} ${what} (${fig})`;
}

/** Its coldest night against the year's: inside what the typical places read no difference is said; outside, the span after it (round 374; `$core/beside`'s rule). */
function againstYear(yours: number, its: number, a: { alike?: Alike | null; land?: number | null; units?: Units; from?: string }, f: Fmt): string {
  const s = spanOf(a.alike, its), u = a.units ?? 'metric', sea = isPartSea(a.land) ? ` ${seaWarning(a.land!)}` : '';
  if (s && within(a.alike, yours, u, its)) return `within what ${s.most ? 'most of ' : ''}its typical places read, ${rangeText(s.lo, s.hi, u, 1)}. The place shown reads ${f.temp(its)}${a.from ? `, ${a.from}` : ''}.${sea}`;
  const line = besideLine(a.alike, u, its);
  return `${against(yours, its, YEAR_LOW, f, a.from)}.${line ? ` ${line}` : ''}${sea}`;
}

export const GLASS = 'Light under glass is not estimated.';

/** The habitat's cold figure everywhere a space's coldest is set beside it (D197; the reviewer's reply 76, A5). */
const YEAR_LOW = 'the average coldest night of the year where it grows wild';

/**
 * A page with no yearly lows: the reader's coldest night, or the temperature a space is held at, and the coolest month's
 * average night, each said and no difference between them, since one is an extreme and the other an average (the box's
 * rule, D197, held here since round 364; the reviewer's reply 77, 1).
 */
const noYearLows = (said: string, its: number, f: Fmt): SpaceLine => ({ k: 'nights', text: `${said}. This page has no yearly lows. The average nightly low in its habitat's coldest month is ${f.temp(its)}, an average, not a coldest night.` });

/** Greenhouse or cold frame: the temperature the space is held at (or bottoms out at) against the average coldest night of the year alone (round 364: the month's average beside it was a figure of another kind). A room at night is no coldest night: the coolest month's nights alone. */
export function greenhouseLines(o: { from?: string; heldC: number; held: boolean; room?: boolean; yearLowC: number | null; alike?: Alike | null; land?: number | null; units?: Units; habitat: HabitatMonth[] } & Fmt): SpaceLine[] {
  const out: SpaceLine[] = [];
  const said = `${o.held ? 'Held at' : o.room ? 'Your room at night,' : 'Its coldest'} ${o.temp(o.heldC)}`; // the room's figure said as the room's (round 359)
  if (o.room && !o.held) out.push({ k: 'nights', text: `${said}: ${against(o.heldC, coolestNight(o.habitat), "its coolest month's average night", o)}.` });
  else if (o.yearLowC != null) out.push({ k: 'year', text: `${said}: ${againstYear(o.heldC, o.yearLowC, o, o)}` });
  else out.push(noYearLows(said, coolestNight(o.habitat), o));
  return out;
}

/** Round 432 (an outside review): said after each comparison of light, once: the two figures are not read at one place. */
const AT_LEAF = (whose: string) => ` ${whose} is at the leaf; the habitat's figure is open sky, above any shade.`;

/** Windowsill: the space's light and hours as mol/m²/day against the habitat's darkest and brightest months; its coldest night against the average coldest night of the year, and the coolest month's average for a room at night. */
export function windowsillLines(o: { from?: string; ppfd: number | null; hours: number | null; nightC: number | null; room?: boolean; yearLowC: number | null; alike?: Alike | null; land?: number | null; units?: Units; habitat: HabitatMonth[] } & Fmt): SpaceLine[] {
  const out: SpaceLine[] = [];
  const dli = o.habitat.map((m) => m.dli).filter((v): v is number => v != null);
  if (o.ppfd != null && o.hours != null && dli.length === 12) {
    const mol = molADay(o.ppfd, o.hours), dark = Math.min(...dli), bright = Math.max(...dli);
    out.push({ k: 'light', text: `${o.ppfd}\u00a0µmol/m²/s for ${o.hours}\u00a0h is ${mol.toFixed(1)}\u00a0mol/m²/day: ${Math.round((mol / dark) * 100)}% of its darkest month (${dark.toFixed(1)}) and ${Math.round((mol / bright) * 100)}% of its brightest (${bright.toFixed(1)}).${AT_LEAF('Your reading')}` });
  }
  if (o.nightC != null && o.yearLowC != null && !o.room) out.push({ k: 'year', text: `Its coldest night, ${o.temp(o.nightC)}: ${againstYear(o.nightC, o.yearLowC, o, o)}` });
  else if (o.nightC != null && !o.room) out.push(noYearLows(`Its coldest night, ${o.temp(o.nightC)}`, coolestNight(o.habitat), o));
  else if (o.nightC != null) {
    const its = coolestNight(o.habitat), d = o.nightC - its, shown = o.dtemp(Math.abs(d));
    out.push({ k: 'nights', text: `Your room at night, ${o.temp(o.nightC)}: ${shownZero(shown) ? 'the same as' : `${shown} ${d > 0 ? 'warmer' : 'colder'} than`} its coolest month's average night (${o.temp(its)}).` });
  }
  return out;
}

/** Under lights: the table of µmol/m²/s at the plant for shares of the darkest month's light, by hours; the year's mean last. */
export function lampTable(habitat: HabitatMonth[]): { dark: number; mean: number; rows: Array<{ label: string; share: number | null; cells: number[] }> } | null {
  const dli = habitat.map((m) => m.dli).filter((v): v is number => v != null);
  if (dli.length !== 12) return null;
  const dark = Math.min(...dli), mean = dli.reduce((a, v) => a + v, 0) / 12;
  const rows = LAMP_SHARES.map((s) => ({ label: `${s * 100}% of its darkest month`, share: s as number | null, cells: LAMP_HOURS.map((h) => ppfdFor(dark * s, h)) }));
  rows.push({ label: "The year's mean", share: null, cells: LAMP_HOURS.map((h) => ppfdFor(mean, h)) });
  return { dark, mean, rows };
}

export function lightsLines(o: { ppfd: number | null; hours: number | null; habitat: HabitatMonth[]; days: number[] } & Fmt): SpaceLine[] {
  const out: SpaceLine[] = [];
  const dli = o.habitat.map((m) => m.dli).filter((v): v is number => v != null);
  if (o.ppfd != null && o.hours != null && dli.length === 12) {
    const mol = molADay(o.ppfd, o.hours), dark = Math.min(...dli);
    out.push({ k: 'lamp', text: `Your lamp, ${o.ppfd}\u00a0µmol/m²/s for ${o.hours}\u00a0h, is ${mol.toFixed(1)}\u00a0mol/m²/day: ${Math.round((mol / dark) * 100)}% of its darkest month (${dark.toFixed(1)}).${AT_LEAF("Your lamp's light")}` });
  }
  const gap = o.habitat.reduce((a, m) => a + (m.tmax - m.tmin), 0) / o.habitat.length;
  out.push({ k: 'day', text: `Its day length runs ${Math.min(...o.days).toFixed(1)} to ${Math.max(...o.days).toFixed(1)}\u00a0h through the year, and its nights average ${o.dtemp(gap)} cooler than its days.` });
  return out;
}

/** Which of a lamp table's cells is the space's own lamp: its hours a column and its light within 5% of the cell's. */
export function lampCell(table: NonNullable<ReturnType<typeof lampTable>>, ppfd: number | null, hours: number | null): [number, number] | null {
  if (ppfd == null || hours == null) return null;
  const c = LAMP_HOURS.indexOf(hours as 12 | 14 | 16);
  if (c < 0) return null;
  let best: [number, number] | null = null, gap = Infinity;
  table.rows.forEach((r, i) => { const g = Math.abs(r.cells[c] - ppfd) / r.cells[c]; if (g < gap) { gap = g; best = [i, c]; } });
  return gap <= 0.05 ? best : null;
}

/**
 * Another species (round 128; SPECIES 20): two habitats side by side, each in its own season. Where the two typical cells
 * lie in different hemispheres the other's months are moved six, and the card says so. The lines: the two ranges of
 * nights, the two cold floors, the two years' rain, the two warmest months' days. Two figures a line, as every view.
 */
export const otherShift = (lat: number, otherLat: number): number => ((lat < 0) !== (otherLat < 0) ? 6 : 0);
export function speciesLines(o: {
  name: string; other: string; habitat: Array<{ tmax: number; tmin: number; precipMm: number }>; theirs: Array<{ tmax: number; tmin: number; precipMm: number }>;
  /** Round 395: each page's own year of rain, the figure its card shows (`yearRain`), and "from 3 records" where its lows rest on few. */
  yearMm: number; theirYearMm: number; from?: string; theirFrom?: string;
  /** Round 414: stations show that page's rain far too high. */
  high?: boolean; theirHigh?: boolean;
  floorC: number | null; theirFloorC: number | null; temp: (c: number) => string; mm: (n: number) => string;
}): SpaceLine[] {
  const nights = (h: typeof o.habitat) => `${o.temp(Math.min(...h.map((m) => m.tmin)))} to ${o.temp(Math.max(...h.map((m) => m.tmin)))}`;
  const out: SpaceLine[] = [{ k: 'nights', text: `Average nights through the year: ${nights(o.theirs)} for ${o.other}; ${nights(o.habitat)} for ${o.name}.` }];
  if (o.floorC != null && o.theirFloorC != null) out.push({ k: 'floor', text: `Cold floors: ${o.temp(o.theirFloorC)} for ${o.other}${o.theirFrom ? `, ${o.theirFrom}` : ''}; ${o.temp(o.floorC)} for ${o.name}${o.from ? `, ${o.from}` : ''}.` });
  out.push({ k: 'rain', text: `Rain a year: ${o.mm(o.theirYearMm)} for ${o.other}${rainTail(o.theirHigh)}; ${o.mm(o.yearMm)} for ${o.name}${rainTail(o.high)}.` });
  const warm = (h: typeof o.habitat) => o.temp(Math.max(...h.map((m) => m.tmax)));
  out.push({ k: 'days', text: `The warmest month's average day: ${warm(o.theirs)} for ${o.other}; ${warm(o.habitat)} for ${o.name}.` });
  return out;
}

/**
 * A space's view from its path, the space first, then each above it (round 130): a garden bed, outdoors, a greenhouse, a
 * cold frame or a windowsill decides by its kind; a room, shelf, bench, tray or other space with its hours of light set
 * is under lights; without them, the nearest space above it that decides gives its view (a bench in a greenhouse is under
 * glass), else Windowsill, as the hand-off's table has it for such a space alone. `lampAt` is where on the path the light
 * was set (`lampAtOf`): light set on a space above is not this space's lamp (round 175).
 */
export function viewOfPath(kinds: Array<string | null | undefined>, lampHours: number | null, lampAt = 0): LensView | null {
  let holder = false;
  for (let i = 0; i < kinds.length; i++) {
    const k = kinds[i];
    if (k === 'garden' || k === 'outdoor' || k === 'greenhouse' || k === 'coldframe' || k === 'windowsill') return viewOfKind(k, null);
    if (k === 'room' || k === 'shelf' || k === 'bench' || k === 'tray' || k === 'other') {
      // Lit only by light set on this space itself (round 175; the review hand-off's 66.3): a bench under a greenhouse
      // whose light figure it inherits is in the greenhouse, not under a lamp.
      if (i === lampAt && lampHours != null && lampHours > 0) return 'lights';
      holder = true;
    }
  }
  return holder ? 'windowsill' : null;
}
/** Where on a space's path (the space first) its light was set: the index of the nearest space with hours of light, -1 when none (round 175). */
export const lampAtOf = (path: ReadonlyArray<{ lightHours?: number | null }>): number => path.findIndex((l) => l.lightHours != null);

/**
 * The habitat's coolest months (round 210; the review hand-off's 80.4): the three with the lowest average night, as
 * habitat months 0 to 11, ties to the earlier. A windowsill's winter night is the reader's figure for those months alone,
 * so it is drawn and read against them, never against every month of the year.
 */
export const WINTER_MONTHS = 3;
export function coolestMonths(habitat: ReadonlyArray<{ tmin: number }>, n = WINTER_MONTHS): number[] {
  return habitat.map((m, i) => ({ i, t: m.tmin })).sort((a, b) => a.t - b.t || a.i - b.i).slice(0, n).map((x) => x.i).sort((a, b) => a - b);
}
