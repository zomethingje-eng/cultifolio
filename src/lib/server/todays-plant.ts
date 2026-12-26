/**
 * Today's plant (round 360): the day's species by the rule of `$dossier/todays-plant`, and what the front page says of it,
 * every figure read from its record as its own page reads it, so the two cannot disagree. A record that lacks any part
 * (yearly lows, a quotation, a photograph whose credit is dated) is passed over for the next in the list.
 */
import type { Alike } from '../climate/alike';
import type { Dossier } from '$dossier/schema';
import { TODAY_FILE, todayPool, type TodayPick } from '$dossier/todays-plant';
import { product, fromFiles, type Loaded, type Platform, type Fetch } from '$lib/server/dossiers';
import { cultivationSheet } from '$core/sheet';
import { habitatLatOf } from '$core/hemisphere';
import { cultigenOf } from '$core/cultigen';
import { firstSentences } from '$core/text';
import { habitatMonth, turnHere } from '$climate/habitat-month';
import { yearRain } from '$climate/year-rain';
import { yearLowsOf } from '$lib/ui/ref/cold-words';
import { summaryRevision } from '$lib/ui/ref/credit-days';
import { leadPhotoOf, type Lead } from '$lib/ui/ref/lead-figure';
import type { BriefIn } from '$lib/ui/ref/brief';
import { MON } from '$core/runs';
import { lowNoteOf } from '$core/low-note';
import { isHigh } from '$core/rain-note';

const DAY = /^\d{4}-\d{2}-\d{2}/;

export interface Today {
  /** The front page's fixed plant (`FRONT_PLANT`), not one the date took. */
  chosen: boolean;
  slug: string;
  key: string;
  name: string;
  common: string | null;
  /** The UTC date the page was made for. */
  date: string;
  photo: NonNullable<Lead['photo']>;
  /** Where the date's month is a turn in the habitat's year, the turn; else null (`habitatMonth`, never moved: the month is the habitat's own). */
  turn: string | null;
  /** The habitat's season in a phrase, as the closed year row of its page says it. */
  year: string | null;
  month: string;
  months: Array<{ tmax: number; tmin: number; precipMm: number }>;
  /** The month's typical day's high, °C. */
  highC: number;
  /** The grid cells the monthly figures are the median of (areas, where the records are placed only to 30 km). */
  places: number;
  /** The coldest night on record, its year, and the mean of the yearly lows, over `years` years from `from` to `to`. */
  low: { c: number; year: number; /** Round 412: what the low carries away from its page (`lowNoteOf`): "reads warm", "from 3 records"; empty for neither. */ note: string };
  meanLowC: number;
  /** Round 374: what its other typical places read. */
  alike: Alike | null;
  years: number;
  from: number;
  to: number;
  powerDay: string | null;
  rainMm: number;
  rainAcross: boolean;
  /** Round 414: stations show that rain far too high. */
  rainHigh?: true;
  /** GBIF's records read, where the page counted them (`funnel`, round 356; GBIF's own total is not what was read); those kept; whether they were tested against Kew's native range. */
  read: number | null;
  kept: number;
  wild: boolean;
  quote: { text: string; title: string; url: string; licence: string; rev: string | null; href: string | null; day: string | null };
  brief: BriefIn;
  /** Kew's native regions' codes, for the search's example place. */
  regionCodes: string[];
}

