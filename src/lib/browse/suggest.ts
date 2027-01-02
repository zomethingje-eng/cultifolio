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
import { regionsTyped } from '$core/region-names';
import { ANY_PLANT, nearestGenus, singulars } from '$core/search';
import { nameOrder } from './order';
import { queryString, wholeCounts, countIn, facetsOf, EMPTY, GENUS_PAGE_MIN, type Prepared } from './engine';
import { GROUPS, GROUP_SLUG, groupTitle, groupsTyped, LIFE_WORD } from './habitat-filters';
import { postalCodeTyped, WHERE_ROW } from './not-a-name';
import { regionOf, regionFold, level3Of } from './tdwg';
import { placesNamed, placesOf, placeSpelt, placeCodes, type Place } from './place-names';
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
  /** A genus offered because the words typed are the everyday name of a whole group of genera (round 457; `GROUP_OF_GENERA`): above a species that has the words for its own name. */
  word?: true;
}
/** What a place's or a genus's count is of (round 370): "here" could be read as the country. */
const HELD = 'native species in this reference';
const MAX = 6;
/** The rows a results page lists for a sentence: a country's every region (the United States have 51). */
export const ALL_PLACES = 80;
const fold = regionFold;
const fmt = (n: number) => n.toLocaleString('en-GB');

export { EVERYDAY, placeSpelt } from './place-names';
const placeName = (pl: Place) => (pl.kind === 'country' ? pl.c.name : pl.r.label);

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

/** A genus's name typed in the plural ("aloes", "crocuses") as the genus, where the word is no genus itself (round 426). */
function genusAs(p: Prepared, word: string): string {
  const T = taxa(p), f = fold(word);
  return T.genera.includes(f) ? word : singulars(f).find((s) => T.genera.includes(s)) ?? word;
}

/**
 * The genera an everyday name is the name of (round 426; the outside review: "rose" did not offer Rosa, nor "lily" Lilium),
 * read from the names the pages are headed by and from nothing else. A genus is offered where at least `least` of its
 * headlines end with the words typed, more than half of those it has, and 15% (`ofWord`) of all the headlines that end with
 * them or more; of the genera that pass, one with a third as many as the most or more, and as often recorded in cultivation,
 * in those species, as half the most recorded or more. "Rose" ends 69 of the 76 headlines of Rosa. "Cherry" ends 49 of 100 of
 * Prunus, so it is not offered; "daisy" is no one genus's word; "palm" ends all 11 of Phoenix, of 273 that it ends. A word
 * for plants or a part of any (`ANY_PLANT`) offers none: "plant" ends 47 of the 48 of Nepenthes, "pitcher plant".
 * Round 457 (an outside review: "orange" led with Strychnos, six of whose eleven headlines are "… orange"): and only where those species
 * together are recorded in cultivation at least half as often (`grown`) as the one most recorded species whose headline ends so, of
 * whatever genus. Strychnos has 46 to the 18,872 of the bitter orange; Cassiope 14 to the 7,310 of the Mexican heather.
 */
export const GENUS_WORD = { least: 5, share: 0.5, ofWord: 0.15, ofMost: 1 / 3, grown: 0.5, rows: 3 } as const;
export const generaNamed = (p: Prepared, text: string) => taxaNamed(p, text, p.genus);
/**
 * An everyday name of several genera together, which no count of headlines can find (round 457; an outside review: "slipper orchid" led
 * with Cryptostylis ovata). Kept to what is no judgement: the slipper orchids are one subfamily, Cypripedioideae, and these are its genera
 * with more than one species here; most of their pages are headed "… Paphiopedilum", "… Cypripedium" and "… Phragmipedium", so the words end
 * the headline of one page of their 145. In the order growers meet them, the most species first.
 */
