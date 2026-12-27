/**
 * A growing space beside the habitat of each plant in it (round 378; Design's reply 14 and the reviewer's reply 91, 7):
 * the rows of the table on a space's page, worked out from what the space holds and what each species page reads. Pure:
 * `SpaceTable.svelte` asks for the species pages and draws what this gives.
 *
 * Like is set beside like, by the box's own rule (`coldPair`): a held or lowest temperature beside the average coldest
 * night of the year; a room's night beside the coldest month's average nightly low; outdoors, the location's coldest
 * month beside the habitat's; light, a day's beside a day's. A plant with nothing like the space's figure is not left out:
 * it stands after the rows with its reason, and what was not read is said as not read, never as none.
 *
 * It says what is. No row says what a plant needs, or what to do.
 */
import type { Location } from '../db/types';
import type { SheetClimate } from '../dossier/sheet';
import { viewOfPath, lampAtOf } from '../climate/lens-spaces';
import { rangeText, spanOf, within } from './alike-words';
import { apart, besideHabitat, coldPair, molADay, theirs, type BesideYours } from './beside';
import { monthNames, tiedMonths } from './sheet';
import { tempN, tempUnit, UNIT_SPACE, type Units } from './units';

/** What the table sets beside the habitat: the space's temperature, its location's coldest month, or its light. */
export type Measure = 'cold' | 'month' | 'light';

/** What is known of a plant's species page. */
export type Found = { s: 'reading' | 'unread' | 'none' | 'hybrid' | 'cultivar' } | { s: 'sheet'; climate: SheetClimate };
/** `inside`: the reason `ownFigure` gives, where the plant stands under another space's figure. */
export interface TablePlant { id: string; name: string; found: Found; inside?: string | null }
export interface TableSpace extends BesideYours { /** The coldest month's average nightly low at the space's location, °C, outdoors. */ siteMonthC?: number | null }

export interface TableRow {
  id: string;
  /** The habitat's figure, and in small under it the span of its typical places or the month it is of. */
  figure: string;
  sub: string | null;
  /** What the space is against it. */
  said: string;
  /** How far the space falls outside the span, or from the figure where the page gives no span, signed, in the reader's unit. */
  off: number;
  /** The weather cell is part sea, and the figure is a night read in it. */
  sea: boolean;
}
export interface SpaceRows { rows: TableRow[]; out: Array<{ id: string; why: string }>; reading: number; unread: number }

const t1 = (v: number) => v.toFixed(1);

/** The space's own light as a whole day's, or null where the hours are not set: nothing is assumed for them. */
export const spaceLight = (y: Pick<BesideYours, 'ppfd' | 'lightHours'>): number | null => (y.ppfd == null || y.lightHours == null ? null : Number(t1(molADay(y.ppfd, y.lightHours))));

/** Why this space's figure is not the plant's, where the plant stands in an inner space with its own; null where it is the plant's too. Paths run from the space outward (the collection's, reversed). */
export function ownFigure(m: Measure, here: readonly Location[], at: readonly Location[]): string | null {
  type K = 'floorC' | 'ppfd' | 'lightHours' | 'lat';
  const from = (path: readonly Location[], k: K) => path.find((l) => l[k] != null);
  const differs = (k: K, has = 'has its own figure') => { const a = from(at, k); return a && a.id !== from(here, k)?.id ? `in ${a.name}, which ${has}` : null; };
  if (m === 'cold') return differs('floorC');
  if (m === 'light') return differs('ppfd') ?? differs('lightHours');
  // A greenhouse in a garden has not the garden's nights.
  const view = viewOfPath(at.map((l) => l.type ?? null), from(at, 'lightHours')?.lightHours ?? null, lampAtOf(at));
  return view !== 'outdoors' ? `in ${at[0]?.name ?? 'a space'}, which is not outdoors` : differs('lat', 'has its own location');
}

