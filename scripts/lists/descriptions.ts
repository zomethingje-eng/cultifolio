/**
 * The list sources' readers, one a source, under the id of its card (src/lib/dossier/list-cards.ts). A reader is the
 * part of a description that is the source's own: where its file is, the columns that hold the name and the fact, and
 * how the fact is worded. Everything else is the loader's (scripts/lists/loader.ts). Round 291 wrote the first, for the
 * seed dormancy table; round 297 the other six of the lists the counts kept (the data hand-off's sources 4, 6, 7, 9,
 * 10 and 12).
 *
 * Each reader is two parts: `rows(dir)`, which opens the file, and a function of the file's tables that gives the rows
 * (`organRows`, `supportRows`, ...), which the unit tests call with tables written by hand. A fact a reader has no
 * words for (a code the fixed table lacks) is kept as a fact and not worded, so its page is stored as "not matched"
 * and counted, never as "none" and never guessed at (rule 3).
 *
 * The wording of a row is the strings named `..._LINE` here and the row's label and credit on the card, as the
 * reviewer's reply 11 wrote them (17 December 2026): a change of wording is a change of those and of nothing else.
 * Every code or foreign term is worded by a fixed table in src/lib/dossier/list-terms.ts, which /about/data prints.
 * A list is cut inside the row (ten areas, four vegetation types, four classes of use), then a count in plain words.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { unzipSync, strFromU8 } from 'fflate';
import { readWorkbook } from '../size/xlsx';
import { readRData, frameOf, cell } from './rdata';
import { col, parseDelimited, readText, type Places, type Row } from './list-lib';
import type { ListReader, PageEntry } from './loader';
import { LIST_READERS_UX4 } from './descriptions-ux4';
import { unitName } from '../../src/lib/core/regions';
import { BR_NOT_KNOWN, BR_SUBSTRATE, BR_VEGETATION, DORMANCY, EIVE_DIMS, GRIN_ALONE_NOT_SHOWN, GRIN_LEFT_OUT, GRIN_POISON, GRIN_USES, ORGAN, ORGAN_QUIET, SUPPORT, SUPPORT_QUIET } from '../../src/lib/dossier/list-terms';
import { NOT_MATCHED } from '../../src/lib/dossier/lists';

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

type Levels = { l2: Array<[string, string, string]>; l3: Array<[string, string, string]>; countries: Record<string, { name: string; own: string[]; main: string[]; also: string[] }> };
const levels = JSON.parse(readFileSync(new URL('../../src/lib/browse/tdwg-levels.json', import.meta.url), 'utf8')) as Levels;
/** Kew's level-3 areas by code, each with the name a person reads ("The Gambia"). */
export const AREA_NAME: ReadonlyMap<string, string> = new Map(levels.l3.map(([code, name]) => [code, unitName(name).replace(/\s+/g, ' ')]));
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
  rows: (dir) => supportRows(parseDelimited(readText(join(dir, 'growth_form.csv')))),
  // "Free-standing" is the source's word for every tree, shrub and herb that is none of the others.
  quiet: (facts) => facts.every((f) => f === SUPPORT_QUIET),
  word: (facts) => (worded(facts, SUPPORT) ? listWords(facts.filter((f) => f !== SUPPORT_QUIET)) || null : null)
};

// ---- 7. Flora e Funga do Brasil -------------------------------------------------------------------------------------

/**
 * "In Brazil": "Substrate: terrestrial; on rock. Vegetation: Caatinga, Cerrado, Restinga, rain forest and 3 more." A
 * label and a value, not a sentence (reply 11). The two are parts of the entry, so the substrate can move to "What it
 * grows on" by the card's rows alone. `show` vegetation types in the list's own order, then how many more.
 */