/** What the page says of a species from its record; null where the record lacks a part of it. */
export function todayOf(d: Dossier, date: string, common: string | null = null): Today | null {
  const c = d.climate;
  if (c.status !== 'ok' || c.months.length !== 12 || !c.extremes || (c.extremesStatus && c.extremesStatus !== 'ok')) return null;
  const yl = yearLowsOf(c.extremes.lows);
  // Its page's own lead: a rule that picks another reads nothing of what a photograph shows (round 309's mend).
  // Round 371: the front page's own plant has a photograph chosen by eye.
  const photo = leadPhotoOf(d, 'medium', d.slug === FRONT_PLANT ? FRONT_PHOTO : undefined);
  const text = d.summary ? firstSentences(d.summary.text, 1).text : '';
  if (!yl || !c.extremes.lows || !photo || !d.summary || !text) return null;
  const lat = habitatLatOf(d);
  const at = Number(date.slice(5, 7));
  // The reader's latitude given as the habitat's own, so no month is moved: "this month where it grows wild". The season's
  // sentence is written for no reader (round 380): the habitat's own months, its hemisphere named.
  const h = habitatMonth({ climate: c as never, habitatLat: lat }, at, lat);
  const rows = cultivationSheet({ scientific: d.name.scientific, family: d.name.family, months: c.months as never, lat, readerLat: null }).rows;
  const rain = yearRain(c.months, c.annualRain);
  const rev = summaryRevision(d.summary, d.upstream['wikipedia']);
  const cultigen = cultigenOf((d.distribution as { kew?: { area?: string } }).kew?.area);
  const from = c.extremes.lows.from;
  return {
    chosen: d.slug === FRONT_PLANT,
    slug: d.slug,
    key: String(d.key),
    name: d.name.scientific,
    common,
    date,
    photo,
    turn: h?.turn ? turnHere(h.turn) : null,
    year: rows.find((r) => r.k === 'Its year')?.plain?.closed ?? null,
    month: MON[at - 1],
    months: c.months.map((m) => ({ tmax: m.tmax, tmin: m.tmin, precipMm: m.precipMm })),
    highC: c.months[at - 1].tmax,
    places: c.cells,
    low: { c: c.extremes.minAbs, year: yl.low.year, note: lowNoteOf(c) },
    meanLowC: yl.mean,
    alike: c.alike ?? null,
    years: yl.n,
    from,
    to: from + c.extremes.lows.t.length - 1,
    powerDay: DAY.exec(d.upstream['climate.extremes']?.at ?? d.upstream['climate']?.at ?? '')?.[0] ?? null,
    rainMm: rain.mm,
    rainAcross: rain.cells,
    ...(isHigh(c) ? { rainHigh: true as const } : {}),
    read: d.occurrences.funnel?.read ?? null,
    kept: c.records,
    wild: !!d.distribution.native.length && d.occurrences.rangeTested !== false && !cultigen,
    quote: { text, title: d.summary.title, url: d.summary.url, licence: d.summary.licence, ...rev },
    brief: { name: d.name.scientific, months: null, extremes: c.extremes, spot: c.place ?? null },
    regionCodes: d.distribution.native.flatMap((r) => (r.code ? [r.code] : []))
  };
}

/**
 * The list of the corpus a request holds: the build's file, or worked out from the index once per index. Null under a
 * manifest written before round 360, which names no such file: the starters stand in until the next index writes it.
 */
const pools = new WeakMap<object, TodayPick[]>();
export async function todayPoolOf(c: Loaded, platform: Platform, fetch: Fetch): Promise<TodayPick[] | null> {
  if (fromFiles(c)) {
    if (!c.manifest!.files[TODAY_FILE]) return null;
    const f = await product<TodayPick[]>(c, platform, fetch, TODAY_FILE).catch(() => null);
    return Array.isArray(f) ? f : null;
  }
  let p = pools.get(c.idx!);
  if (!p) pools.set(c.idx!, (p = todayPool(c.idx!)));
  return p;
}

/** The UTC date of a day's number, the day the front page is made for: 2026-12-22. */
export const utcDay = (day: number): string => new Date(day * 86_400_000).toISOString().slice(0, 10);

/**
 * The plant the front page opens with, every day (round 371; the owner's choice of 22 December 2026): not taken by the rule
 * of `$dossier/todays-plant`, which gives the plant that stands in where this one's record cannot be read or lacks a part.
 * Kept here, not beside that rule: the index's stamp reads the builder's files, and no index depends on it.
 */
export const FRONT_PLANT = 'welwitschia-mirabilis';
/** Its photograph (the owner: one in the wild, the best there is): iNaturalist's 145086665, a whole plant on open desert in Namibia's Erongo Region. */
export const FRONT_PHOTO = '145086665';

/** What the front page asks for, in order: its own plant, then the day's. */
export const frontPicks = <T extends { slug: string; common?: string }>(days: readonly T[]): Array<{ slug: string; common?: string }> => [{ slug: FRONT_PLANT }, ...days];

/** At most this many records are read for a day's plant. */
const TRIES = 6;
/** The day's plant: the first from the day's place whose record holds every part; null where none of the first few does. */
export async function todaysPlant(picks: ReadonlyArray<{ slug: string; common?: string }>, date: string, read: (slug: string) => Promise<Dossier | null>): Promise<Today | null> {
  for (const p of picks.slice(0, TRIES)) {
    const d = await read(p.slug).catch(() => null);
    const t = d ? todayOf(d, date, p.common ?? null) : null;
    if (t) return t;
  }
  return null;
}