const UNSET: Record<Exclude<Found['s'], 'sheet'>, string> = {
  reading: 'being read',
  unread: 'its species page was not reached',
  none: 'no species page under this name',
  hybrid: 'a hybrid: no species page of its own',
  cultivar: 'a cultivar: its species is not set'
};
/** Why a plant is not compared; null where it is. */
function whyNot(p: TablePlant, m: Measure, y: TableSpace, u: Units): string | null {
  if (p.inside) return p.inside;
  const f = p.found;
  if (f.s !== 'sheet') return UNSET[f.s];
  const c = f.climate;
  if (c.status === 'refused') return 'its habitat climate was not read when its page was built';
  if (c.status !== 'ok') return c.status === 'pending' ? 'no habitat climate on its page yet' : 'no habitat climate on its page';
  const h = besideHabitat(c);
  if (m === 'light') return h.darkest == null ? 'no light figure on its page' : null;
  if (m === 'month') return h.coldMonthC == null ? 'no monthly nights on its page' : null;
  const pair = coldPair(y, h);
  if (!pair) return 'no cold figure on its page';
  // One is an average and the other a coldest night (the box's rule, round 359): the figure is given and not set beside it.
  if (pair.k === 'nearest') return `${c.extremesStatus === 'refused' ? 'its yearly lows were not read when its page was built' : 'no yearly lows on its page'}; its coldest month's nights average ${theirs(pair.itsC, u)}`;
  return null;
}

function rowOf(id: string, c: Extract<SheetClimate, { status: 'ok' }>, m: Measure, y: TableSpace, u: Units): TableRow {
  const h = besideHabitat(c), T = tempUnit(u);
  const cold = (n: number) => (n === 0 ? 'the same' : `${t1(Math.abs(n))}${UNIT_SPACE}${T} ${n < 0 ? 'colder' : 'warmer'}`);
  if (m === 'light') {
    const its = Number(t1(h.darkest!)), off = Math.round((spaceLight(y)! - its) * 10) / 10;
    const dark = tiedMonths(c.months.map((x) => x.dli!), false, t1);
    return { id, figure: t1(its), sub: monthNames(dark, dark.length > 1 ? 'short' : 'long'), said: off === 0 ? 'the same' : `${t1(Math.abs(off))} ${off < 0 ? 'less' : 'more'}`, off, sea: false };
  }
  const pair = m === 'month' ? { k: 'month' as const, itsC: h.coldMonthC! } : coldPair(y, h)!;
  const yours = m === 'month' ? y.siteMonthC! : y.floorC!;
  const from = apart(yours, pair.itsC, u);
  if (pair.k !== 'year') {
    const at = tiedMonths(c.months.map((x) => x.tmin), false, (v) => tempN(v, u, 1));
    return { id, figure: theirs(pair.itsC, u), sub: monthNames(at, at.length > 1 ? 'short' : 'long'), said: cold(from), off: from, sea: false };
  }
  const s = spanOf(h.alike, pair.itsC), sea = h.seaLand != null;
  const figure = theirs(pair.itsC, u);
  if (!s) return { id, figure, sub: h.from ?? null, said: cold(from), off: from, sea };
  // In tenths, as the rule reads them, so no row says "colder" of a figure its own span seems to hold.
  const sub = `${s.most ? 'most ' : ''}${rangeText(s.lo, s.hi, u, 1)}${h.from ? `, ${h.from}` : ''}`; // round 395: "from 3 records", where they are few
  if (within(h.alike, yours, u, pair.itsC)) return { id, figure, sub, said: `within what ${s.most ? 'most of ' : ''}its typical places read`, off: 0, sea };
  return { id, figure, sub, said: cold(from), off: from < 0 ? apart(yours, s.lo, u) : apart(yours, s.hi, u), sea };
}

/**
 * The rows, then the plants not compared with their reasons. Sorted by how far the space falls outside what each plant's
 * typical places read, the space coldest (or darkest) against the habitat first; `by: 'name'` by name. While any page is
 * still being read the order is by name, so the rows do not change places as each answers.
 */
export function spaceRows(o: { measure: Measure; space: TableSpace; plants: readonly TablePlant[]; units: Units; by?: 'off' | 'name' }): SpaceRows {
  const byName = [...o.plants].sort((a, b) => a.name.localeCompare(b.name) || (a.id < b.id ? -1 : 1));
  const rows: TableRow[] = [], out: SpaceRows['out'] = [];
  let reading = 0, unread = 0;
  for (const p of byName) {
    if (!p.inside && p.found.s === 'reading') reading++;
    if (!p.inside && p.found.s === 'unread') unread++;
    const why = whyNot(p, o.measure, o.space, o.units);
    if (why != null) out.push({ id: p.id, why });
    else rows.push(rowOf(p.id, (p.found as { climate: Extract<SheetClimate, { status: 'ok' }> }).climate, o.measure, o.space, o.units));
  }
  if (o.by !== 'name' && !reading) rows.sort((a, b) => a.off - b.off); // stable: a tie keeps the names' order
  return { rows, out, reading, unread };
}
