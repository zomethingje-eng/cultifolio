/**
 * The search box's browse rows (round eighty-seven, C3): what a query names besides species, each a view of the browse
 * engine with its count. A genus ("hood", "hodia"), a family ("apoc"), a country ("namib"), a TDWG region ("cape prov",
 * and its other names: "Limpopo", "Transvaal", "Oaxaca"), and a genus or family with a place ("hoodia namib": Hoodia
 * native to Namibia). The species rows are the catalogue's own search (/api/search), asked beside this, unchanged.
 *
 * A name is matched as its letters are typed, from their start, or one typing error from a whole word of four letters
 * or more ($core/regions' `regionsTyped`, the search's `nearestGenus` for a genus); never by a guess at what was meant.
 */
import { slugify, withoutSign } from '$core/names';
import { regionsTyped } from '$core/regions';
import { nearestGenus } from '$core/search';
import { nameOrder } from './order';
import { queryString, wholeCounts, countIn, facetsOf, EMPTY, GENUS_PAGE_MIN, type Prepared } from './engine';
import { GROUPS, GROUP_SLUG, groupTitle, groupsTyped, LIFE_WORD } from './habitat-filters';
import { COUNTRIES, LEVEL3, REGIONS, regionOf, regionFold, aliases, level3Of, type Country, type Region } from './tdwg';
import { FORMER_NAMES } from '$dossier/former-names';
import { placeSentence, type PlaceSentence } from './place-sentence';

export type SuggestKind = 'combined' | 'genus' | 'family' | 'country' | 'region' | 'group' | 'life';
export interface Suggestion {
  kind: SuggestKind;
  /** What the row says, with `sci` set in the serif where it is a scientific name. */
  label: string;
  sci?: string;
  /** Its kind and figures, in words. */
  sub: string;
  href: string;
  n: number;
  /** A row of a sentence that names a place (round 366; `placeSentence`): the box and the results page head these "Places". */
  place?: true;
  /** A genus not spelt as typed but nearest to it by the search's rule (`nearestGenus`), headed "The nearest name" (round 366). */
  near?: true;
}
/** What a place's or a genus's count is of (round 370): "here" could be read as the country. */
const HELD = 'native species in this reference';
const MAX = 6;
/** The rows a results page lists for a sentence: a country's every region (the United States have 51). */
export const ALL_PLACES = 80;
const fold = regionFold;
const fmt = (n: number) => n.toLocaleString('en-GB');

type Place = { kind: 'country'; c: Country } | { kind: 'region'; r: Region; via?: string };

/**
 * Everyday names of countries and regions (round 184, the review hand-off's 68.28): "USA" opened Usak, a province of
 * Turkey, and "US", "UK" and "Canaries" found nothing, though "United States", "Great Britain" and "Canary Islands" did.
 * Each points at what its full name already opens: a country by its ISO code, a region by its TDWG code.
 */
export const EVERYDAY: Readonly<Record<string, { country?: string; region?: string }>> = {
  usa: { country: 'US' }, us: { country: 'US' }, 'u s': { country: 'US' }, 'u s a': { country: 'US' }, 'united states of america': { country: 'US' },
  uk: { country: 'GB' }, 'u k': { country: 'GB' }, britain: { country: 'GB' },
  canaries: { region: 'CNY' }
};
/** The score below which a place is one spelt as typed (its name, an everyday name or an other name of it, whole). */
const EXACT = 1;
const placeCodes = (pl: Place) => (pl.kind === 'country' ? [...pl.c.regions] : [pl.r.code]);
const placeName = (pl: Place) => (pl.kind === 'country' ? pl.c.name : pl.r.label);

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
  placesOf(phrase);
  return lastExact;
}
function placesOf(phrase: string): Place[] {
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
  if (every?.region) { const r = regionOf(every.region); if (r) add({ kind: 'region', r, via: phrase.trim() }, 0); }
  for (const [x, c] of P.countries) if (x === f || (f.length >= 3 && x.startsWith(f))) add({ kind: 'country', c }, x === f ? 0 : 1);
  for (const [x, r] of P.regions) if (x === f || (f.length >= 3 && x.startsWith(f))) add({ kind: 'region', r }, x === f ? 0 : 1);
  for (const [x, r] of P.former) if (x === f || (f.length >= 3 && x.startsWith(f))) add({ kind: 'region', r }, x === f ? 0 : 1);
  for (const name of regionsTyped(phrase, P.labels)) { const r = LEVEL3.find((x) => x.label === name); if (r) add({ kind: 'region', r }, 2); }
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
  return out.slice(0, 4);
}

