/**
 * The places a typed phrase names: countries, Kew's regions, their former names and their other names. Written for the search
 * box (`suggest.ts`, round eighty-seven); a file of its own since round 415, when the Regions page's box began to read it in the
 * browser: with it there, `suggest.ts` brought the browse engine and the species search along, and every species page paid. For the
 * same reason the reading of a region's words is given by the caller (`Typed`): the search allows a typing error, the box in the
 * browser takes names begun and leaves an error to the server.
 */
import { COUNTRIES, LEVEL3, REGIONS, regionOf, regionFold, aliases, level3Of, type Country, type Region } from './tdwg';
import { FORMER_NAMES } from '$dossier/former-names';

const fold = regionFold;

/** The regions, of these names, that typed words mean. */
export type Typed = (phrase: string, names: readonly string[]) => string[];

export type Place = { kind: 'country'; c: Country } | { kind: 'region'; r: Region; via?: string };

/**
 * Everyday names of countries and regions (round 184, the review hand-off's 68.28): "USA" opened Usak, a province of
 * Turkey, and "US", "UK" and "Canaries" found nothing, though "United States", "Great Britain" and "Canary Islands" did.
 * Each points at what its full name already opens: a country by its ISO code, a region by its TDWG code.
 */
export const EVERYDAY: Readonly<Record<string, { country?: string; region?: string; same?: true }>> = {
  usa: { country: 'US' }, us: { country: 'US' }, 'u s': { country: 'US' }, 'u s a': { country: 'US' }, 'united states of america': { country: 'US' },
  uk: { country: 'GB' }, 'u k': { country: 'GB' }, britain: { country: 'GB' },
  canaries: { region: 'CNY' },
  // `same`: the country's own name in other words, so the row is not "DRC: in DR Congo" (round 422).
  drc: { region: 'ZAI', same: true }, 'd r congo': { region: 'ZAI', same: true }, 'democratic republic of the congo': { region: 'ZAI', same: true }, 'democratic republic of congo': { region: 'ZAI', same: true },
  'republic of the congo': { region: 'CON', same: true },
  crimea: { region: 'KRY' } // Kew's Krym is Crimea, whole: opened, not "the region that takes in" it
};
/** A region whose name in Kew's scheme few readers know, by the name they do (the reviewer's replies 121 and 148): said on its row and its page. */
/** Regions that hold islands far apart under one of their names (round 457; the reviewer's reply 153, 5). */
export const TAKES_IN: Readonly<Record<string, string>> = { NFK: 'Lord Howe Island' };
export const KEWS_NAME_FOR: Readonly<Record<string, string>> = { KRY: 'Crimea', KRI: 'Crete', COR: 'Corsica', SAR: 'Sardinia', SIC: 'Sicily, with Malta', BAL: 'the Balearic Islands', FOR: 'the Faroe Islands' };
/** The score below which a place is one spelt as typed (its name, an everyday name or an other name of it, whole). */
const EXACT = 1;
export const placeCodes = (pl: Place) => (pl.kind === 'country' ? [...pl.c.regions] : [pl.r.code]);

/**
 * The places a phrase names, the nearest first: a name spelt as typed, then one begun so, then one whose words are begun
 * or one typing error away (`regionsTyped`), then an other name of a region ("Limpopo"). A country and a region that
 * hold the same level-3 regions (Mexico, both) are one row: the region's page.
 */
