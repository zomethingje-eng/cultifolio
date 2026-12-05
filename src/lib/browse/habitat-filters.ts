/**
 * Browse by conditions, step one (round 200; the review hand-off's round 77, decision 8): three filters on the habitat's
 * figures, read from the browse table's own columns, each named as the habitat's figure and never as what a plant can
 * take (rule 3: "habitat's record low", never "hardy to").
 *
 * - The record low (`low`, °C): six bands, each "above a, to b" so no species is in two.
 * - The rain a year (`rain`, mm): six bands, each "a or more, under b".
 * - The season, in the species page's own heads (`SEASON_HEAD`): seven, "Rainy season" holding the two keys that share
 *   that head.
 *
 * Ticks within one filter are any of; the filters together are all of, as the others are. A species the table holds no
 * figure for is not in any band: it is counted as not placed and the page says how many (rule 2), never read as "not
 * cold" or "dry". A table written before a column has no such filter, and the page says so.
 */
import type { SeasonKey } from '$core/season-key';
import { SEASON_HEAD } from '$core/season-key';
import { temp, rain as rainWords, type Units } from '$core/units';

export interface Band { id: string; lo: number; hi: number }

/** The record low's bands, °C: a species is in a band when lo < low <= hi. */
export const COLD_BANDS: readonly Band[] = [
  { id: 'm20', lo: -Infinity, hi: -20 },
  { id: 'm10', lo: -20, hi: -10 },
  { id: 'm5', lo: -10, hi: -5 },
  { id: 'z0', lo: -5, hi: 0 },
  { id: 'p5', lo: 0, hi: 5 },
  { id: 'warm', lo: 5, hi: Infinity }
];
/** The rain a year's bands, mm: a species is in a band when lo <= rain < hi. */
export const RAIN_BANDS: readonly Band[] = [
  { id: 'r100', lo: 0, hi: 100 },
  { id: 'r250', lo: 100, hi: 250 },
  { id: 'r500', lo: 250, hi: 500 },
  { id: 'r1000', lo: 500, hi: 1000 },
  { id: 'r2000', lo: 1000, hi: 2000 },
  { id: 'wet', lo: 2000, hi: Infinity }
];
/** The seasons, by the species page's heads; "Rainy season" is two keys under one head. */
export const SEASONS: ReadonlyArray<{ id: string; keys: readonly SeasonKey[] }> = [
  { id: 'wet-summers', keys: ['summer'] },
  { id: 'wet-winters', keys: ['winter'] },
  { id: 'rain-spread', keys: ['spread'] },
  { id: 'rainy-season', keys: ['flat', 'even'] },
  { id: 'freezing-winters', keys: ['frozen'] },
  { id: 'little-rain', keys: ['fog'] },
  { id: 'no-season', keys: ['none'] }
];

export const inCold = (b: Band, low: number) => low > b.lo && low <= b.hi;
export const inRain = (b: Band, mm: number) => mm >= b.lo && mm < b.hi;

const ids = (all: ReadonlyArray<{ id: string }>) => new Set(all.map((x) => x.id));
const COLD_IDS = ids(COLD_BANDS), RAIN_IDS = ids(RAIN_BANDS), SEASON_IDS = ids(SEASONS);
/** An address's ticks of one filter, in the filter's own order, unknown ones left out. */
export function ticksOf(v: string | null, which: 'cold' | 'rain' | 'season'): string[] {
  const known = which === 'cold' ? COLD_IDS : which === 'rain' ? RAIN_IDS : SEASON_IDS;
  const asked = new Set((v ?? '').split(',').map((x) => x.trim().toLowerCase()));
  const all = which === 'cold' ? COLD_BANDS : which === 'rain' ? RAIN_BANDS : SEASONS;
  return all.map((x) => x.id).filter((x) => known.has(x) && asked.has(x));
}

/** The season of one head, as the page writes it. */
export const seasonHead = (id: string): string => { const s = SEASONS.find((x) => x.id === id); return s ? SEASON_HEAD[s.keys[0]] : id; };

/** A record-low band in the reader's units: "−20 °C or colder", "above −20, to −10 °C", "above 5 °C". */
export function coldWords(id: string, u: Units): string {
  const b = COLD_BANDS.find((x) => x.id === id);
  if (!b) return id;
  if (b.lo === -Infinity) return `${temp(b.hi, u)} or colder`;
  if (b.hi === Infinity) return `above ${temp(b.lo, u)}`;
  return `above ${temp(b.lo, u)}, to ${temp(b.hi, u)}`;
}
/** A rain band in the reader's units: "under 100 mm", "100 mm to under 250 mm", "2,000 mm or more". */
export function rainBandWords(id: string, u: Units): string {
  const b = RAIN_BANDS.find((x) => x.id === id);
  if (!b) return id;
  if (b.lo === 0) return `under ${rainWords(b.hi, u)}`;
  if (b.hi === Infinity) return `${rainWords(b.lo, u)} or more`;
  return `${rainWords(b.lo, u)} to under ${rainWords(b.hi, u)}`;
}

/** The filter's name in a title and a pill: the habitat's figure, never the plant's (rule 3). */
export function habitatFilterWords(q: { cold: readonly string[]; rain: readonly string[]; season: readonly string[] }, u: Units): string[] {
  const or = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} or ${xs.at(-1)}` : xs[0]);
  const out: string[] = [];
  if (q.cold.length) out.push(`habitat's record low ${or(q.cold.map((x) => coldWords(x, u)))}`);
  if (q.rain.length) out.push(`habitat's rain a year ${or(q.rain.map((x) => rainBandWords(x, u)))}`);
  if (q.season.length) out.push(`habitat's season ${or(q.season.map((x) => seasonHead(x).toLowerCase()))}`);
  return out;
}