export const BRAZIL_LINE = { substrate: 'Substrate: {substrate}.', vegetation: 'Vegetation: {vegetation}.', between: '; ', more: ' and {n} more', show: 4 } as const;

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
  // vegetation and its one substrate is the list's "not known".
  quiet(facts) {
    if (!facts.includes('origin: Nativa')) return true;
    const { sub, veg } = brazilTerms(facts);
    return !veg.length && sub.every((s) => BR_SUBSTRATE[s] === BR_NOT_KNOWN);
  },
  word(facts) {
    const { sub, veg } = brazilTerms(facts);
    // A substrate the table has no words for is not worded. A vegetation type with none keeps the list's own name.
    if (sub.some((s) => !BR_SUBSTRATE[s])) return null;
    const substrate = [...new Set(sub.map((s) => BR_SUBSTRATE[s]).filter((x) => x !== BR_NOT_KNOWN))];
    const vegetation = [...new Set(veg.map((v) => BR_VEGETATION[v] ?? v))];
    if (!substrate.length && !vegetation.length) return null;
    const shown = vegetation.slice(0, BRAZIL_LINE.show).join(', ') + (vegetation.length > BRAZIL_LINE.show ? fill(BRAZIL_LINE.more, { n: vegetation.length - BRAZIL_LINE.show }) : '');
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
 */
export function grinUseRows(nameUsage: readonly string[][], taxonProperty: readonly string[][]): Row[] {
  const names = new Map<string, { rank: string; name: string; author: string; status: string }>();
  for (const r of nameUsage.slice(1)) names.set(r[0], { rank: r[3], name: r[4], author: r[5] ?? '', status: r[6] ?? '' });
  const rows: Row[] = [];
  for (const r of taxonProperty.slice(1)) {
    const u = names.get(r[0]);
    if (!u || u.rank !== 'species' || u.status || !r[1]) continue;
    rows.push({ name: u.name, author: u.author || undefined, fact: `${r[1].replace(/^Economic Use - /, '')}: ${r[2] ?? ''}` });
  }
  return rows;
}
const useOf = (f: string) => { const i = f.indexOf(': '); return i < 0 ? { cls: f, kind: '' } : { cls: f.slice(0, i), kind: f.slice(i + 2) }; };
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
    if (facts.some((f) => GRIN_POISON.includes(useOf(f).cls))) return true;
    const uses = facts.filter((f) => !(useOf(f).cls in GRIN_LEFT_OUT));
    return uses.every((f) => f === GRIN_ALONE_NOT_SHOWN);
  },
  word(facts) {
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
    const all = [...by].map(([c, kinds]) => (kinds.length ? fill(USES_LINE.use, { class: c.toLowerCase(), kinds: kinds.join(', ') }) : c.toLowerCase()));
    const more = all.length - USES_LINE.show;
    return all.slice(0, USES_LINE.show).join(USES_LINE.between) + (more > 1 ? fill(USES_LINE.more, { n: more }) : more === 1 ? USES_LINE.more1 : '');
  }
};

// ---- 10. GloNAF 2.02 ------------------------------------------------------------------------------------------------

/**
 * Two rows (reply 11): "Naturalised" and "Reported as invasive". Each is Kew's level-3 areas by Kew's names, in the
 * order the page's own range lists use (Kew's: by TDWG's region, then the area's code), `show` at most and then how
 * many more. GloNAF gives a region the code of the Kew area it lies in; a region with none is one of two kinds:
 * - a whole country (or a part of one that is no Kew area): said by the site's own name of the country
 *   (src/lib/browse/tdwg-levels.json, Unicode CLDR's English), after the areas, and only where none of the country's
 *   areas is on that row ("United States" adds nothing beside "California");
 * - anything else (an island or a stretch of land GloNAF draws its own way: "St. Martin (island)", "China incl. Taiwan
 *   and Hong Kong"): never said by GloNAF's label; counted among the "more areas".
 * Nothing sets GloNAF's areas against Kew's range.
 */
export const GLONAF_LINE = { between: ', ', more: ' and {n} more areas', more1: ' and 1 more area', only: '{n} areas GloNAF draws otherwise than Kew', only1: 'one area GloNAF draws otherwise than Kew', show: 10 } as const;
/**
 * GloNAF's codes of the regions that are whole countries and carry no code of a Kew area (glonaf_region.csv of version
 * 2.02, read 17 December 2026), each with the country's ISO 3166 code, by which the site's table names it. A fixed
 * table: a region whose code is not here, and none of whose parents' is, is said by no name.
 */