/** Per table: the genera's and families' names folded, and their counts, made once. */
const taxaHeld = new WeakMap<Prepared, { genera: string[]; families: string[]; genus: Int32Array; family: Int32Array; climate: Int32Array }>();
function taxa(p: Prepared) {
  let x = taxaHeld.get(p);
  if (!x) {
    // `climate`: each genus's species with a habitat climate (round 104): a genus with none says so once, on its row.
    const genus = new Int32Array(p.genera.length), family = new Int32Array(p.t.families.length), climate = new Int32Array(p.genera.length);
    for (let i = 0; i < p.t.n; i++) { genus[p.genus[i]]++; if (p.t.climate[i] === 'o') climate[p.genus[i]]++; if (p.t.family[i] >= 0) family[p.t.family[i]]++; }
    taxaHeld.set(p, (x = { genera: p.genera.map((g) => fold(withoutSign(g))), families: p.t.families.map(fold), genus, family, climate }));
  }
  return x;
}

interface Taxon { kind: 'genus' | 'family'; name: string; slug: string; n: number; family?: string; near?: true }
function taxaOf(p: Prepared, word: string, counts: Int32Array, w: ReturnType<typeof wholeCounts>, noGuess = false): Taxon[] {
  const f = fold(word);
  if (f.length < 2 || /\s/.test(word.trim())) return [];
  const T = taxa(p);
  const genera: Array<{ g: string; i: number }> = [];
  T.genera.forEach((x, i) => { if (x.startsWith(f)) genera.push({ g: p.genera[i], i }); });
  genera.sort((a, b) => Number(T.genera[b.i] === f) - Number(T.genera[a.i] === f) || counts[b.i] - counts[a.i]);
  // A genus spelt as typed is the only taxon read (round 184, 68.27): "aloe" was Aloe and Aloestrela, "euphorbia" that
  // genus and Euphorbiaceae, so "aloe madagascar" had no row. A family is taken only where no genus is spelt so.
  const exact = genera.find(({ i }) => T.genera[i] === f);
  if (exact) return [{ kind: 'genus', name: exact.g, slug: slugify(exact.g), n: counts[exact.i], family: w.genusFamily[exact.i] }];
  let out: Taxon[] = genera.slice(0, 3).map(({ g, i }) => ({ kind: 'genus', name: g, slug: slugify(g), n: counts[i], family: w.genusFamily[i] }));
  if (!out.length && f.length >= 4 && !noGuess) {
    // A genus two letters off and no other ("hodia" is Hoodia), as the catalogue's search reads one.
    const near = nearestGenus(word, p.genera);
    const i = near ? p.genera.indexOf(near) : -1;
    if (i >= 0) out = [{ kind: 'genus', name: near!, slug: slugify(near!), n: counts[i], family: w.genusFamily[i], near: true }];
  }
  if (f.length >= 3) T.families.forEach((x, i) => { if (x.startsWith(f)) out.push({ kind: 'family', name: p.t.families[i], slug: slugify(p.t.families[i]), n: 0 }); });
  return out;
}

/**
 * Round 202 (the review hand-off's 77.2): the care groups and Kew's life form's words, counted once a table, for the
 * search's rows: "carnivorous" offers the group's page; "geophyte", one of Kew's words, the species Kew so describes.
 */
const kindsHeld = new WeakMap<Prepared, { groups: Map<string, number>; life: Map<string, number> }>();
function kinds(p: Prepared) {
  let x = kindsHeld.get(p);
  if (!x) {
    const f = facetsOf(p);
    const groups = new Map<string, number>(), life = new Map<string, number>();
    if (!f.group.absent) for (let i = 0; i < p.t.n; i++) for (const k of GROUPS) if (f.group.inside(k, i)) groups.set(k, (groups.get(k) ?? 0) + 1);
    if (!f.life.absent) for (let i = 0; i < p.t.n; i++) for (const w of f.life.ids) if (f.life.inside(w, i)) life.set(w, (life.get(w) ?? 0) + 1);
    kindsHeld.set(p, (x = { groups, life }));
  }
  return x;
}
function kindRows(p: Prepared, text: string): Suggestion[] {
  const k = kinds(p), out: Suggestion[] = [];
  for (const g of groupsTyped(text)) {
    const n = k.groups.get(g) ?? 0;
    if (n) out.push({ kind: 'group', label: groupTitle(g), sub: `care group · ${fmt(n)} species`, href: `/group/${GROUP_SLUG[g]}`, n });
  }
  // Kew's word only as typed, whole: a description is Kew's, and the row says so.
  const word = text.toLowerCase().trim();
  const n = LIFE_WORD.test(word) ? k.life.get(word) ?? 0 : 0;
  if (n) out.push({ kind: 'life', label: `Kew's life form “${word}”`, sub: `Kew's description · ${fmt(n)} species`, href: `/browse${queryString({ ...EMPTY, life: [word] })}`, n });
  return out;
}