let folded: { countries: Array<[string, Country]>; regions: Array<[string, Region]>; former: Array<[string, Region]>; aliases: Array<[string, ReturnType<typeof aliases>[number]]>; labels: string[] } | null = null;
const places = () => (folded ??= {
  countries: [...COUNTRIES.values()].filter((c) => c.regions.length).map((c) => [fold(c.name), c]),
  regions: [...REGIONS.values()].sort((a, b) => b.level - a.level).map((r) => [fold(r.label), r]),
  // Round 313: a region's former name ("Yugoslavia", "Turkey") offers the region, shown under its name now.
  former: FORMER_NAMES.flatMap(([code, name]) => { const r = regionOf(code); return r ? [[fold(name), r] as [string, Region]] : []; }),
  aliases: aliases().filter((a) => a.regions.length <= 3).map((a) => [fold(a.name), a]),
  labels: LEVEL3.map((r) => r.label)
});
/** Whether the last `placesOf` found a place spelt as typed (read straight after the call). */
let lastExact = false;
/** The places the last `placesOf` found spelt as typed, in its order. */
let exactPlaces: Place[] = [];
/**
 * Whether the words are a place spelt as typed: a country, a TDWG region, an everyday name or an other name of one,
 * whole (round 184, 68.2). The species search reads it too, so "Atacama" is never retried as the genus Atalaya.
 */
export function placeSpelt(phrase: string): boolean {
  placesOf(phrase, () => []);
  return lastExact;
}
export function placesOf(phrase: string, typed: Typed, max = 4): Place[] {
  const f = fold(phrase);
  lastExact = false;
  exactPlaces = [];
  const P = places();
  if (f.length < 2) return [];
  const scored: Array<{ pl: Place; score: number; order: number }> = [];
  let order = 0;
  const add = (pl: Place, score: number) => scored.push({ pl, score, order: order++ });
  const every = EVERYDAY[f];
  if (every?.country) { const c = COUNTRIES.get(every.country); if (c) add({ kind: 'country', c }, 0); }
  if (every?.region) { const r = regionOf(every.region); if (r) add({ kind: 'region', r, ...(every.same ? {} : { via: phrase.trim() }) }, 0); }
  for (const [x, c] of P.countries) if (x === f || (f.length >= 3 && x.startsWith(f))) add({ kind: 'country', c }, x === f ? 0 : 1);
  for (const [x, r] of P.regions) if (x === f || (f.length >= 3 && x.startsWith(f))) add({ kind: 'region', r }, x === f ? 0 : 1);
  for (const [x, r] of P.former) if (x === f || (f.length >= 3 && x.startsWith(f))) add({ kind: 'region', r }, x === f ? 0 : 1);
  for (const name of typed(phrase, P.labels)) { const r = LEVEL3.find((x) => x.label === name); if (r) add({ kind: 'region', r }, 2); }
  // An other name begun so only from four letters: "usa" began "Usak" (round 184, 68.28). One spelt whole is exact.
  if (f.length >= 3) for (const [x, a] of P.aliases) if (x === f || (f.length >= 4 && x.startsWith(f))) for (const code of a.regions) { const r = regionOf(code); if (r) add({ kind: 'region', r, via: a.name }, x === f ? 0.5 : 3); }
  scored.sort((a, b) => a.score - b.score || a.order - b.order);
  lastExact = scored.some((x) => x.score < EXACT);
  const out: Place[] = [];
  const seen = new Set<string>();
  for (const { pl, score } of scored) {
    const set = [...placeCodes(pl).flatMap((c) => level3Of(c))].sort().join(',');
    if (seen.has(set)) continue;
    seen.add(set);
    // Of a country and a region with the same regions, the region's page (it has its own figures), named as the country is.
    const twin = pl.kind === 'country' ? scored.find((x) => x.pl.kind === 'region' && !x.pl.via && [...level3Of(x.pl.r.code)].sort().join(',') === set) : undefined;
    out.push(twin ? twin.pl : pl);
    if (score < EXACT) exactPlaces.push(twin ? twin.pl : pl);
  }
  return out.slice(0, max);
}
/** Round 415: the places a word names, for the Regions page's box (`where-live.ts`), and those spelt as typed. */
export function placesNamed(phrase: string, typed: Typed, max: number): { found: Place[]; exact: Place[] } {
  const found = placesOf(phrase, typed, max);
  return { found, exact: [...exactPlaces] };
}