export const GROUP_OF_GENERA: ReadonlyArray<{ typed: RegExp; genera: readonly string[]; sub: string }> = [
  { typed: /^(?:lad(?:y|ies)['’]?s? ?)?slipper orchids?$/i, genera: ['Paphiopedilum', 'Cypripedium', 'Phragmipedium'], sub: 'slipper orchids' }
];
/**
 * The other genera a word is the everyday name of, where it is a genus itself (round 442; an outside review: "geranium" gave the genus
 * Geranium and nothing of Pelargonium, the geraniums of balconies). One is offered under the genus typed where `least` of its headlines or
 * more end with the word, 15% of all that do, and those species are recorded in cultivation as often as the typed genus's own, or more:
 * Pelargonium under "geranium" (16,642 to 3,600), Tropaeolum under "nasturtium", Symphyotrichum under "aster"; not Colchicum under "crocus".
 */
export function generaAlso(p: Prepared, text: string): Array<{ i: number; n: number; word: string }> {
  const word = genusAs(p, text.toLowerCase().trim()), at = taxa(p).genera.indexOf(fold(word));
  if (at < 0 || /\s/.test(word)) return [];
  const ends = new Map<number, { n: number; grown: number }>(), tail = new RegExp(`(?:^|[\\s-])${word.replace(/[^\p{L}-]/gu, '')}$`, 'iu');
  let all = 0;
  for (let i = 0; i < p.t.n; i++) {
    const c = p.t.common[i], g = p.genus[i];
    if (!c || g < 0 || !tail.test(c) || notReally(c, word)) continue;
    all++;
    const x = ends.get(g) ?? { n: 0, grown: 0 };
    ends.set(g, { n: x.n + 1, grown: x.grown + Math.max(0, p.t.grown[i]) });
  }
  const own = ends.get(at)?.grown ?? 0;
  return [...ends].filter(([g, x]) => g !== at && x.n >= GENUS_WORD.least && x.n >= GENUS_WORD.ofWord * all && x.grown > 0 && x.grown >= own).sort((a, b) => b[1].grown - a[1].grown).slice(0, 1).map(([i, x]) => ({ i, n: x.n, word }));
}
/** "Mock orange" and "false indigo" are names of what is not one (round 442: "orange" led with Philadelphus, 15 of whose 27 are "… mock-orange"). */
const notReally = (name: string, word: string): boolean => /(?:^|[\s-])(?:mock|false)[\s-]?$/i.test(name.slice(0, name.length - word.length));
/**
 * Round 436: a family by its everyday word, by the same rule ("palm" ends 255 headlines of Arecaceae and offered nothing). Asked
 * only where the words are no genus's ("rose" ends more of Rosa's than of any family's), and only of the family most of those headlines are of.
 */
export const familyNamed = (p: Prepared, text: string) => taxaNamed(p, text, p.t.family).slice(0, 1);
function taxaNamed(p: Prepared, text: string, of: ArrayLike<number>): Array<{ i: number; n: number; word: string }> {
  const typed = text.toLowerCase().replace(/[’‘`ʼ]/g, "'").trim();
  if (fold(typed).length < 3 || genusAs(p, typed) !== typed || taxa(p).genera.includes(fold(typed))) return [];
  if (ANY_PLANT.test(typed)) return [];
  const last = typed.split(' ').at(-1)!, before = typed.slice(0, typed.length - last.length);
  let best: { word: string; all: number; top: number; rows: Array<{ i: number; n: number; grown: number }> } | null = null;
  for (const word of [typed, ...singulars(last).map((s) => before + s)]) {
    const headed = new Map<number, number>(), ends = new Map<number, { n: number; grown: number }>();
    let all = 0, top = 0;
    const z = word.charCodeAt(word.length - 1), Z = word.toUpperCase().charCodeAt(word.length - 1);
    for (let i = 0; i < p.t.n; i++) {
      const c = p.t.common[i];
      if (!c) continue;
      const g = of[i];
      if (g < 0) continue;
      headed.set(g, (headed.get(g) ?? 0) + 1);
      const e = c.charCodeAt(c.length - 1), at = c.length - word.length;
      if ((e !== z && e !== Z) || at < 0 || (at > 0 && !/[\s-]/.test(c[at - 1])) || c.slice(at).toLowerCase() !== word || notReally(c, word)) continue;
      all++;
      top = Math.max(top, p.t.grown[i]);
      const x = ends.get(g) ?? { n: 0, grown: 0 };
      ends.set(g, { n: x.n + 1, grown: x.grown + Math.max(0, p.t.grown[i]) });
    }
    const rows = [...ends].filter(([g, x]) => x.n >= GENUS_WORD.least && x.n > GENUS_WORD.share * headed.get(g)!).map(([i, x]) => ({ i, ...x }));
    if (rows.length) { best = { word, all, top, rows }; break; }
  }
  if (!best) return [];
  const most = Math.max(...best.rows.map((x) => x.n)), grown = Math.max(...best.rows.map((x) => x.grown));
  return best.rows.filter((x) => x.n >= GENUS_WORD.ofWord * best!.all && x.n >= GENUS_WORD.ofMost * most && x.grown >= GENUS_WORD.grown * Math.max(grown, best!.top)).sort((a, b) => b.n - a.n || b.grown - a.grown).slice(0, GENUS_WORD.rows).map(({ i, n }) => ({ i, n, word: best!.word }));
}

interface Taxon { kind: 'genus' | 'family'; name: string; slug: string; n: number; family?: string; near?: true }
function taxaOf(p: Prepared, word: string, counts: Int32Array, w: ReturnType<typeof wholeCounts>, noGuess = false): Taxon[] {
  const as = genusAs(p, word), f = fold(as);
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
    if (n) out.push({ kind: 'group', label: groupTitle(g), sub: `plant group · ${fmt(n)} species`, href: `/group/${GROUP_SLUG[g]}`, n });
  }
  // Round 469 (the owner typed a ZIP code first): a postal code is no plant's name: the two pages that take one.
  if (postalCodeTyped(text)) {
    const at = encodeURIComponent(text.trim());
    out.push({ kind: 'group', label: 'Native where you live', sub: `look up “${text.trim()}” as a postal code`, href: `${WHERE_ROW}${at}#where`, n: 0 }, { kind: 'group', label: 'A climate like yours', sub: 'type it there', href: '/climate-like-yours', n: 0 });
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
  const { found, exact } = placesNamed(s.place, regionsTyped, 4);
  const lead = exact.length ? exact : found.slice(0, 3);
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
      const places = placesOf(pl, regionsTyped);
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
  const placeRows = placesOf(text, regionsTyped);
  const exactPlace = placeSpelt(text);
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
  const genusExact = one.some((tx) => fold(tx.name) === fold(genusAs(p, text)));
  // Round 202: a group or Kew's word named whole comes before the genera that only begin with its letters
  // ("carnivorous" before Carnegiea); a genus spelt as typed stays first.
  const kindOut = kindRows(p, text);
  if (!genusExact) out.push(...kindOut);
  const several = GROUP_OF_GENERA.find((x) => x.typed.test(text));
  for (const name of several?.genera ?? []) {
    const i = p.genera.indexOf(name);
    if (i >= 0) out.push({ kind: 'genus', label: name, sci: name, sub: `genus${w.genusFamily[i] ? ` · ${w.genusFamily[i]}` : ''} · ${several!.sub} · ${fmt(counts[i])} species`, href: `/genus/${slugify(name)}`, n: counts[i], word: true });
  }
  // Round 426: the genera the words are the everyday name of, unless a plant group is named so ("fern"), or a place.
  if (!genusExact && !exactPlace && !kindOut.length && !out.length) for (const { i, n, word } of generaNamed(p, text)) {
    const name = p.genera[i], family = w.genusFamily[i];
    out.push({ kind: 'genus', label: name, sci: name, sub: `genus${family ? ` · ${family}` : ''} · ${fmt(counts[i])} species, ${fmt(n)} of them named “… ${word}”`, href: `/genus/${slugify(name)}`, n: counts[i] });
  }
  const also: Suggestion[] = genusExact && !exactPlace ? generaAlso(p, text).map(({ i, n, word }) => ({ kind: 'genus', label: p.genera[i], sci: p.genera[i], sub: `genus${w.genusFamily[i] ? ` · ${w.genusFamily[i]}` : ''} · ${fmt(counts[i])} species, ${fmt(n)} of them named “… ${word}”`, href: `/genus/${slugify(p.genera[i])}`, n: counts[i] })) : [];
  // Round 436: and the family, where they are the word of no one genus ("palm").
  if (!genusExact && !exactPlace && !out.length) for (const { i, n, word } of familyNamed(p, text)) {
    const name = p.t.families[i];
    out.push({ kind: 'family', label: name, sub: `family · ${fmt(famCount[i])} species, ${fmt(n)} of them named “… ${word}”`, href: `/family/${slugify(name)}`, n: famCount[i] });
  }
  out.push(...(exactPlace && !genusExact ? [...placeOut, ...taxonRows] : [...taxonRows, ...also, ...placeOut]));
  if (genusExact) out.push(...kindOut);
  const seen = new Set<string>();
  return out.filter((s) => (seen.has(s.href) ? false : (seen.add(s.href), true))).slice(0, MAX);
}