/**
 * The rows of a sentence that names a place (round 366): the taxon in it with the place, where the sentence has one; then
 * the place, and, where one place is meant, each level-3 region of it with its count, the most first. A name that is a
 * country and a region of another ("Georgia") gives both and no parts, since the reader says which. A country Kew's regions
 * do not draw ("Croatia") is the region that takes it in, said so.
 */
function sentenceRows(p: Prepared, s: PlaceSentence, max: number): Suggestion[] {
  const w = wholeCounts(p);
  const found = placesOf(s.place);
  const lead = exactPlaces.length ? [...exactPlaces] : found.slice(0, 3);
  const out: Suggestion[] = [];
  const add = (x: Omit<Suggestion, 'place'>) => { if (x.n && !out.some((o) => o.href === x.href)) out.push({ ...x, place: true }); };
  if (s.taxon && !/\s/.test(s.taxon)) {
    const [tx] = taxaOf(p, s.taxon, taxa(p).genus, w);
    if (tx) for (const pl of lead) {
      const q2 = { ...(tx.kind === 'genus' ? { g: tx.slug } : { f: tx.slug }), r: placeCodes(pl) };
      const n = countIn(p, q2, q2.r);
      add({ kind: 'combined', label: `${tx.name} native to ${placeName(pl)}`, ...(tx.kind === 'genus' ? { sci: tx.name } : {}), sub: `${fmt(n)} ${HELD}`, href: `/browse${queryString({ ...EMPTY, ...q2 })}`, n });
    }
  }
  for (const pl of lead) {
    if (pl.kind === 'country') {
      const c = pl.c, n = w.countries.get(c.iso) ?? 0;
      if (c.shared) {
        const names = c.regions.map((x) => regionOf(x)!.label);
        add({ kind: 'country', label: `Plants native to ${names.join(', ')}`, sub: `${names.length === 1 ? 'the region that takes' : 'the regions that take'} in the country ${c.name} · ${fmt(n)} ${HELD}`, href: `/browse${queryString({ ...EMPTY, r: [...c.regions] })}`, n });
      } else add({ kind: 'country', label: `Plants native to ${c.name}`, sub: `${lead.length > 1 ? 'the country · ' : ''}${fmt(n)} ${HELD}`, href: `/browse${queryString({ ...EMPTY, r: [...c.regions] })}`, n });
    } else {
      const r = pl.r, n = w.regions.get(r.code) ?? 0, up = r.up ? regionOf(r.up)?.label : undefined;
      const said = pl.via && fold(pl.via) !== fold(r.label) ? `the region that takes in ${pl.via} · ` : lead.length > 1 && up ? `a region of ${up} · ` : '';
      add({ kind: 'region', label: `Plants native to ${r.label}`, sub: `${said}${fmt(n)} ${HELD}`, href: `/region/${r.slug}`, n });
    }
  }
  if (lead.length === 1) {
    const parts = [...new Set(placeCodes(lead[0]).flatMap((c) => level3Of(c)))].map((c) => ({ r: regionOf(c)!, n: w.regions.get(c) ?? 0 }));
    if (parts.length > 1) for (const { r, n } of parts.sort((a, b) => b.n - a.n || nameOrder(a.r.label, b.r.label))) add({ kind: 'region', label: r.label, sub: `${fmt(n)} native species`, href: `/region/${r.slug}`, n });
  }
  return out.slice(0, max);
}

/** The sentence a query is, where its place holds: a weak one ("flowers of …") only where the place is spelt whole. */
export function sentenceOf(q: string): PlaceSentence | null {
  const s = placeSentence(q);
  return s && (s.strong || placeSpelt(s.place)) ? s : null;
}

