/**
 * The list sources' readers, one a source, under the id of its card (src/lib/dossier/list-cards.ts). A reader is the
 * part of a description that is the source's own: where its file is, the columns that hold the name and the fact, and
 * how the fact is worded. Everything else is the loader's (scripts/lists/loader.ts). Round 291 wrote the first, for the
 * seed dormancy table; round 297 the other six of the lists the counts kept (the data hand-off's sources 4, 6, 7, 9,
 * 10 and 12).
 *
 * Each reader is two parts: `rows(dir)`, which opens the file, and a function of the file's tables that gives the rows
 * (`organRows`, `supportRows`, ...), which the unit tests call with tables written by hand. A fact a reader has no
 * words for (a code the fixed table lacks) is kept as a fact and not worded, so its page is stored as "not shown"
 * and counted, never as "none" and never guessed at (rule 3).
 *
 * The wording of a row is the strings named `..._LINE` here and the row's label and credit on the card, as the
 * reviewer's reply 11 wrote them (17 December 2026): a change of wording is a change of those and of nothing else.
 * Every code or foreign term is worded by a fixed table in src/lib/dossier/list-terms.ts, which /about/data prints.
 * A list is cut inside the row (four vegetation types, four classes of use), then a count in plain words; GloNAF's
 * areas past ten are counted by continent (the reviewer's reply 12).
 *
 * `bare` on a reader: the list writes no author beside its names, so the owner's ruling of 17 December 2026 applies
 * to it (scripts/lists/list-lib.ts). Sources 4, 6, 8 and 12 are such lists; 7, 9 and 10 write an author or a number.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { unzipSync, strFromU8 } from 'fflate';
import { readWorkbook } from '../size/xlsx';
import { readRData, frameOf, cell } from './rdata';
import { col, parseDelimited, readText, type Places, type Row } from './list-lib';
import { nameOrder } from '../../src/lib/browse/order';
import type { ListReader, PageEntry } from './loader';
import type { ListsOf } from '../../src/lib/dossier/list-marks';
import { LIST_READERS_UX4 } from './descriptions-ux4';
import { LIST_READERS_EFLORA } from './eflora';
import { unitName } from '../../src/lib/core/regions';
import { BR_NOT_KNOWN, BR_SUBSTRATE, BR_VEGETATION, DORMANCY, EIVE_DIMS, GLONAF_COUNTRY, GLONAF_STRETCH, GRIN_ALONE_NOT_SHOWN, GRIN_LEFT_OUT, GRIN_FOOD, GRIN_POISON, GRIN_USES, ORGAN, ORGAN_QUIET, SUPPORT, SUPPORT_QUIET } from '../../src/lib/dossier/list-terms';
import { NO_ENTRY, NOT_SHOWN } from '../../src/lib/dossier/lists';
import { BELOW } from '../../src/lib/dossier/food-note';
import { GRIN_NAMES_SHOWN, grinExcluded, grinNameOdd } from '../../src/lib/dossier/grin-names';

export { DORMANCY };

/** "a", "a and b", "a, b and c". */
export const listWords = (xs: readonly string[]): string => (xs.length <= 1 ? xs.join('') : xs.length === 2 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const fill = (line: string, o: Readonly<Record<string, string | number>>): string => line.replace(/\{(\w+)\}/g, (_, k: string) => String(o[k] ?? ''));
const zipText = (path: string, members: readonly string[]): Record<string, string> => {
  const z = unzipSync(readFileSync(path), { filter: (f) => members.includes(f.name) });
  for (const m of members) if (!z[m]) throw new Error(`${path} holds no ${m}`);
  return Object.fromEntries(members.map((m) => [m, strFromU8(z[m])]));
};
const tsv = (text: string): string[][] => text.split(/\r?\n/).filter(Boolean).map((l) => l.split('\t'));

// ---- Kew's areas (TDWG level 3), for a scope and for GloNAF's regions -----------------------------------------------

type Levels = { l1: Array<[string, string]>; l2: Array<[string, string, string]>; l3: Array<[string, string, string]>; countries: Record<string, { name: string; own: string[]; main: string[]; also: string[] }> };
const levels = JSON.parse(readFileSync(new URL('../../src/lib/browse/tdwg-levels.json', import.meta.url), 'utf8')) as Levels;
/** Kew's level-3 areas by code, each with the name a person reads ("The Gambia"): the name of the area's own page under /region/ (src/lib/browse/tdwg.ts writes it by the same rule; r297a holds the two letter for letter). */
export const AREA_NAME: ReadonlyMap<string, string> = new Map(levels.l3.map(([code, name]) => [code, unitName(name).replace(/\s+/g, ' ')]));
/** Kew's continents (TDWG's level 1) in Kew's order, as Kew writes them, and the continent of each level-3 area. */
export const CONTINENTS: readonly string[] = levels.l1.map(([, name]) => name);
const l2Continent = new Map(levels.l2.map(([code, , up]) => [code, levels.l1.find(([c]) => c === up)?.[1] ?? '']));
export const AREA_CONTINENT: ReadonlyMap<string, string> = new Map(levels.l3.map(([code, , up]) => [code, l2Continent.get(up) ?? '']));
const areasOf = (continent: string): ReadonlySet<string> => { const l2 = new Set(levels.l2.filter(([, , up]) => up === continent).map(([c]) => c)); return new Set(levels.l3.filter(([, , up]) => l2.has(up)).map(([c]) => c)); };
/** Kew's level-3 areas of Europe (TDWG's continent 1) and of Brazil (its region 84). */
export const EUROPE_L3: ReadonlySet<string> = areasOf('1');
export const BRAZIL_L3: ReadonlySet<string> = new Set(levels.l3.filter(([, , up]) => up === '84').map(([c]) => c));
const kewGives = (p: Places | undefined, areas: ReadonlySet<string>): boolean => !!p && ([...p.native].some((a) => areas.has(a)) || [...p.introduced].some((a) => areas.has(a)));

// ---- 4. Howard et al. 2019: storage organs of monocots --------------------------------------------------------------

/**
 * The monocot families, by APG IV's 77 and the three Kew keeps apart from them (Taccaceae, Thismiaceae,
 * Afrothismiaceae): the source samples monocots only, so a page of another family was not asked.
 */
export const MONOCOT_FAMILIES: ReadonlySet<string> = new Set(('Acoraceae Alismataceae Aponogetonaceae Araceae Butomaceae Cymodoceaceae Hydrocharitaceae Juncaginaceae Maundiaceae Posidoniaceae Potamogetonaceae Ruppiaceae Scheuchzeriaceae Tofieldiaceae Zosteraceae ' +
  'Petrosaviaceae Burmanniaceae Dioscoreaceae Nartheciaceae Taccaceae Thismiaceae Afrothismiaceae Cyclanthaceae Pandanaceae Stemonaceae Triuridaceae Velloziaceae ' +
  'Alstroemeriaceae Campynemataceae Colchicaceae Corsiaceae Liliaceae Melanthiaceae Petermanniaceae Philesiaceae Ripogonaceae Smilacaceae ' +
  'Amaryllidaceae Asparagaceae Asphodelaceae Asteliaceae Blandfordiaceae Boryaceae Doryanthaceae Hypoxidaceae Iridaceae Ixioliriaceae Lanariaceae Orchidaceae Tecophilaeaceae Xeronemataceae ' +
  'Arecaceae Dasypogonaceae Commelinaceae Haemodoraceae Hanguanaceae Philydraceae Pontederiaceae Cannaceae Costaceae Heliconiaceae Lowiaceae Marantaceae Musaceae Strelitziaceae Zingiberaceae ' +
  'Bromeliaceae Cyperaceae Ecdeiocoleaceae Eriocaulaceae Flagellariaceae Joinvilleaceae Juncaceae Mayacaceae Poaceae Rapateaceae Restionaceae Thurniaceae Typhaceae Xyridaceae').split(' '));

/** A fact a fixed table has no word for: kept, so the page is counted as matched and not worded, and never drawn. */
const unworded = (code: string) => `code ${code}`;
const worded = (facts: readonly string[], table: Readonly<Record<string, string>>): boolean => { const words = new Set(Object.values(table)); return facts.every((f) => words.has(f)); };

/** mean_monocot_climate_data.csv: one row a species, "Genus_species", and `geophyte_type`, a number (the table ORGAN). */
export function organRows(t: readonly string[][]): Row[] {
  const h = t[0] ?? [], iS = col(h, 'species'), iG = col(h, 'geophyte_type');
  const rows: Row[] = [];
  for (const r of t.slice(1)) {
    const name = (r[iS] ?? '').trim(), c = (r[iG] ?? '').trim();
    if (!name) continue;
    rows.push({ name: name.replace(/_/g, ' '), fact: ORGAN[c] ?? unworded(c) });
  }
  return rows;
}
const storageOrgan: ListReader = {
  id: 'storage-organ',
  folder: '04-howard-geophytes',
  bare: true,
  scope: { words: 'monocots only: pages of another family', has: (e: PageEntry) => !!e.family && MONOCOT_FAMILIES.has(e.family) },
  rows: (dir) => organRows(parseDelimited(readText(join(dir, 'mean_monocot_climate_data.csv')))),
  // "Non-geophyte" is the source's class for a monocot with none of the four. Kew's life form names a bulb, corm, rhizome
  // or tuber on 669 of the pages that read so, and a row saying so beside it would read as the site's own contradiction.
  quiet: (facts) => facts.every((f) => f === ORGAN_QUIET),
  word: (facts) => (worded(facts, ORGAN) ? listWords(facts.filter((f) => f !== ORGAN_QUIET)) || null : null)
};

// ---- 6. Taseski et al. 2019: growth form ----------------------------------------------------------------------------

/** growth_form.csv: one row a species (`sp`) and `support`, a letter (the table SUPPORT). The woodiness column is Zanne et al. 2014's and is not read. */
export function supportRows(t: readonly string[][]): Row[] {
  const h = t[0] ?? [], iS = col(h, 'sp'), iU = col(h, 'support');
  const rows: Row[] = [];
  for (const r of t.slice(1)) {
    const name = (r[iS] ?? '').trim(), c = (r[iU] ?? '').trim();
    if (!name) continue;
    rows.push({ name, fact: SUPPORT[c] ?? unworded(c) });
  }
  return rows;
}
const growthForm: ListReader = {
  id: 'growth-form',
  folder: '06-taseski-growth-form',
  bare: true,
  rows: (dir) => supportRows(parseDelimited(readText(join(dir, 'growth_form.csv')))),
  // "Free-standing" is the source's word for every tree, shrub and herb that is none of the others.
  quiet: (facts) => facts.every((f) => f === SUPPORT_QUIET),
  word: (facts) => (worded(facts, SUPPORT) ? listWords(facts.filter((f) => f !== SUPPORT_QUIET)) || null : null)
};

// ---- 7. Flora e Funga do Brasil -------------------------------------------------------------------------------------

/**
 * "In Brazil": "Substrate: terrestrial; on rock. Vegetation: Caatinga, Cerrado, Restinga, rain forest and 3 more." A
 * label and a value, not a sentence (reply 11). The two are parts of the entry, so the substrate can move to "What it
 * grows on" by the card's rows alone. Every vegetation type in the list's own order: the card's row shows four and
 * opens the rest (round 346, the reviewer's reply 56: until then the entry held four and "and N more" as plain words).
 */
export const BRAZIL_LINE = { substrate: 'Substrate: {substrate}.', vegetation: 'Vegetation: {vegetation}.', between: '; ' } as const;

/**
 * The archive's three tables as text. taxon.txt: the accepted species of plants. speciesprofile.txt: the substrate
 * (the list's field "habitat") and the vegetation types, as JSON in its lifeForm column. distribution.txt: whether the
 * list gives the species as native to Brazil. One row a term, so a page's facts are its terms in the file's order.
 */
export function brazilRows(z: { taxon: string; profile: string; distribution: string }): Row[] {
  const profile = new Map<string, { sub: string[]; veg: string[] }>();
  for (const r of tsv(z.profile).slice(1)) {
    if (!r[1] || r[1][0] !== '{') continue;
    let j: { habitat?: string[]; vegetationType?: string[] };
    try { j = JSON.parse(r[1]); } catch { continue; }
    profile.set(r[0], { sub: j.habitat ?? [], veg: j.vegetationType ?? [] });
  }
  const estab = new Map<string, Set<string>>();
  for (const r of tsv(z.distribution).slice(1)) { const s = estab.get(r[0]) ?? new Set(); if (r[3]) s.add(r[3]); estab.set(r[0], s); }
  const t = tsv(z.taxon);
  const h = t[0] ?? [], iId = col(h, 'id'), iK = col(h, 'kingdom'), iG = col(h, 'genus'), iE = col(h, 'specificEpithet'), iR = col(h, 'taxonRank'), iA = col(h, 'scientificNameAuthorship'), iS = col(h, 'taxonomicStatus');
  const rows: Row[] = [];
  for (const r of t.slice(1)) {
    // A name below species never stands for its species; a synonym's profile is not its accepted name's.
    if (r[iK] !== 'Plantae' || r[iR] !== 'ESPECIE' || r[iS] !== 'NOME_ACEITO') continue;
    const p = profile.get(r[iId]);
    if (!p || (!p.sub.length && !p.veg.length)) continue;
    const name = `${r[iG]} ${r[iE]}`.trim(), author = r[iA] || undefined;
    const es = estab.get(r[iId]);
    rows.push({ name, author, fact: `origin: ${es?.has('Nativa') ? 'Nativa' : es?.has('Exótica') ? 'Exótica' : 'not stated'}` });
    for (const s of p.sub) rows.push({ name, author, fact: `substrate: ${s}` });
    for (const v of p.veg) rows.push({ name, author, fact: `vegetation: ${v}` });
  }
  return rows;
}
const brazilTerms = (facts: readonly string[]) => ({
  sub: facts.filter((f) => f.startsWith('substrate: ')).map((f) => f.slice(11)),
  veg: facts.filter((f) => f.startsWith('vegetation: ')).map((f) => f.slice(12))
});
const brazilFlora: ListReader = {
  id: 'brazil-flora',
  folder: '07-flora-do-brasil',
  scope: { words: 'the flora of Brazil: pages Kew gives no Brazilian area, native or introduced', has: (_e, p) => kewGives(p, BRAZIL_L3) },
  rows(dir) {
    const z = zipText(join(dir, 'dwca-lista_especies_flora_brasil.zip'), ['taxon.txt', 'speciesprofile.txt', 'distribution.txt']);
    return brazilRows({ taxon: z['taxon.txt'], profile: z['speciesprofile.txt'], distribution: z['distribution.txt'] });
  },
  // The row is drawn only where the list itself gives the species as native to Brazil: under a plant it gives as exotic
  // (cultivated or naturalised there) "human-altered areas" says nothing of the plant. And not where it has no
  // vegetation and its one substrate is the list's "not known". Each is a reason of its own on the card, by its place
  // (reply 12: the build knows which, so the page says which); a plant whose origin the list does not state is a third.
  quiet(facts) {
    if (!facts.includes('origin: Nativa')) return facts.includes('origin: Exótica') ? 0 : 2;
    const { sub, veg } = brazilTerms(facts);
    return !veg.length && sub.every((s) => BR_SUBSTRATE[s] === BR_NOT_KNOWN) ? 1 : false;
  },
  word(facts) {
    const { sub, veg } = brazilTerms(facts);
    // A substrate the table has no words for is not worded. A vegetation type with none keeps the list's own name.
    if (sub.some((s) => !BR_SUBSTRATE[s])) return null;
    const substrate = [...new Set(sub.map((s) => BR_SUBSTRATE[s]).filter((x) => x !== BR_NOT_KNOWN))];
    const vegetation = [...new Set(veg.map((v) => BR_VEGETATION[v] ?? v))];
    if (!substrate.length && !vegetation.length) return null;
    const shown = vegetation.join(', ');
    return [substrate.length ? fill(BRAZIL_LINE.substrate, { substrate: substrate.join(BRAZIL_LINE.between) }) : '', vegetation.length ? fill(BRAZIL_LINE.vegetation, { vegetation: shown }) : ''];
  }
};

// ---- 8. Rosbakh et al. 2023: seed dormancy --------------------------------------------------------------------------

/**
 * The file is one R workspace holding one data frame, "dat": a row is one place of a species (4,025,433 of them), with
 * the species' class repeated on it. Read here as one row a species and class; the coordinates are not read. Decoding
 * only: `rdata.ts` refuses a workspace that holds anything but vectors, lists and attributes.
 */
/** "physiological (class PD)"; a species with two classes shows both. */
export const DORMANCY_LINE = { one: '{words} (class {code})', between: '; ' } as const;
const seedDormancy: ListReader = {
  id: 'seed-dormancy',
  folder: '08-rosbakh-dormancy',
  bare: true,
  async rows(dir) {
    const w = await readRData(join(dir, 'Rosbakh et al.(2023)_NewPhyt_Seed dormancy.Rdata'));
    const dat = w.vars.get('dat'), f = dat && frameOf(dat);
    if (!f) throw new Error('seed-dormancy: the workspace holds no data frame "dat"');
    const at = (name: string) => { const i = f.names.indexOf(name); if (i < 0) throw new Error(`seed-dormancy: no column ${name}`); return f.cols[i]; };
    const sp = cell(at('species')), cls = cell(at('DormancyShort'));
    const seen = new Set<string>();
    const rows: Row[] = [];
    for (let i = 0; i < f.rows; i++) {
      const name = sp(i), c = cls(i);
      if (name == null || c == null) continue;
      const k = `${name}\u0000${c}`;
      if (seen.has(k)) continue;
      seen.add(k);
      rows.push({ name, fact: c });
    }
    return rows;
  },
  // Each class in words with the file's code beside it; a code with no words here is not worded (rule 3).
  word: (facts) => (facts.length && facts.every((c) => DORMANCY[c]) ? facts.map((c) => fill(DORMANCY_LINE.one, { words: DORMANCY[c], code: c })).join(DORMANCY_LINE.between) : null)
};

// ---- 9. GRIN Taxonomy: economic uses --------------------------------------------------------------------------------

/**
 * "food additives (flavoring); materials (essential oils); bee plants (honey production); medicines (folklore)": GRIN's
 * classes in the order its file gives them for the plant, each with its kinds, in GRIN's own spelling. `show` classes at
 * most, then how many more.
 */
export const USES_LINE = { use: '{class} ({kinds})', between: '; ', more: ' and {n} more classes', more1: ' and 1 more class', show: 4 } as const;

/**
 * The ColDP archive's NameUsage.tsv (a row a name: its id, rank, name, author and, for a synonym, its status) and
 * TaxonProperty.tsv (a row a use: the name's id, "Economic Use - <class>", the kind). Only accepted names of species
 * rank are read: a use recorded of a subspecies or a genus is not given to a species.
 *
 * Round 435 (the reviewer's reply 136): that GRIN holds a use under a subspecies or variety of the species is a row of the species
 * too, naming no use: only whether one of them is a human food and whether GRIN holds a poison class of that same subspecies or
 * variety (`BELOW_FACT`). The species is the one GRIN names in the lower name's own words, by its accepted row; a form is left out,
 * since the page's words say "a subspecies or variety".
 */
export const BELOW_FACT = { food: 'Below the species: food', kept: 'Below the species: food, kept back', use: 'Below the species: a use' } as const;
const isBelow = (f: string) => f.startsWith('Below the species: ');
export function grinUseRows(nameUsage: readonly string[][], taxonProperty: readonly string[][]): Row[] {
  const names = new Map<string, { rank: string; name: string; author: string; status: string }>();
  for (const r of nameUsage.slice(1)) names.set(r[0], { rank: r[3], name: r[4], author: r[5] ?? '', status: r[6] ?? '' });
  const rows: Row[] = [];
  for (const r of taxonProperty.slice(1)) {
    const u = names.get(r[0]);
    if (!u || u.rank !== 'species' || u.status || !r[1]) continue;
    rows.push({ name: u.name, author: u.author || undefined, fact: `${r[1].replace(/^Economic Use - /, '')}: ${r[2] ?? ''}` });
  }
  const species = new Map<string, { name: string; author: string }>(), below = new Map<string, Set<string>>();
  for (const u of names.values()) if (u.rank === 'species' && !u.status) species.set(u.name, u);
  for (const r of taxonProperty.slice(1)) {
    const u = names.get(r[0]);
    if (!u || (u.rank !== 'subspecies' && u.rank !== 'variety') || u.status || !r[1]) continue;
    below.set(r[0], (below.get(r[0]) ?? new Set()).add(r[1].replace(/^Economic Use - /, '')));
  }
  for (const [id, classes] of below) {
    const s = species.get(names.get(id)!.name.split(/ (?:notho)?(?:subsp|var)\. /)[0]);
    if (s) rows.push({ name: s.name, author: s.author || undefined, fact: !classes.has(GRIN_FOOD) ? BELOW_FACT.use : GRIN_POISON.some((p) => classes.has(p)) ? BELOW_FACT.kept : BELOW_FACT.food });
  }
  return rows;
}
/** A page's facts: the species' own, and what GRIN holds below it. The food below is read only where the species has none of its own. */
function grinFacts(facts: readonly string[]): { own: string[]; below: 'food' | 'kept' | null } {
  const own = facts.filter((f) => !isBelow(f)), kept = facts.includes(BELOW_FACT.kept), food = kept || facts.includes(BELOW_FACT.food);
  if (!food || own.some((f) => useOf(f).cls === GRIN_FOOD)) return { own, below: null };
  return { own, below: kept || own.some((f) => GRIN_POISON.includes(useOf(f).cls)) ? 'kept' : 'food' };
}
const useOf = (f: string) => { const i = f.indexOf(': '); return i < 0 ? { cls: f, kind: '' } : { cls: f.slice(0, i), kind: f.slice(i + 2) }; };
// ---- 9. GRIN Taxonomy: common names ---------------------------------------------------------------------------------

/**
 * "China-rose, Chinese hibiscus, Hawaiian hibiscus, rose-of-China, shoeblackplant and 2 more in English; 5 in other
 * languages": GRIN's English names as it writes them and in its order, `show` at most and `chars` characters of names
 * at most, then how many more and how many it holds in other languages (reply 11, part 7).
 */
export const NAMES_LINE = { between: ', ', more: ' and {n} more in English', other: '{n} in other languages', join: '; ', show: GRIN_NAMES_SHOWN, chars: 240 } as const;
const NAME_SEP = '\u0001';
/**
 * VernacularName.tsv (a row a name: the taxon's id, the name, its language as a three-letter code). Only names of
 * accepted names of species rank are read. The fact is the language and the name; a row with no name is not one.
 */
export function grinNameRows(nameUsage: readonly string[][], vernacular: readonly string[][]): Row[] {
  const names = new Map<string, { rank: string; name: string; author: string; status: string }>();
  for (const r of nameUsage.slice(1)) names.set(r[0], { rank: r[3], name: r[4], author: r[5] ?? '', status: r[6] ?? '' });
  const rows: Row[] = [];
  for (const r of vernacular.slice(1)) {
    const u = names.get(r[0]), name = (r[1] ?? '').trim();
    if (!u || u.rank !== 'species' || u.status || !name) continue;
    rows.push({ name: u.name, author: u.author || undefined, fact: `${(r[2] ?? '').trim()}${NAME_SEP}${name}` });
  }
  return rows;
}
/**
 * A page's facts as its English names, in the file's order, and how many names it holds in other languages. What is no
 * name is in neither; nor, unless `all`, is a name kept out of the search (the excluded list and the waiting one).
 */
export function grinNamesOf(facts: readonly string[], all = false): { english: string[]; other: number } {
  const english: string[] = [];
  let other = 0;
  for (const f of facts) {
    const i = f.indexOf(NAME_SEP), lang = f.slice(0, i), name = f.slice(i + 1);
    if (grinNameOdd(name) || (!all && grinExcluded(name))) continue;
    if (lang === 'eng') { if (!english.includes(name)) english.push(name); } else other++;
  }
  return { english, other };
}
const grinNames: ListReader = {
  id: 'grin-names',
  folder: '09-grin',
  rows(dir) {
    const z = zipText(join(dir, 'grin.zip'), ['NameUsage.tsv', 'VernacularName.tsv']);
    return grinNameRows(tsv(z['NameUsage.tsv']), tsv(z['VernacularName.tsv']));
  },
  // A page whose every name of GRIN's is excluded or no name: held by the source, nothing drawn.
  quiet(facts) { const g = grinNamesOf(facts); return !g.english.length && !g.other; },
  // Two parts: the row's words; and the one English name where GRIN holds exactly one, which the page's name card may
  // take where the page has no English name of its own (reply 11, part 7), else ''.
  word(facts) {
    const { english, other } = grinNamesOf(facts);
    // Five at most, and no more than `chars` characters of names (the first is always shown): the row keeps to the
    // reviewer's 600 bytes whatever GRIN holds.
    const shown: string[] = [];
    let chars = 0;
    for (const x of english) { if (shown.length === NAMES_LINE.show || (shown.length && chars + x.length > NAMES_LINE.chars)) break; shown.push(x); chars += x.length; }
    const more = english.length - shown.length;
    const eng = shown.join(NAMES_LINE.between) + (more > 0 ? fill(NAMES_LINE.more, { n: more }) : '');
    const others = other ? fill(NAMES_LINE.other, { n: other }) : '';
    return [[eng, others].filter(Boolean).join(NAMES_LINE.join), english.length === 1 ? english[0] : ''];
  }
};
/**
 * The reader the names file is made with (scripts/grin-names.ts): the same rows and the same name rule, a page's
 * English names as they are, a tab between them, the excluded ones too (the index step keeps those out and counts them).
 */
export const grinNamesForSearch: ListReader = { ...grinNames, quiet: (facts) => !grinNamesOf(facts, true).english.length, word: (facts) => grinNamesOf(facts, true).english.join('\t') };

const grinUses: ListReader = {
  id: 'grin-uses',
  folder: '09-grin',
  rows(dir) {
    const z = zipText(join(dir, 'grin.zip'), ['NameUsage.tsv', 'TaxonProperty.tsv']);
    return grinUseRows(tsv(z['NameUsage.tsv']), tsv(z['TaxonProperty.tsv']));
  },
  // No use is shown where GRIN holds a poison class of the plant, where it holds only classes that are no uses, or
  // where the one use left is "environmental (ornamental)" (reply 11, call 1 and part 2).
  quiet(facts) {
    const { own, below } = grinFacts(facts);
    if (!own.length) return false; // nothing of the species: `word` says so (round 435)
    const first = below === 'kept' ? 2 : below === 'food' ? 3 : true; // round 435: the third and fourth reasons
    if (own.some((f) => GRIN_POISON.includes(useOf(f).cls))) return own.some((f) => useOf(f).cls === GRIN_FOOD) ? 1 : first; // round 429: the second reason
    const uses = own.filter((f) => !(useOf(f).cls in GRIN_LEFT_OUT));
    return uses.every((f) => f === GRIN_ALONE_NOT_SHOWN) && first;
  },
  word(all) {
    const { own: facts, below } = grinFacts(all);
    if (!facts.length) return below === 'kept' ? NO_ENTRY.belowFoodKept : below === 'food' ? NO_ENTRY.belowFood : NO_ENTRY.below;
    const by = new Map<string, string[]>();
    for (const f of facts) {
      const { cls, kind } = useOf(f);
      if (cls in GRIN_LEFT_OUT) continue;
      // A class in no list (a later version's), or a poison class that reached here: not worded, so it is seen in the
      // build's count before it is seen on a page.
      if (!GRIN_USES.includes(cls)) return null;
      const l = by.get(cls) ?? [];
      if (kind && !l.includes(kind)) l.push(kind);
      by.set(cls, l);
    }
    if (!by.size) return null;
    // A human food past the line's length takes the last place shown (round 429): the climate's caution reads the line, and four plants' food was cut off it.
    const order = [...by], at = order.findIndex(([c]) => c === GRIN_FOOD);
    if (at >= USES_LINE.show) order.splice(USES_LINE.show - 1, 0, ...order.splice(at, 1));
    const named = order.map(([c, kinds]) => (kinds.length ? fill(USES_LINE.use, { class: c.toLowerCase(), kinds: kinds.join(', ') }) : c.toLowerCase()));
    const more = named.length - USES_LINE.show;
    const line = named.slice(0, USES_LINE.show).join(USES_LINE.between) + (more > 1 ? fill(USES_LINE.more, { n: more }) : more === 1 ? USES_LINE.more1 : '');
    return below ? [line, BELOW[below]] : line;
  }
};

// ---- 10. GloNAF 2.02 ------------------------------------------------------------------------------------------------

/**
 * Two rows (reply 11; their form the reviewer's reply 12, 1a): "Naturalised" and "Reported as invasive". GloNAF gives a
 * region the code of the Kew area it lies in; a region with none is one of two kinds:
 * - a whole country: said by the site's own name of the country (src/lib/browse/tdwg-levels.json, Unicode CLDR's
 *   English), and counted, only where none of the country's areas is on that row ("United States" adds nothing beside
 *   "California");
 * - anything else (an island or a stretch of land GloNAF draws its own way: "St. Martin (island)", "China incl. Taiwan
 *   and Hong Kong"): said in GloNAF's own words, after Kew's areas and words that say whose they are; counted.
 * An area is any of the three. A row of `show` areas or fewer names them all (the reviewer's replies 17 and 18:
 * "and 3 more areas" read as a list cut short, and a count hid where): first Kew's areas and the whole countries,
 * in the alphabet's order, Kew's areas by the names of their own pages under /region/; then "; and in GloNAF's own
 * regions: " and those, in the alphabet's order, as the fixed table says them. A longer row gives the count and
 * then Kew's continents with theirs, the largest first and Kew's order between equals: "65 areas: Northern America
 * 31, Europe 22, Australasia 6, Asia-Temperate 4, Southern America 2", and no area's name. A
 * whole country and a region of GloNAF's own drawing are counted in the continent the fixed tables give them
 * (`GLONAF_COUNTRY`, `GLONAF_STRETCH`: src/lib/dossier/list-terms.ts, printed on /about/data). Since round 348b an
 * area Kew gives as native for the plant is left off and counted at the row's end (`glonafSplit`, below).
 */
export const GLONAF_LINE = {
  between: ', ', own: '; and in GloNAF’s own regions: ', ownOnly: 'In GloNAF’s own regions: ', unnamed: '; and {n} of GloNAF’s regions the tables do not name', unnamedOnly: '{n} of GloNAF’s regions the tables do not name', show: 10,
  byContinent: '{n} areas: {continents}', continent: '{name} {n}', unplaced: '{n} in no continent of the tables',
  // Round 348b: the areas left off because Kew gives the plant as native there.
  native: '; {n} more areas where Kew gives it as native', native1: '; 1 more area where Kew gives it as native',
  // Round 348b, reply 62: where a country left off is native in Kew in only some of its areas.
  part: ', in all or part'
} as const;
const GLONAF_ISO: ReadonlyMap<string, string> = new Map(GLONAF_COUNTRY.map(([code, iso]) => [code, iso]));
const COUNTRY_CONTINENT: ReadonlyMap<string, string> = new Map(GLONAF_COUNTRY.map(([, iso, , continent]) => [iso, continent]));
const STRETCH_CONTINENT: ReadonlyMap<string, string> = new Map(GLONAF_STRETCH.map(([code, , continent]) => [code, continent]));
/** A region of GloNAF's own as a row says it: GloNAF's words, without a bracket that lists what the region holds. */
const STRETCH_SAID: ReadonlyMap<string, string> = new Map(GLONAF_STRETCH.map(([code, label, , said]) => [code, said ?? label]));
/** A country's areas: those that are its own or mainly its; for a country with neither, the areas it lies in. */
const countryAreas = (iso: string): readonly string[] => { const c = levels.countries[iso]; return !c ? [] : c.own.length || c.main.length ? [...c.own, ...c.main] : c.also; };
/** The site's own name of a country, by its ISO 3166 code. */
export const countryName = (iso: string): string | undefined => levels.countries[iso]?.name;

/** Where each of GloNAF's regions lies, as `glonafRows` says it. */
function glonafWhere(region: readonly string[][]) {
  const rh = region[0] ?? [], rId = col(rh, 'id'), rC = col(rh, 'code'), rT = col(rh, 'tdwg4_id'), rP = col(rh, 'parent_id');
  const raw = new Map<string, { code: string; l3: string; parent: string }>();
  for (const r of region.slice(1)) raw.set(r[rId], { code: r[rC] ?? '', l3: (r[rT] ?? '').slice(0, 3), parent: r[rP] ?? '' });
  const whereOf = new Map<string, string>();
  const where = (id: string): string => {
    const known = whereOf.get(id);
    if (known != null) return known;
    const chain: Array<{ code: string; l3: string }> = [];
    for (let x = raw.get(id), hops = 0; x && hops++ < 9; x = x.parent ? raw.get(x.parent) : undefined) chain.push(x);
    const area = chain.find((x) => AREA_NAME.has(x.l3)), country = chain.find((x) => GLONAF_ISO.has(x.code));
    const w = area ? area.l3 : country ? `c:${GLONAF_ISO.get(country.code)}` : `x:${chain[chain.length - 1]?.code || id}`;
    whereOf.set(id, w);
    return w;
  };
  return { has: (id: string) => raw.has(id), where };
}
/**
 * Kew's areas GloNAF has a list for, and those where a list names the invasive plants (glonaf_list.csv: `invasives_listed`, or a list of the
 * invasive alone; round 451, the reviewer's reply 148). For the rest of its regions no plant is called invasive because the list does not say.
 */
export function glonafLists(region: readonly string[][], list: readonly string[][]): ListsOf {
  const { has, where } = glonafWhere(region), h = list[0] ?? [], lR = col(h, 'region_id'), lI = col(h, 'invasives_listed'), lO = col(h, 'invasives_only');
  const all = new Set<string>(), asks = new Set<string>();
  for (const r of list.slice(1)) {
    if (!has(r[lR])) continue;
    const w = where(r[lR]), of = w.startsWith('c:') ? countryAreas(w.slice(2)) : AREA_NAME.has(w) ? [w] : [];
    if (of.length === 1) { all.add(of[0]); if (r[lI] === '1' || r[lO] === '1') asks.add(of[0]); }
  }
  return { lists: [...all], asksInvasive: [...asks] };
}
/**
 * GloNAF's three tables. glonaf_flora2.csv: a row is a name in a region, "Naturalized" or "Invasive".
 * glonaf_taxon_wcvp.csv: the names as the lists write them, each with the POWO number of that name where GloNAF found
 * one. glonaf_region.csv: the regions, which nest (a country and its provinces are both regions), each with its own
 * code and the code of a TDWG area where it lies in one. A fact is the status and where: the Kew level-3 area the
 * region or the nearest of its parents lies in (the first three letters of the TDWG code); failing that the country
 * the region or the nearest of its parents is (`GLONAF_COUNTRY`), written "c:" and its ISO code; failing that "x:" and
 * the code of the region's topmost parent, which is said by no name. GloNAF's own match of a name to Kew's list is
 * not used: the name rule decides, by the POWO number first.
 */
export function glonafRows(taxon: readonly string[][], region: readonly string[][], flora: readonly string[][]): Row[] {
  const th = taxon[0] ?? [], tId = col(th, 'id'), tC = col(th, 'taxon_corrected'), tP = col(th, 'powo_id_orig');
  const names = new Map<string, { name: string; ipni: string }>();
  for (const r of taxon.slice(1)) names.set(r[tId], { name: r[tC], ipni: !r[tP] || r[tP] === 'NA' ? '' : r[tP] });
  const { has, where } = glonafWhere(region);
  const fh = flora[0] ?? [], fT = col(fh, 'taxon_wcvp_id'), fS = col(fh, 'status'), fR = col(fh, 'region_id');
  const rows: Row[] = [];
  for (const r of flora.slice(1)) {
    const t = names.get(r[fT]);
    if (!t || !has(r[fR]) || !t.name) continue;
    rows.push({ name: t.name, ipni: t.ipni || undefined, fact: `${r[fS] === 'Invasive' ? 'invasive' : 'naturalised'}\u0001${where(r[fR])}` });
  }
  return rows;
}
/**
 * Round 348b (the reviewer's reply 60; the coordinator's ruling of 20 December 2026): in GloNAF's terms an area where a
 * plant is naturalised is one where it is alien, so an area Kew gives as native for the species is one where the two
 * sources disagree on its native range. Such an area is left off the row and counted at its end ("; 3 more areas where
 * Kew gives it as native"), a row by continent too; a whole country is left off where any of its areas is native in
 * Kew. A row with nothing else left is not drawn, and a page with no row left is not shown, with that reason (`quiet`).
 * GloNAF's own regions have no Kew area and are never left off.
 * Round 348b, the reviewer's reply 62 (D164): a whole country Kew gives as native in some of its areas and not all may be
 * alien in the rest, so a row or a page that left one off says "in all or part" (`part`): 734 rows on 567 pages, and
 * 99 of the 941 pages not shown, in round 348's trial read.
 */
function glonafSplit(facts: readonly string[], only: (status: string) => boolean, native: ReadonlySet<string>) {
  const named = new Set<string>(), countries = new Set<string>(), other = new Set<string>();
  for (const f of facts) {
    const [status, where] = f.split('\u0001');
    if (!only(status) || !where) continue;
    if (where.startsWith('c:')) countries.add(where.slice(2)); else if (where.startsWith('x:')) other.add(where); else if (AREA_NAME.has(where)) named.add(where);
  }
  // A country as a whole only where none of its areas is on the row, native in Kew or not.
  const whole = [...countries].filter((c) => countryName(c) && !countryAreas(c).some((a) => named.has(a)));
  const areas = [...named].filter((a) => !native.has(a)), kept = whole.filter((c) => !countryAreas(c).some((a) => native.has(a)));
  const part = whole.some((c) => !kept.includes(c) && countryAreas(c).some((a) => !native.has(a)));
  return { areas, whole: kept, other, off: named.size - areas.length + whole.length - kept.length, part };
}
const NO_AREAS: ReadonlySet<string> = new Set();
const glonaf: ListReader = {
  id: 'glonaf',
  folder: '10-glonaf',
  places: true,
  rows: (dir) => glonafRows(parseDelimited(readText(join(dir, 'glonaf_taxon_wcvp.csv'))), parseDelimited(readText(join(dir, 'glonaf_region.csv'))), parseDelimited(readText(join(dir, 'glonaf_flora2.csv')))),
  lists: (dir) => glonafLists(parseDelimited(readText(join(dir, 'glonaf_region.csv'))), parseDelimited(readText(join(dir, 'glonaf_list.csv')))),
  areas(facts, page) {
    // A country named whole is each of its areas only where it is one area of Kew's: "the United States" says nothing of Pennsylvania.
    const of = (only: (status: string) => boolean) => { const { areas, whole } = glonafSplit(facts, only, page?.native ?? NO_AREAS); return [...areas, ...whole.flatMap((c) => (countryAreas(c).length === 1 ? countryAreas(c) : []))]; };
    return { all: of(() => true), invasive: of((s) => s === 'invasive') };
  },
  quiet(facts, page) {
    // Every area GloNAF lists the plant for is one Kew gives as native: no row is drawn (the card's own reason).
    const s = glonafSplit(facts, () => true, page?.native ?? NO_AREAS);
    // The card's second reason where a country left off is native in Kew in only some of its areas (round 348b, reply 62).
    return s.off > 0 && !s.areas.length && !s.whole.length && !s.other.size ? (s.part ? 1 : true) : false;
  },
  word(facts, page) {
    // Every region GloNAF lists the plant for is where it is naturalised; "Invasive" is its word for some of them.
    const row = (only: (status: string) => boolean): string => {
      const { areas, whole, other, off, part } = glonafSplit(facts, only, page?.native ?? NO_AREAS);
      const total = areas.length + whole.length + other.size;
      if (!total) return '';
      const native = off ? fill(off === 1 ? GLONAF_LINE.native1 : GLONAF_LINE.native, { n: off }) + (part ? GLONAF_LINE.part : '') : '';
      if (total <= GLONAF_LINE.show) {
        const names = [...areas.map((a) => AREA_NAME.get(a)!), ...whole.map((c) => countryName(c)!)].sort(nameOrder);
        // GloNAF's own regions after them, in its words; one the fixed table does not hold is counted, never guessed at.
        const own = [...other].map((x) => STRETCH_SAID.get(x.slice(2))).filter((x): x is string => !!x).sort(nameOrder);
        const unnamed = other.size - own.length;
        const said = names.join(GLONAF_LINE.between) + (own.length ? (names.length ? GLONAF_LINE.own : GLONAF_LINE.ownOnly) + own.join(GLONAF_LINE.between) : '');
        return said + (unnamed ? fill(said ? GLONAF_LINE.unnamed : GLONAF_LINE.unnamedOnly, { n: unnamed }) : '') + native;
      }
      // A longer list: the count, then Kew's continents with theirs, the largest first, Kew's order between equals.
      const by = new Map<string, number>();
      let unplaced = 0;
      const count = (continent: string | undefined) => { if (continent && CONTINENTS.includes(continent)) by.set(continent, (by.get(continent) ?? 0) + 1); else unplaced++; };
      for (const a of areas) count(AREA_CONTINENT.get(a));
      for (const c of whole) count(COUNTRY_CONTINENT.get(c));
      for (const x of other) count(STRETCH_CONTINENT.get(x.slice(2)));
      const said = [...by].sort((x, y) => y[1] - x[1] || CONTINENTS.indexOf(x[0]) - CONTINENTS.indexOf(y[0])).map(([name, n]) => fill(GLONAF_LINE.continent, { name, n }));
      if (unplaced) said.push(fill(GLONAF_LINE.unplaced, { n: unplaced }));
      return fill(GLONAF_LINE.byContinent, { n: total, continents: said.join(GLONAF_LINE.between) }) + native;
    };
    const naturalised = row(() => true), invasive = row((s) => s === 'invasive');
    return naturalised ? [naturalised, invasive] : null;
  }
};

// ---- 12. EIVE 1.0 ---------------------------------------------------------------------------------------------------

/**
 * Five small figures, each with what a higher value means under it: "Soil reaction" 7.0, "higher: more alkaline
 * ground" (reply 11). Figures, not words: no word such as "alkaline" is put on the plant. A value the file lacks is
 * left out. An entry is its figures, each "label=value=note", joined by "|" (the row's form `figures`).
 */
export const EIVE_LINE = { note: 'higher: {higher}' } as const;

/** The workbook's sheet mainTable: a row a taxon, with a value for each of five dimensions. Only rows of species rank are read: a subspecies or an aggregate never stands for its species. */
export function eiveRows(t: readonly string[][]): Row[] {
  const h = t[0] ?? [], iN = col(h, 'TaxonConcept'), iR = col(h, 'TaxonRank');
  const dims = EIVE_DIMS.map(([c, label, higher]) => ({ i: col(h, c), label: label[0].toUpperCase() + label.slice(1), note: fill(EIVE_LINE.note, { higher }) }));
  const rows: Row[] = [];
  for (const r of t.slice(1)) {
    if (!r[iN] || r[iR] !== 'Species') continue;
    const vals = dims.map((d) => (r[d.i] && r[d.i] !== 'NA' && Number.isFinite(Number(r[d.i])) ? `${d.label}=${Number(r[d.i]).toFixed(1)}=${d.note}` : '')).filter(Boolean);
    if (vals.length) rows.push({ name: r[iN], fact: vals.join('|') });
  }
  return rows;
}
const eive: ListReader = {
  id: 'eive',
  folder: '12-eive',
  bare: true,
  // Shown only on a page Kew gives as native somewhere in Europe (TDWG's continent 1; reply 11, call 2): for a plant
  // merely introduced there the values say where an alien turns up, under a heading that says "Where it grows wild".
  scope: { words: 'the vascular flora of Europe: pages Kew does not give as native in any European area', strict: true, has: (_e, p) => !!p && [...p.native].some((a) => EUROPE_L3.has(a)) },
  rows(dir) {
    const t = readWorkbook(readFileSync(join(dir, 'EIVE_Paper_1.0_SM_08.xlsx')), ['mainTable']).get('mainTable');
    if (!t) throw new Error('eive: the workbook holds no sheet mainTable');
    return eiveRows(t);
  },
  // Two of EIVE's names that reach one page with other values: neither is drawn, and nothing is reconciled.
  word: (facts) => (facts.length === 1 ? facts[0] : facts.length ? NOT_SHOWN.twoEntries : null)
};

export const LIST_READERS: readonly ListReader[] = [growthForm, storageOrgan, seedDormancy, grinUses, grinNames, brazilFlora, glonaf, eive, ...LIST_READERS_EFLORA, ...LIST_READERS_UX4];
