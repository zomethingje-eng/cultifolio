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
import { ARCH, type ArchKey } from '$core/arch';

/**
 * Round 202 (the review hand-off's 77, step one, the rest): six filters in all, read the same way. The habitat's coldest
 * month's mean night (`night`), the second cold figure, never merged with the record low (77.3); the care group
 * (`group`, the site's care groups, `$core/arch`, unchanged); and Kew's life form (`life`), by the words Kew's own
 * descriptions use, quoted and named as Kew's (77.2).
 */
export type FacetKey = 'cold' | 'night' | 'rain' | 'season' | 'group' | 'life';
export const FACET_KEYS: readonly FacetKey[] = ['cold', 'night', 'rain', 'season', 'group', 'life'];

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
/**
 * The coldest month's mean night's bands, °C, as the record low's are (lo < night <= hi): a month's mean is warmer than its
 * coldest nights, so the bands sit higher than the record low's.
 */
export const NIGHT_BANDS: readonly Band[] = [
  { id: 'm10', lo: -Infinity, hi: -10 },
  { id: 'm5', lo: -10, hi: -5 },
  { id: 'z0', lo: -5, hi: 0 },
  { id: 'p5', lo: 0, hi: 5 },
  { id: 'p10', lo: 5, hi: 10 },
  { id: 'warm', lo: 10, hi: Infinity }
];
/** The care groups, in the drawing's order (the review hand-off's mock 11), then the two it did not draw. */
export const GROUPS: readonly ArchKey[] = ['arid', 'geophyte', 'orchid', 'carnivore', 'temperate', 'tropical', 'epiphyte', 'moist'];
/** One letter a group, for the browse table's `grp`; '-' where the page states no group. */
export const GROUP_LETTER: Record<ArchKey, string> = { arid: 'a', geophyte: 'g', orchid: 'o', carnivore: 'c', temperate: 'w', tropical: 't', epiphyte: 'e', moist: 'm' };
export const LETTER_GROUP = Object.fromEntries(Object.entries(GROUP_LETTER).map(([k, l]) => [l, k])) as Record<string, ArchKey>;
/** Kew writes one life form two ways (round 457): "epiphyte" on 6,388 pages and "epiphytic" on 899, and a tick of one left out the other. */
const ONE_FORM: Readonly<Record<string, string>> = { epiphytic: 'epiphyte', lithophytic: 'lithophyte' };
const oneForm = (w: string) => ONE_FORM[w] ?? w;
/** The words of Kew's life form a filter offers: each word of the description, "or", "and" and the like set aside. */
const NOT_A_FORM = new Set(['or', 'and', 'a', 'an', 'the', 'of', 'to', 'with', 'in']);
export function lifeWordsOf(lifeform: string | null | undefined): string[] {
  return [...new Set(((lifeform ?? '').toLowerCase().match(/[a-z]+/g) ?? []).map(oneForm))].filter((w) => w.length > 1 && !NOT_A_FORM.has(w));
}
export const LIFE_WORD = /^[a-z]{2,30}$/;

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

/** Each fixed filter's choices, in its own order (Kew's life form has none fixed: its words are the table's). */
export const FIXED: Record<Exclude<FacetKey, 'life'>, readonly string[]> = {
  cold: COLD_BANDS.map((x) => x.id),
  night: NIGHT_BANDS.map((x) => x.id),
  rain: RAIN_BANDS.map((x) => x.id),
  season: SEASONS.map((x) => x.id),
  group: GROUPS
};
/**
 * An address's ticks of one filter, in the filter's own order, unknown ones left out. Kew's life form's ticks are words,
 * kept in the order asked (at most eight); a word the table does not hold matches nothing, and the page says so by its
 * count.
 */