export const GLONAF_COUNTRY: Readonly<Record<string, string>> = {
  ARG: 'AR', AUS: 'AU', AZE: 'AZ', BRA: 'BR', CAN: 'CA', CHL: 'CL', CHN: 'CN', COK: 'CK', 'ECU.ALL': 'EC', ESP: 'ES', FRA: 'FR', GBR: 'GB', IDN: 'ID', IND: 'IN', ITA: 'IT', JPN: 'JP',
  KIR: 'KI', MEX: 'MX', MYS: 'MY', NZL: 'NZ', PNG: 'PG', PRT: 'PT', PYF: 'PF', RUS: 'RU', STP: 'ST', TUR: 'TR', USA: 'US', YEM: 'YE', ZAF: 'ZA'
};
/** The page's own order of Kew's areas: TDWG's region, then the area's code (as Kew's file lists a range). */
const AREA_ORDER: ReadonlyMap<string, string> = new Map(levels.l3.map(([code, , up]) => [code, `${up} ${code}`]));
/** A country's areas: those that are its own or mainly its; for a country with neither, the areas it lies in. */
const countryAreas = (iso: string): readonly string[] => { const c = levels.countries[iso]; return !c ? [] : c.own.length || c.main.length ? [...c.own, ...c.main] : c.also; };
/** The site's own name of a country, by its ISO 3166 code. */
export const countryName = (iso: string): string | undefined => levels.countries[iso]?.name;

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
  const rh = region[0] ?? [], rId = col(rh, 'id'), rC = col(rh, 'code'), rT = col(rh, 'tdwg4_id'), rP = col(rh, 'parent_id');
  const raw = new Map<string, { code: string; l3: string; parent: string }>();
  for (const r of region.slice(1)) raw.set(r[rId], { code: r[rC] ?? '', l3: (r[rT] ?? '').slice(0, 3), parent: r[rP] ?? '' });
  const whereOf = new Map<string, string>();
  const where = (id: string): string => {
    const known = whereOf.get(id);
    if (known != null) return known;
    const chain: Array<{ code: string; l3: string }> = [];
    for (let x = raw.get(id), hops = 0; x && hops++ < 9; x = x.parent ? raw.get(x.parent) : undefined) chain.push(x);
    const area = chain.find((x) => AREA_NAME.has(x.l3)), country = chain.find((x) => GLONAF_COUNTRY[x.code]);
    const w = area ? area.l3 : country ? `c:${GLONAF_COUNTRY[country.code]}` : `x:${chain[chain.length - 1]?.code || id}`;
    whereOf.set(id, w);
    return w;
  };
  const fh = flora[0] ?? [], fT = col(fh, 'taxon_wcvp_id'), fS = col(fh, 'status'), fR = col(fh, 'region_id');
  const rows: Row[] = [];
  for (const r of flora.slice(1)) {
    const t = names.get(r[fT]);
    if (!t || !raw.has(r[fR]) || !t.name) continue;
    rows.push({ name: t.name, ipni: t.ipni || undefined, fact: `${r[fS] === 'Invasive' ? 'invasive' : 'naturalised'}\u0001${where(r[fR])}` });
  }
  return rows;
}
const glonaf: ListReader = {
  id: 'glonaf',
  folder: '10-glonaf',
  rows: (dir) => glonafRows(parseDelimited(readText(join(dir, 'glonaf_taxon_wcvp.csv'))), parseDelimited(readText(join(dir, 'glonaf_region.csv'))), parseDelimited(readText(join(dir, 'glonaf_flora2.csv')))),
  word(facts) {
    // Every region GloNAF lists the plant for is where it is naturalised; "Invasive" is its word for some of them.
    const row = (only: (status: string) => boolean): string => {
      const areas = new Set<string>(), countries = new Set<string>(), other = new Set<string>();
      for (const f of facts) {
        const [status, where] = f.split('\u0001');
        if (!only(status) || !where) continue;
        if (where.startsWith('c:')) countries.add(where.slice(2)); else if (where.startsWith('x:')) other.add(where); else if (AREA_NAME.has(where)) areas.add(where);
      }
      const order = (a: string) => AREA_ORDER.get(a) ?? a;
      const names = [...areas].sort((x, y) => (order(x) < order(y) ? -1 : 1)).map((a) => AREA_NAME.get(a)!);
      // A country as a whole, after the areas, and only where none of its areas is on the row.
      names.push(...[...countries].filter((c) => countryName(c) && !countryAreas(c).some((a) => areas.has(a))).map((c) => countryName(c)!).sort((x, y) => x.localeCompare(y, 'en')));
      if (!names.length) return other.size > 1 ? fill(GLONAF_LINE.only, { n: other.size }) : other.size === 1 ? GLONAF_LINE.only1 : '';
      const more = Math.max(0, names.length - GLONAF_LINE.show) + other.size;
      return names.slice(0, GLONAF_LINE.show).join(GLONAF_LINE.between) + (more > 1 ? fill(GLONAF_LINE.more, { n: more }) : more === 1 ? GLONAF_LINE.more1 : '');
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
  // Shown only on a page Kew gives as native somewhere in Europe (TDWG's continent 1; reply 11, call 2): for a plant
  // merely introduced there the values say where an alien turns up, under a heading that says "Where it grows wild".
  scope: { words: 'the vascular flora of Europe: pages Kew does not give as native in any European area', strict: true, has: (_e, p) => !!p && [...p.native].some((a) => EUROPE_L3.has(a)) },
  rows(dir) {
    const t = readWorkbook(readFileSync(join(dir, 'EIVE_Paper_1.0_SM_08.xlsx')), ['mainTable']).get('mainTable');
    if (!t) throw new Error('eive: the workbook holds no sheet mainTable');
    return eiveRows(t);
  },
  // Two of EIVE's names that reach one page with other values: neither is drawn, and nothing is reconciled.
  word: (facts) => (facts.length === 1 ? facts[0] : facts.length ? NOT_MATCHED.twoEntries : null)
};

export const LIST_READERS: readonly ListReader[] = [growthForm, storageOrgan, seedDormancy, grinUses, brazilFlora, glonaf, eive, ...LIST_READERS_UX4];