/** The rows for a query, the combined ones first, at most six; a sentence's places alone, `max` of them. */
export function suggest(p: Prepared, q: string, max = MAX): Suggestion[] {
  const text = q.normalize('NFKC').replace(/\s+/g, ' ').trim().slice(0, 80);
  const words = text.split(' ').filter(Boolean);
  if (!words.length || fold(text).length < 2) return [];
  const sentence = sentenceOf(text);
  if (sentence) return sentence.place ? sentenceRows(p, sentence, max) : [];
  const w = wholeCounts(p);
  const { genus: counts, family: famCount, climate: climCount } = taxa(p);
  const out: Suggestion[] = [];

  // A taxon and a place, in either order ("hoodia namib", "namibia hoodia").
  if (words.length >= 2) {
    for (const [t, pl] of [[words[0], words.slice(1).join(' ')], [words[words.length - 1], words.slice(0, -1).join(' ')]] as const) {
      const taxa = taxaOf(p, t, counts, w).filter((x) => x.kind === 'family' || x.n >= 1);
      const places = placesOf(pl);
      if (taxa.length !== 1 || !places.length) continue;
      const tx = taxa[0];
      const made: Array<{ place: Place; n: number }> = [];
      for (const place of places.slice(0, 2)) {
        const q2 = { ...(tx.kind === 'genus' ? { g: tx.slug } : { f: tx.slug }), r: placeCodes(place) };
        const n = countIn(p, q2, q2.r);
        if (!n) continue;
        // Round 184 (68.38): a country and a region of one name and the same count are one row; of different counts each
        // is named apart ("Namibia (TDWG region)").
        if (made.some((m) => m.n === n && placeName(m.place) === placeName(place))) continue;
        const twinName = made.some((m) => placeName(m.place) === placeName(place));
        made.push({ place, n });
        out.push({ kind: 'combined', label: `${tx.name} native to ${placeName(place)}${twinName ? ` (${place.kind === 'country' ? 'country' : 'TDWG region'})` : ''}`, ...(tx.kind === 'genus' ? { sci: tx.name } : {}), sub: `${tx.kind} and ${place.kind === 'country' ? 'country' : 'region'} · ${fmt(n)} species`, href: `/browse${queryString({ ...EMPTY, ...q2 })}`, n });
      }
      if (out.length) break;
    }
  }

  // The whole query as one name: a genus, a family, a place. A place spelt as typed ("Tibet", "Atacama", "California")
  // comes first and no genus is guessed for it; a genus that only begins with the letters comes after it (round 184,
  // 68.2: "Tibet" opened Tibetiodes, "California" Salicornia by a guess two letters off, since Enter takes the first row).
  const placeRows = placesOf(text);
  const exactPlace = lastExact;
  const one = words.length === 1 ? taxaOf(p, words[0], counts, w, exactPlace) : [];
  const taxonRows: Suggestion[] = [];
  const placeOut: Suggestion[] = [];
  for (const tx of one) {
    if (tx.kind === 'genus') {
      if (tx.n < GENUS_PAGE_MIN) continue; // a genus of one species is its species' row
      // Said once here, where the whole genus has no habitat climate, so its species' rows need not each say it (round 104).
      const none = climCount[p.genera.indexOf(tx.name)] === 0;
      taxonRows.push({ kind: 'genus', label: tx.name, sci: tx.name, sub: `genus${tx.family ? ` · ${tx.family}` : ''} · ${fmt(tx.n)} species${none ? ', 0 with a habitat climate' : ''}`, href: `/genus/${tx.slug}`, n: tx.n, ...(tx.near ? { near: true as const } : {}) });
    } else {
      const i = p.familyBySlug.get(tx.slug)!;
      taxonRows.push({ kind: 'family', label: tx.name, sub: `family · ${fmt(famCount[i])} species`, href: `/family/${tx.slug}`, n: famCount[i] });
    }
  }
  for (const pl of placeRows) {
    if (pl.kind === 'country') {
      const c = pl.c, n = w.countries.get(c.iso) ?? 0;
      if (!n) continue;
      const with_ = c.regions.length > 1 ? `TDWG's ${c.regions.map((x) => regionOf(x)!.label).slice(0, 3).join(', ')}${c.regions.length > 3 ? ` and ${c.regions.length - 3} more` : ''}` : c.shared ? `part of TDWG's ${regionOf(c.regions[0])!.label}` : `TDWG's ${regionOf(c.regions[0])!.label}`;
      placeOut.push({ kind: 'country', label: `Native to ${c.name}`, sub: `country · ${with_} · ${fmt(n)} species`, href: `/browse${queryString({ ...EMPTY, r: [...c.regions] })}`, n });
    } else {
      const r = pl.r, n = w.regions.get(r.code) ?? 0;
      if (!n) continue;
      const level = r.level === 3 ? `TDWG region ${r.code}` : `${r.level === 2 ? 'TDWG region' : 'TDWG continent'} of ${level3Of(r.code).length} level-3 regions`;
      placeOut.push({ kind: 'region', label: pl.via ? `${pl.via}: in ${r.label}` : r.label, sub: `${level}${pl.via ? `, which takes in ${pl.via}` : ''} · ${fmt(n)} species`, href: `/region/${r.slug}`, n });
    }
  }
  // A genus spelt exactly as typed stays first ("Aloe"); else an exact place leads the genera that only begin so.
  const genusExact = one.some((tx) => fold(tx.name) === fold(text));
  // Round 202: a group or Kew's word named whole comes before the genera that only begin with its letters
  // ("carnivorous" before Carnegiea); a genus spelt as typed stays first.
  const kindOut = kindRows(p, text);
  if (!genusExact) out.push(...kindOut);
  out.push(...(exactPlace && !genusExact ? [...placeOut, ...taxonRows] : [...taxonRows, ...placeOut]));
  if (genusExact) out.push(...kindOut);
  const seen = new Set<string>();
  return out.filter((s) => (seen.has(s.href) ? false : (seen.add(s.href), true))).slice(0, MAX);
}