export function ticksOf(v: string | null, which: FacetKey): string[] {
  const asked = (v ?? '').split(',').map((x) => x.trim().toLowerCase());
  if (which === 'life') return [...new Set(asked.filter((x) => LIFE_WORD.test(x) && !NOT_A_FORM.has(x)).map(oneForm))].slice(0, 8);
  const set = new Set(asked);
  return FIXED[which].filter((x) => set.has(x));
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
/** A band of the coldest month's mean night, in the reader's units, as `coldWords` says a record low's. */
export function nightWords(id: string, u: Units): string {
  const b = NIGHT_BANDS.find((x) => x.id === id);
  if (!b) return id;
  if (b.lo === -Infinity) return `${temp(b.hi, u)} or colder`;
  if (b.hi === Infinity) return `above ${temp(b.lo, u)}`;
  return `above ${temp(b.lo, u)}, to ${temp(b.hi, u)}`;
}
/** A group's label, as the species page gives it ("Cactus or succulent"). */
export const groupWords = (id: string): string => (ARCH as Record<string, { lab: string }>)[id]?.lab ?? id;
/** A choice of any filter, in the reader's units. */
export function facetWords(key: FacetKey, id: string, u: Units): string {
  if (key === 'cold') return coldWords(id, u);
  if (key === 'night') return nightWords(id, u);
  if (key === 'rain') return rainBandWords(id, u);
  if (key === 'season') return seasonHead(id);
  if (key === 'group') return groupWords(id);
  return id;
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
export function habitatFilterWords(q: Partial<Record<FacetKey, readonly string[]>>, u: Units): string[] {
  return FACET_KEYS.map((k) => facetFilterWords(k, q[k] ?? [], u)).filter((x): x is string => !!x);
}
/** One filter's words, its ticks together; undefined for none ticked. */
export function facetFilterWords(key: FacetKey, ticks: readonly string[], u: Units): string | undefined {
  if (!ticks.length) return undefined;
  const or = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} or ${xs.at(-1)}` : xs[0]);
  if (key === 'cold') return `habitat's record low ${or(ticks.map((x) => coldWords(x, u)))}`;
  if (key === 'night') return `habitat's coldest month, mean night ${or(ticks.map((x) => nightWords(x, u)))}`;
  if (key === 'rain') return `habitat's rain a year ${or(ticks.map((x) => rainBandWords(x, u)))}`;
  if (key === 'season') return `habitat's season ${or(ticks.map((x) => seasonHead(x).toLowerCase()))}`;
  if (key === 'group') return `plant group ${or(ticks.map((x) => groupWords(x).toLowerCase()))}`;
  return `Kew's life form with ${or(ticks.map((x) => `“${x}”`))}`;
}

/**
 * Round 202 (77.2): each care group's own page (/group/<slug>), by its name in the plural, and the words the search
 * reads as the group ("carnivorous" answered the saguaro, by its first letters). A word is the group's when it is one of
 * these, whole, or the first letters of one, four letters or more.
 */
const slugOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const GROUP_SLUG: Record<ArchKey, string> = Object.fromEntries(GROUPS.map((k) => [k, slugOf(ARCH[k].many ?? ARCH[k].lab)])) as Record<ArchKey, string>;
export const GROUP_BY_SLUG = new Map<string, ArchKey>(GROUPS.map((k) => [GROUP_SLUG[k], k]));
/** A group's name as a page heads with it: "Carnivorous plants". */
export const groupTitle = (k: ArchKey): string => { const m = ARCH[k].many ?? ARCH[k].lab; return m.charAt(0).toUpperCase() + m.slice(1); };
export const GROUP_WORDS: Record<ArchKey, readonly string[]> = {
  arid: ['cactus', 'cacti', 'succulent', 'succulents', 'cactus or succulent', 'cacti and succulents'],
  geophyte: ['bulb', 'bulbs', 'tuber', 'tubers', 'caudex', 'caudiciform', 'caudiciforms', 'bulb, tuber or caudex', 'bulbs, tubers and caudiciforms'],
  orchid: ['orchid', 'orchids'],
  carnivore: ['carnivorous', 'carnivorous plant', 'carnivorous plants', 'carnivore', 'carnivores'],
  temperate: ['temperate garden plant', 'temperate garden plants'],
  tropical: ['tropical foliage', 'tropical foliage plant', 'tropical foliage plants', 'foliage plant', 'foliage plants'],
  epiphyte: ['epiphyte', 'epiphytes', 'epiphytic'],
  moist: ['fern', 'ferns', 'moss', 'mosses', 'fern or moss', 'ferns and mosses']
};
/** The groups a typed phrase names: a word of the group, whole, or begun with four letters or more. */
export function groupsTyped(phrase: string): ArchKey[] {
  const f = phrase.toLowerCase().replace(/\s+/g, ' ').trim();
  if (f.length < 3) return [];
  const whole = GROUPS.filter((k) => GROUP_WORDS[k].includes(f));
  if (whole.length) return whole;
  return f.length >= 4 ? GROUPS.filter((k) => GROUP_WORDS[k].some((w) => w.startsWith(f))) : [];
}
