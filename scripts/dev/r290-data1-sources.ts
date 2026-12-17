/**
 * Round 290 (DATA-1's step 0): the list sources, one description each. The first draft of step 1's descriptions: the
 * file with its bytes and sha-256 (as the download's README.txt records them, 16 December 2026), the version, the
 * licence in the source's own words and where it was read, the columns that hold the name and the fact, and the line.
 *
 * The wording of each line is a draft for the reviewer's board: it says what the source states, in the source's terms
 * (the hand-off's part 0, point 3), and never what a plant wants. A term put into English is put by a fixed table
 * here, which the data page would print.
 *
 * Not here, and why: sources 1, 3 and 14 were not downloaded (the owner's decision D27); 13 (AusTraits) and 15 (CHELSA)
 * are on the site already and are counted by scripts/dev/r290-data1-size.ts and from the corpus; 16 to 19 are maps, not
 * lists, and are read by scripts/dev/r290-data1-maps.py.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { unzipSync, strFromU8 } from 'fflate';
import { readWorkbook } from '../size/xlsx';
import { splitAuthor } from '../size/size-lib';
import { readRData, frameOf, cell, lengthOf } from '../lists/rdata';
import { DORMANCY } from '../lists/descriptions';
import { col, parseDelimited, readText, matchRow, type Count, type Entry, type KewAll, type ListSource, type Places, type Row, type Site } from './r290-data1-lib';

export type After = (x: { rows: Row[]; count: Count; site: Site; kew: KewAll; places: Map<string, Places>; dir: string }) => string[];
export type Source = ListSource & { after?: After };

const n = (x: number) => x.toLocaleString('en-GB');
const list = (xs: readonly string[]) => (xs.length <= 1 ? xs.join('') : xs.length === 2 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const zipText = (path: string, members: readonly string[]) => { const z = unzipSync(readFileSync(path), { filter: (f) => members.includes(f.name) }); for (const m of members) if (!z[m]) throw new Error(`${path} holds no ${m}`); return Object.fromEntries(members.map((m) => [m, strFromU8(z[m])])); };
const tsv = (text: string) => text.split(/\r?\n/).filter(Boolean).map((l) => l.split('\t'));
const READ = '16 December 2026, at the address the downloads list names';

// ---- 2. Pérez-García et al. 2018 ------------------------------------------------------------------------------------

const gypsum: Source = {
  n: 2, id: 'perez-garcia-gypsum', folder: '02-perez-garcia-gypsum', wave: 1, set: 'open',
  title: 'Pérez-García et al. 2018, a first inventory of gypsum flora in the Palearctic and Australia',
  credit: 'Pérez-García et al. 2018',
  version: 'Mediterranean Botany 39(1): 35-49, doi:10.5209/MBOT.59428; the article\'s check-list of flora. The journal serves its five supplement files under each other\'s names: the check-list comes as "Supplement 1. Bibliographical sources", the genus counts as Supplement 2 ("Check-list of flora"), the counts by country as 3, by family and order as 4, and the 131 bibliographical sources as "Supplement 5. Number of taxa by countries". So the credit names the article and its check-list, never a supplement number',
  licence: '"All contents are distributed under a Creative Commons License 4.0 (CC BY 4.0)"; "it is mandatory to cite such source" (the journal\'s page)',
  licenceRead: READ,
  files: [{ file: 'supplement-1-sources.xlsx', bytes: 228531, sha256: '90f4f7d79cfead516926b905b676ef5f59defc8cc07c73b7f10841ff98decdc2' }],
  read(dir) {
    const wb = readWorkbook(readFileSync(join(dir, 'supplement-1-sources.xlsx')));
    const t = [...wb.values()][0];
    const h = t[0].map((x) => x.trim()), iS = col(h, 'SPECIES'), iC = col(h, 'Category');
    const rows: Row[] = [];
    const cat: Record<string, number> = {};
    let noCountry = 0;
    for (const r of t.slice(1)) {
      if (!r[iS]?.trim()) continue;
      const c = (r[iC] ?? '').trim();
      cat[c || '(none)'] = (cat[c || '(none)'] ?? 0) + 1;
      const countries = h.slice(iC + 1).filter((_, j) => (r[iC + 1 + j] ?? '').trim() === '1');
      if (!countries.length) noCountry++;
      const { name, author } = splitAuthor(r[iS].trim());
      rows.push({ name, author: author || undefined, fact: `${c}\u0001${countries.join(', ')}` });
    }
    return { rows, notes: [`The one sheet: ${n(t.length)} rows, which are the header, ${n(rows.length)} taxa and ${n(t.length - 1 - rows.length)} empty rows (the paper says 935 taxa), each taxon with its category (${Object.entries(cat).map(([k, v]) => `${k} ${n(v)}`).join(', ')}) and a 0 or 1 under each of ${h.length - iC - 1} countries; ${n(noCountry)} rows mark no country. The country names are the file's, with its spellings ("Switzeland", "Cyprius", "Bahrein"): a fixed table would correct them for the page. The check-list has no column of citations: its rows do not point into the bibliographical sources, which are the article's list for the inventory as a whole.`] };
  },
  line(facts) {
    if (!facts.length) return null;
    const [c, countries] = facts[0].split('\u0001');
    const kind = /phile|phyte/i.test(c) ? 'a gypsophile (restricted to gypsum)' : /cline/i.test(c) ? 'a gypsocline (mostly on gypsum)' : 'a plant of gypsum';
    return `Recorded on gypsum${countries ? ` in ${countries}` : ''}: listed as ${kind} in the check-list of the gypsum flora of the Palearctic and Australia (Pérez-García et al. 2018).`;
  }
};

// ---- 6. Taseski et al. 2019 -----------------------------------------------------------------------------------------

/** The `support` codes, as the repository's README gives them. */
const SUPPORT: Record<string, string> = { F: 'free-standing', C: 'climber', E: 'epiphyte', P: 'parasite', M: 'mycoheterotroph', A: 'aquatic', H: 'hemiepiphyte' };

const taseski: Source = {
  n: 6, id: 'taseski-growth-form', folder: '06-taseski-growth-form', wave: 1, set: 'open',
  title: 'Taseski et al. 2019, a global growth-form database',
  credit: 'Taseski et al. 2019',
  version: 'growth_form.csv of the release v0.2.3 (22 January 2019) of github.com/traitecoevo/growthform; the paper is Ecology 100(3): e02614, doi:10.1002/ecy.2614',
  licence: 'the paper: "No copyright or proprietary restrictions are associated with the use of this data set other than citation of the present Data Paper"; the repository: MIT',
  licenceRead: `${READ}; the paper's words through Crossref, the Wiley page having refused the fetch`,
  files: [{ file: 'growth_form.csv', bytes: 4051810, sha256: '822b46b1cc8bf0d902d02258516075f71c49b868886817df4f96337838df2cf4' }],
  read(dir) {
    const t = parseDelimited(readText(join(dir, 'growth_form.csv')));
    const h = t[0], iS = col(h, 'sp'), iU = col(h, 'support'), iW = col(h, 'woodiness');
    const rows: Row[] = [];
    const codes: Record<string, number> = {}, wood: Record<string, number> = {};
    for (const r of t.slice(1)) {
      if (!r[iS]) continue;
      codes[r[iU]] = (codes[r[iU]] ?? 0) + 1;
      wood[r[iW]] = (wood[r[iW]] ?? 0) + 1;
      const word = SUPPORT[r[iU]];
      if (word) rows.push({ name: r[iS], fact: word });
    }
    return { rows, notes: [`growth_form.csv: ${n(t.length - 1)} species; the support column: ${Object.entries(codes).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${n(v)}`).join(', ')}. The woodiness column (Zanne et al. 2014's, not Taseski's): ${Object.entries(wood).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${n(v)}`).join(', ')}; it is not read into the line.`] };
  },
  // "Free-standing" is the source's default for a plant that is none of the others: the line is drawn for the others.
  line: (facts) => { const f = facts.filter((x) => x !== 'free-standing'); return f.length ? `Growth form: ${list(f)} (Taseski et al. 2019).` : null; },
  after: ({ count }) => [`Of the ${n(count.pages.matched)} pages matched, ${n(count.pages.matched - count.pages.withLine)} are "free-standing" alone, which the draft gives no line (it is the source's word for every tree, shrub and herb that is none of the others); with it, every matched page would carry a line.`]
};

// ---- 7. Flora e Funga do Brasil -------------------------------------------------------------------------------------

/** The source's substrate terms (its `habitat` list) in English: a fixed table the data page would print. */
export const BR_SUBSTRATE: Record<string, string> = {
  'Terrícola': 'on the ground', 'Rupícola': 'on rock', 'Epífita': 'as an epiphyte', 'Hemiepífita': 'as a hemiepiphyte', 'Aquática': 'in water',
  'Hemiparasita': 'as a hemiparasite', 'Parasita': 'as a parasite', 'Saprófita': 'as a saprophyte', 'Saxícola': 'on rock', 'Epixila': 'on wood',
  'Corticícola': 'on bark', 'Epífila': 'on leaves', 'Folha': 'on leaves', 'Tronco em decomposição': 'on rotting wood', 'Solo': 'on soil', 'Rocha': 'on rock',
  'Simbionte (incluindo fungos liquenizados)': 'as a symbiont', 'Sub-aérea': 'on surfaces in the air', 'Desconhecido': 'not known', 'Edáfica': 'in soil',
  'Planta viva - córtex do caule': 'on live bark', 'Planta viva - folha': 'on live leaves', 'Planta viva - raiz': 'on live roots', 'Tronco vivo': 'on live trunks'
};
/** The source's vegetation types in English, where a plain English name exists; another keeps the source's own term. */
export const BR_VEGETATION: Record<string, string> = {
  'Área Antrópica': 'disturbed ground', 'Caatinga (stricto sensu)': 'Caatinga', 'Campinarana': 'Campinarana', 'Campo de Altitude': 'high-altitude grassland',
  'Campo de Várzea': 'floodplain grassland', 'Campo Limpo': 'open grassland (campo limpo)', 'Campo Rupestre': 'rocky grassland (campo rupestre)', 'Campo rupestre': 'rocky grassland (campo rupestre)', 'Carrasco': 'Carrasco',
  'Cerrado (lato sensu)': 'Cerrado', 'Floresta Ciliar ou Galeria': 'riverside or gallery forest', 'Floresta de Igapó': 'igapó forest', 'Floresta de Terra Firme': 'terra firme forest',
  'Floresta de Várzea': 'várzea forest', 'Floresta Estacional Decidual': 'seasonal deciduous forest', 'Floresta Estacional Perenifólia': 'seasonal evergreen forest',
  'Floresta Estacional Semidecidual': 'seasonal semideciduous forest', 'Floresta Ombrófila (= Floresta Pluvial)': 'rain forest', 'Floresta Ombrófila Mista': 'mixed rain forest (with Araucaria)',
  'Manguezal': 'mangrove', 'Palmeiral': 'palm grove', 'Restinga': 'Restinga', 'Savana Amazônica': 'Amazonian savanna', 'Vegetação Aquática': 'aquatic vegetation',
  'Vegetação Sobre Afloramentos Rochosos': 'vegetation on rock outcrops'
};

const brasil: Source = {
  n: 7, id: 'flora-do-brasil', folder: '07-flora-do-brasil', wave: 1, set: 'open',
  title: 'Flora e Funga do Brasil, the official list (JBRJ)',
  credit: 'Flora e Funga do Brasil',
  version: 'v393.434 of 1 December 2026 (eml.xml inside the archive: packageId aacd816d-662c-49d2-ad1a-97e66e2a2908/v393.434, pubDate 2026-12-01); updated weekly; doi:10.15468/1mtkaw',
  licence: '"This work is licensed under a Creative Commons Attribution (CC-BY) 4.0 License" (eml.xml inside the archive, and the IPT page)',
  licenceRead: READ,
  files: [{ file: 'dwca-lista_especies_flora_brasil.zip', bytes: 20448576, sha256: 'c4d5ce2d72bb4522de913ef1077ab1e6b79f9e971dff63971948f580a006d2c6' }],
  read(dir) {
    const z = zipText(join(dir, 'dwca-lista_especies_flora_brasil.zip'), ['taxon.txt', 'speciesprofile.txt', 'distribution.txt']);
    const profile = new Map<string, { sub: string[]; veg: string[]; form: string[] }>();
    let withProfile = 0;
    for (const r of tsv(z['speciesprofile.txt']).slice(1)) {
      if (!r[1] || r[1][0] !== '{') continue;
      let j: { lifeForm?: string[]; habitat?: string[]; vegetationType?: string[] };
      try { j = JSON.parse(r[1]); } catch { continue; }
      withProfile++;
      profile.set(r[0], { sub: j.habitat ?? [], veg: j.vegetationType ?? [], form: j.lifeForm ?? [] });
    }
    const estab = new Map<string, Set<string>>();
    for (const r of tsv(z['distribution.txt']).slice(1)) { const s = estab.get(r[0]) ?? new Set(); if (r[3]) s.add(r[3]); estab.set(r[0], s); }
    const t = tsv(z['taxon.txt']);
    const h = t[0], iId = col(h, 'id'), iK = col(h, 'kingdom'), iG = col(h, 'genus'), iE = col(h, 'specificEpithet'), iI = col(h, 'infraspecificEpithet'), iR = col(h, 'taxonRank'), iA = col(h, 'scientificNameAuthorship'), iS = col(h, 'taxonomicStatus');
    const rows: Row[] = [];
    const st: Record<string, number> = {}, unknownSub: Record<string, number> = {}, unknownVeg: Record<string, number> = {}, est: Record<string, number> = {};
    let plants = 0, noProfile = 0, infra = 0;
    for (const r of t.slice(1)) {
      if (r[iK] !== 'Plantae') continue;
      if (r[iR] !== 'ESPECIE' && r[iR] !== 'SUB_ESPECIE' && r[iR] !== 'VARIEDADE' && r[iR] !== 'FORMA') continue;
      st[r[iS] || '(none)'] = (st[r[iS] || '(none)'] ?? 0) + 1;
      if (r[iS] !== 'NOME_ACEITO') continue;
      if (r[iR] !== 'ESPECIE') { infra++; continue; }
      plants++;
      const p = profile.get(r[iId]);
      if (!p || (!p.sub.length && !p.veg.length)) { noProfile++; continue; }
      for (const e of estab.get(r[iId]) ?? []) est[e] = (est[e] ?? 0) + 1;
      for (const s of p.sub) if (!BR_SUBSTRATE[s]) unknownSub[s] = (unknownSub[s] ?? 0) + 1;
      for (const v of p.veg) if (!BR_VEGETATION[v]) unknownVeg[v] = (unknownVeg[v] ?? 0) + 1;
      const name = `${r[iG]} ${r[iE]}`.trim();
      // One row a term, so the page's facts are its terms in the file's order: substrate first, then vegetation.
      // The list's own word for whether the species is native to Brazil, first: the draft draws the line for natives only.
      const es = estab.get(r[iId]);
      rows.push({ name, author: r[iA] || undefined, fact: `origin: ${es?.has('Nativa') ? 'Nativa' : es?.has('Exótica') ? 'Exótica' : 'not stated'}` });
      for (const s of p.sub) rows.push({ name, author: r[iA] || undefined, fact: `substrate: ${s}` });
      for (const v of p.veg) rows.push({ name, author: r[iA] || undefined, fact: `vegetation: ${v}` });
    }
    return { rows, notes: [
      `taxon.txt: ${n(t.length - 1)} taxa of every kingdom; of the plants' names at species rank or below: ${Object.entries(st).map(([k, v]) => `${k} ${n(v)}`).join(', ')}. Accepted species of plants: ${n(plants)}; ${n(plants - noProfile)} of them carry a substrate or a vegetation type, ${n(noProfile)} carry neither. ${n(infra)} accepted subspecies, varieties and forms are not read (a name below species never stands for its species).`,
      `speciesprofile.txt: ${n(withProfile)} taxa with a profile. The fields are as the hand-off expects, under other names: "habitat" holds the substrate (Terrícola, Rupícola, Epífita), "vegetationType" the vegetation, "lifeForm" the life form; all three sit as JSON in the lifeForm column and the habitat column is empty.`,
      `distribution.txt: the establishment of the species read: ${Object.entries(est).map(([k, v]) => `${k} ${n(v)}`).join(', ')}.`,
      `Terms with no entry in the draft's tables: substrate ${Object.keys(unknownSub).length ? Object.entries(unknownSub).map(([k, v]) => `${k} (${v})`).join(', ') : 'none'}; vegetation ${Object.keys(unknownVeg).length ? Object.entries(unknownVeg).map(([k, v]) => `${k} (${v})`).join(', ') : 'none'}.`
    ] };
  },
  line(facts) {
    const sub = [...new Set(facts.filter((f) => f.startsWith('substrate: ')).map((f) => BR_SUBSTRATE[f.slice(11)] ?? f.slice(11)).filter((x) => x !== 'not known'))];
    const veg = facts.filter((f) => f.startsWith('vegetation: ')).map((f) => BR_VEGETATION[f.slice(12)] ?? f.slice(12));
    if (!sub.length && !veg.length) return null;
    // A species the list gives as exotic (cultivated or naturalised in Brazil) gets no line in the draft: "disturbed ground" under an oleander says nothing of the plant.
    if (!facts.includes('origin: Nativa')) return null;
    return `${sub.length ? `In Brazil it grows ${list(sub)}. ` : ''}${veg.length ? `Vegetation${sub.length ? '' : ' in Brazil'}: ${veg.join(', ')} ` : ''}(Flora e Funga do Brasil, v393.434).`.replace(/\. \(/, ' (');
  },
  after({ count, site, places }) {
    // Kew's Brazil: its level-2 region 84.
    let native = 0, notNative = 0;
    for (const key of count.lines.keys()) { const p = places.get(key.slice(1)); if (p?.regions.has('84')) native++; else notNative++; }
    const brPages = site.index.filter((e) => places.get(e.key.slice(1))?.regions.has('84')).length;
    const o = { Nativa: 0, 'Exótica': 0, 'not stated': 0 } as Record<string, number>;
    for (const v of count.lines.values()) for (const f of v.facts) if (f.startsWith('origin: ')) o[f.slice(8)]++;
    return [`By the list's own word (distribution.txt, establishmentMeans): ${n(o.Nativa)} of the pages matched are native to Brazil, ${n(o['Exótica'])} exotic there, ${n(o['not stated'])} not stated. The draft draws the line for the natives only.`,
      `Of the pages matched, Kew gives ${n(native)} as native to Brazil and ${n(notNative)} not (naturalised or cultivated there by the list, or native by the list alone). The reference holds ${n(brPages)} pages Kew gives as native to Brazil: the list reaches ${(native / brPages * 100).toFixed(0)}% of them.`];
  }
};

// ---- 9. GRIN Taxonomy -----------------------------------------------------------------------------------------------

const GRIN_FILES = [{ file: 'grin.zip', bytes: 10715423, sha256: 'e65f68841c249c778e560739e3eaf2a309c3f78a6e7343385385399c2e2ed6ce' }];
const GRIN_COMMON = {
  folder: '09-grin', wave: 2 as const, set: 'open' as const,
  credit: 'GRIN Taxonomy',
  version: 'grin.zip (ColDP) as GBIF hosts it, metadata.yaml inside: version and issued 2026-12-13, generated from GRIN-Global\'s taxonomy_data.cab',
  licence: 'CC0 1.0 on GBIF\'s record of the dataset ("Permission received to proceed with CC0 designation for data from GRIN", 2024-01-15); the archive\'s own metadata.yaml says "license: unspecified"',
  licenceRead: READ,
  files: GRIN_FILES
};
type Grin = { names: Map<string, { rank: string; name: string; author: string; status: string }>; vern: string[][]; prop: string[][] };
let grinCache: { dir: string; g: Grin } | null = null;
function grin(dir: string): Grin {
  if (grinCache?.dir === dir) return grinCache.g;
  const z = zipText(join(dir, 'grin.zip'), ['NameUsage.tsv', 'VernacularName.tsv', 'TaxonProperty.tsv']);
  const names = new Map<string, { rank: string; name: string; author: string; status: string }>();
  for (const r of tsv(z['NameUsage.tsv']).slice(1)) names.set(r[0], { rank: r[3], name: r[4], author: r[5] ?? '', status: r[6] ?? '' });
  const g = { names, vern: tsv(z['VernacularName.tsv']).slice(1), prop: tsv(z['TaxonProperty.tsv']).slice(1) };
  grinCache = { dir, g };
  return g;
}
/** GRIN's use classes the line names, in the source's words less "Economic Use - ". Not uses: the CITES and conservation listings (the site reads CITES itself), "Weed" and "Harmful organism host". */
const GRIN_NOT_A_USE = /CITES Appendix|Center for Plant Conservation|^Weed$|Harmful organism host/;

const grinUses: Source = {
  ...GRIN_COMMON, n: 9, id: 'grin-uses',
  title: 'GRIN Taxonomy: economic uses',
  read(dir) {
    const g = grin(dir);
    const rows: Row[] = [];
    const cls: Record<string, number> = {};
    let notSpecies = 0, synonym = 0;
    for (const r of g.prop) {
      const u = g.names.get(r[0]);
      if (!u) continue;
      const c = r[1].replace(/^Economic Use - /, '');
      cls[c] = (cls[c] ?? 0) + 1;
      if (u.rank !== 'species') { notSpecies++; continue; }
      if (u.status) { synonym++; continue; }
      if (GRIN_NOT_A_USE.test(c)) continue;
      rows.push({ name: u.name, author: u.author || undefined, fact: `${c}: ${r[2]}` });
    }
    return { rows, notes: [
      `TaxonProperty.tsv: ${n(g.prop.length)} rows, all "Economic Use" classes: ${Object.entries(cls).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${n(v)}`).join(', ')}. So the copy at GBIF does carry the economic uses (the downloads list's flag is answered). ${n(notSpecies)} rows are of a taxon above or below species and ${n(synonym)} of a synonym: not read.`,
      'Left out of the line as not uses: CITES Appendix I and II and "Center for Plant Conservation listed" (listings; the site reads CITES from the Appendices), "Weed" and "Harmful organism host".',
      'The two poison classes record what the plant is recorded as poisonous to ("Vertebrate poisons: mammals"), a hazard and not a use as a poison in most rows; the draft says them in the source\'s words under their own label and never as a warning.'
    ] };
  },
  line(facts) {
    const by = new Map<string, string[]>();
    for (const f of facts) { const i = f.indexOf(': '); const c = f.slice(0, i), v = f.slice(i + 2); const l = by.get(c) ?? []; if (!l.includes(v)) l.push(v); by.set(c, l); }
    if (!by.size) return null;
    return `Recorded uses, in GRIN's classes: ${[...by].map(([c, v]) => `${c.toLowerCase()} (${v.join(', ')})`).join('; ')} (GRIN Taxonomy, 2026-12-13).`;
  }
};

const grinNames: Source = {
  ...GRIN_COMMON, n: 9, id: 'grin-common-names',
  title: 'GRIN Taxonomy: common names',
  read(dir) {
    const g = grin(dir);
    const rows: Row[] = [];
    const lang: Record<string, number> = {};
    for (const r of g.vern) {
      const u = g.names.get(r[0]);
      if (!u || u.rank !== 'species' || u.status) continue;
      lang[r[2]] = (lang[r[2]] ?? 0) + 1;
      rows.push({ name: u.name, author: u.author || undefined, fact: `${r[2]}: ${r[1]}` });
    }
    return { rows, notes: [`VernacularName.tsv: ${n(g.vern.length)} names; of accepted species ${n(rows.length)}, by language: ${Object.entries(lang).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${k} ${n(v)}`).join(', ')}, and ${Math.max(0, Object.keys(lang).length - 12)} more languages.`] };
  },
  line(facts) {
    const eng = facts.filter((f) => f.startsWith('eng: ')).map((f) => f.slice(5));
    const other = facts.length - eng.length;
    if (!facts.length) return null;
    return `Common names${eng.length ? `: ${eng.slice(0, 4).join(', ')}${eng.length > 4 ? `, and ${eng.length - 4} more in English` : ''}` : ''}${other ? `${eng.length ? '; ' : ': '}${other} in other languages` : ''} (GRIN Taxonomy, 2026-12-13).`;
  },
  after({ count, site }) {
    // What the names would add to the search: pages that hold no common name now, and pages whose English names GRIN adds to.
    let noCommon = 0, adds = 0;
    for (const [key, v] of count.lines) {
      const e = site.byKey.get(key) as Entry & { common?: string; commons?: string[] };
      const have = new Set([e.common, ...(e.commons ?? [])].filter(Boolean).map((x) => x!.toLowerCase()));
      const eng = v.facts.filter((f) => f.startsWith('eng: ')).map((f) => f.slice(5).toLowerCase());
      if (!have.size) noCommon++;
      if (eng.some((x) => !have.has(x))) adds++;
    }
    return [`For the search: ${n(noCommon)} of the pages matched hold no common name now; ${n(adds)} would gain an English name the index does not hold.`];
  }
};

// ---- 10. GloNAF -----------------------------------------------------------------------------------------------------

const glonaf: Source = {
  n: 10, id: 'glonaf', folder: '10-glonaf', wave: 2, set: 'open',
  title: 'GloNAF 2.02, the Global Naturalized Alien Flora',
  credit: 'GloNAF 2.02',
  version: 'database 2.02 (snapshot of 24 February 2025), Zenodo record 17105725 of 12 September 2025; Davis et al. 2025, Ecology 106(11): e70245',
  licence: 'cc-by-4.0 (the Zenodo record)',
  licenceRead: `${READ}; the downloads list notes that the record did not answer its second check and stands on the first reading`,
  files: [
    { file: 'glonaf_flora2.csv', bytes: 33922539, sha256: 'e96704158cd9a08e7783429673fd3b8142587c5da2bbae946be37fdb79d22693' },
    { file: 'glonaf_taxon_wcvp.csv', bytes: 17613803, sha256: '4412d44a8bde49ecd607b52fb7881e89d5b6aed9d3a059672bf49b6e78ec3204' },
    { file: 'glonaf_region.csv', bytes: 80120, sha256: '7de8b8d07c44f7b4771861d6b1ea968657a10d4573f511761a4d21e893e77764' }
  ],
  read(dir) {
    const tax = parseDelimited(readText(join(dir, 'glonaf_taxon_wcvp.csv')));
    const th = tax[0], tId = col(th, 'id'), tC = col(th, 'taxon_corrected'), tP = col(th, 'powo_id_orig'), tAcc = col(th, 'accepted_plant_name_id'), tRank = col(th, 'wcvp_taxon_rank');
    const taxon = new Map<string, { name: string; ipni: string; acc: string; rank: string }>();
    for (const r of tax.slice(1)) taxon.set(r[tId], { name: r[tC], ipni: r[tP] === 'NA' ? '' : r[tP], acc: r[tAcc], rank: r[tRank] });
    const reg = parseDelimited(readText(join(dir, 'glonaf_region.csv')));
    const rh = reg[0], rId = col(rh, 'id'), rN = col(rh, 'name'), rT = col(rh, 'tdwg4_id'), rP = col(rh, 'parent_id');
    const raw = new Map<string, { name: string; l3: string; parent: string }>();
    for (const r of reg.slice(1)) raw.set(r[rId], { name: r[rN], l3: (r[rT] ?? '').slice(0, 3), parent: r[rP] ?? '' });
    // GloNAF's regions nest (a country and its provinces are both regions): a region is said by its top-level region, so
    // a species in California and in the contiguous United States is counted in one.
    const top = (id: string) => { let x = raw.get(id), hops = 0; while (x?.parent && raw.get(x.parent) && hops++ < 8) x = raw.get(x.parent); return x?.name ?? ''; };
    const region = new Map<string, { name: string; l3: string }>();
    for (const [id, r] of raw) region.set(id, { name: top(id), l3: r.l3 });
    const nested = [...raw.values()].filter((r) => r.parent).length;
    const fl = parseDelimited(readText(join(dir, 'glonaf_flora2.csv')));
    const fh = fl[0], fT = col(fh, 'taxon_wcvp_id'), fS = col(fh, 'status'), fR = col(fh, 'region_id');
    const rows: Row[] = [];
    const st: Record<string, number> = {};
    let noTaxon = 0, noRegion = 0;
    glonafAcc.clear();
    for (const r of fl.slice(1)) {
      st[r[fS]] = (st[r[fS]] ?? 0) + 1;
      const t = taxon.get(r[fT]), g = region.get(r[fR]);
      if (!t) { noTaxon++; continue; }
      if (!g) { noRegion++; continue; }
      if (t.acc && t.acc !== 'NA') glonafAcc.set(t.name, t.acc);
      rows.push({ name: t.name, ipni: t.ipni || undefined, fact: `${r[fS] === 'Invasive' ? 'invasive' : 'naturalised'}\u0001${g.name}\u0001${g.l3}` });
    }
    return { rows, notes: [`glonaf_flora2.csv: ${n(fl.length - 1)} rows of a taxon in a region (${Object.entries(st).map(([k, v]) => `${k} ${n(v)}`).join(', ')}); glonaf_taxon_wcvp.csv: ${n(taxon.size)} names as the lists write them, each with the POWO number of that name where GloNAF found one (${n([...taxon.values()].filter((t) => t.ipni).length)}); glonaf_region.csv: ${n(region.size)} regions, ${n(nested)} of them inside another (said by their top-level region, ${n(new Set([...region.values()].map((r) => r.name)).size)} in all). ${n(noTaxon)} rows name a taxon the names table does not hold (GloNAF's -9999, "not found in WCVP"), ${n(noRegion)} a region not in the table.`] };
  },
  line(facts) {
    const nat = new Set<string>(), inv = new Set<string>();
    for (const f of facts) { const [s, name] = f.split('\u0001'); nat.add(name); if (s === 'invasive') inv.add(name); }
    if (!nat.size) return null;
    const show = (s: Set<string>) => { const a = [...s].sort(); return a.length <= 4 ? a.join('; ') : `${a.slice(0, 3).join('; ')}; and ${a.length - 3} more`; };
    return `Naturalised in ${nat.size === 1 ? '1 country or territory' : `${nat.size} countries or territories`} by GloNAF's lists: ${show(nat)}.${inv.size ? ` Reported as invasive in ${inv.size} of them: ${show(inv)}.` : ''} (GloNAF 2.02)`;
  },
  after({ count, site, kew, places, rows }) {
    // Against Kew's introduced range, already on the page: by level-3 area.
    let more = 0, kewOnly = 0, same = 0, noKewIntro = 0, areasAdded = 0;
    for (const [key, v] of count.lines) {
      const g = new Set(v.facts.map((f) => f.split('\u0001')[2]).filter(Boolean));
      const p = places.get(key.slice(1));
      const intro = p?.introduced ?? new Set<string>();
      const added = [...g].filter((a) => !intro.has(a) && !(p?.native.has(a)));
      if (!intro.size) noKewIntro++;
      if (added.length) { more++; areasAdded += added.length; } else if ([...intro].some((a) => !g.has(a))) kewOnly++; else same++;
    }
    const kewIntroNoGlonaf = site.index.filter((e) => !count.lines.has(e.key) && (places.get(e.key.slice(1))?.introduced.size ?? 0) > 0).length;
    // GloNAF's own reading of each name in WCVP 12, against the name rule's.
    let agree = 0, differ = 0, ruleNone = 0;
    const seen = new Set<string>();
    for (const r of rows) {
      if (seen.has(r.name)) continue; seen.add(r.name);
      const acc = glonafAcc.get(r.name);
      if (!acc || !site.byKey.has(`k${acc}`)) continue;
      const m = matchRow(kew, site, r);
      if (!m.key) ruleNone++; else if (m.key === `k${acc}`) agree++; else differ++;
    }
    return [
      `Against Kew's introduced range (by Kew's level-3 area, GloNAF's regions read through its tdwg4_id): of the ${n(count.pages.matched)} pages, ${n(more)} are given at least one area Kew gives neither as native nor as introduced (${n(areasAdded)} areas in all), ${n(kewOnly)} are given none but Kew lists introduced areas GloNAF does not, ${n(same)} hold the same areas; ${n(noKewIntro)} of the pages have no introduced area in Kew at all. ${n(kewIntroNoGlonaf)} pages have an introduced area in Kew and no row in GloNAF.`,
      `GloNAF's own reading of its names in WCVP 12 against the name rule, for names GloNAF leads to a page here: ${n(agree)} the same page, ${n(differ)} another page, ${n(ruleNone)} not taken by the rule (a heterotypic synonym, a name of two species, a name below species): those pages are "not matched", and GloNAF's own WCVP number is not used (it rests on GloNAF's matching, with GBIF, WFO and World Plants synonyms where WCVP had none).`
    ];
  }
};
const glonafAcc = new Map<string, string>();

// ---- 11. GRIIS ------------------------------------------------------------------------------------------------------

const griis: Source = {
  n: 11, id: 'griis', folder: '11-griis', wave: 2, set: 'open',
  title: 'GRIIS Country Compendium V1.0',
  credit: 'GRIIS Country Compendium 1.0',
  version: 'V1_0 of 12 March 2022, Zenodo record 6348164 (the latest there); Pagad et al. 2022, Scientific Data 9: 391',
  licence: 'cc-by-4.0 (the Zenodo record); griis.org states no terms',
  licenceRead: READ,
  files: [{ file: 'GRIIS - Country Compendium V1_0.csv', bytes: 23964428, sha256: 'eb64e37cc08b27696fc4a2e9691958af8cef14ef361b91eb97b790dae2cd218b' }],
  read(dir) {
    const t = parseDelimited(readText(join(dir, 'GRIIS - Country Compendium V1_0.csv')));
    const h = t[0], iS = col(h, 'scientificName'), iK = col(h, 'kingdom'), iR = col(h, 'taxonRank'), iC = col(h, 'country'), iE = col(h, 'establishmentMeans'), iI = col(h, 'isInvasive'), iP = col(h, 'phylum');
    const rows: Row[] = [];
    const rank: Record<string, number> = {}, est: Record<string, number> = {};
    let plants = 0;
    for (const r of t.slice(1)) {
      if (r[iK] !== 'Plantae' || r[iP] !== 'Tracheophyta') continue;
      plants++;
      rank[r[iR]] = (rank[r[iR]] ?? 0) + 1;
      est[`${r[iE]}${r[iI] === 'INVASIVE' ? ', invasive' : ''}`] = (est[`${r[iE]}${r[iI] === 'INVASIVE' ? ', invasive' : ''}`] ?? 0) + 1;
      if (r[iR] !== 'SPECIES') continue;
      const { name, author } = splitAuthor(r[iS]);
      rows.push({ name, author: author || undefined, fact: `${r[iI] === 'INVASIVE' ? 'invasive' : 'introduced'}\u0001${r[iC]}` });
    }
    return { rows, notes: [`${n(t.length - 1)} rows of every kingdom; vascular plants ${n(plants)} (by rank: ${Object.entries(rank).map(([k, v]) => `${k} ${n(v)}`).join(', ')}; by status: ${Object.entries(est).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${n(v)}`).join('; ')}). Rows below species rank are not read. The compendium is of March 2022; GRIIS's country checklists at GBIF are newer and are not in it.`] };
  },
  line(facts) {
    const all = new Set<string>(), inv = new Set<string>();
    for (const f of facts) { const [s, c] = f.split('\u0001'); all.add(c); if (s === 'invasive') inv.add(c); }
    const show = (s: Set<string>) => { const a = [...s].sort(); return a.length <= 5 ? list(a) : `${a.slice(0, 4).join(', ')} and ${a.length - 4} more`; };
    if (!all.size) return null;
    return `${inv.size ? `Listed as invasive in ${inv.size === 1 ? '1 country' : `${inv.size} countries`}: ${show(inv)}. ` : ''}Listed as introduced in ${all.size === 1 ? '1 country' : `${all.size} countries`}${inv.size ? ' in all' : `: ${show(all)}`}. (GRIIS Country Compendium 1.0, 2022)`;
  },
  after({ count }) {
    const inv = [...count.lines.values()].filter((v) => v.facts.some((f) => f.startsWith('invasive'))).length;
    return [`Of the ${n(count.pages.matched)} pages, ${n(inv)} are listed as invasive in at least one country; the hand-off's line ("Listed as invasive in {countries}") would be drawn on those alone, the rest holding only "introduced", which Kew's introduced range and GloNAF already say.`];
  }
};

// ---- 12. EIVE 1.0 ---------------------------------------------------------------------------------------------------

/** EIVE's five dimensions: the column, the label, and what a higher value means (Dengler et al. 2023; the Readme sheet). */
const EIVE_DIMS: ReadonlyArray<[col: string, label: string, higher: string]> = [
  ['EIVEres-M', 'moisture', 'wetter ground'], ['EIVEres-N', 'nitrogen', 'more fertile ground'], ['EIVEres-R', 'soil reaction', 'more alkaline ground'],
  ['EIVEres-L', 'light', 'more open, brighter sites'], ['EIVEres-T', 'temperature', 'warmer sites']
];

const eive: Source = {
  n: 12, id: 'eive', folder: '12-eive', wave: 2, set: 'open',
  title: 'EIVE 1.0, Ecological Indicator Values for Europe',
  credit: 'EIVE 1.0',
  version: '1.0 of 13 January 2023, Zenodo record 7534792, Supplementary material 8; Dengler et al. 2023, Vegetation Classification and Survey 4: 7-29',
  licence: 'cc-by-4.0 (the Zenodo record)',
  licenceRead: READ,
  files: [{ file: 'EIVE_Paper_1.0_SM_08.xlsx', bytes: 2900881, sha256: '9551b585ba13dfe3fddbd2287f65fc98ac9f4ec5f80b9ae6f6b985bed73fb4a6' }],
  // Europe as Kew's continent 1; a page Kew places there neither as native nor as introduced is outside what EIVE covers.
  scope: { words: 'the vascular flora of Europe: pages Kew gives no European area', has: (_e, p) => !!p && (p.continents.has('1') || [...p.introduced].some((a) => EUROPE_L3.has(a))) },
  read(dir) {
    const wb = readWorkbook(readFileSync(join(dir, 'EIVE_Paper_1.0_SM_08.xlsx')), ['mainTable']);
    const t = wb.get('mainTable');
    if (!t) throw new Error('no sheet mainTable');
    const h = t[0], iN = col(h, 'TaxonConcept'), iR = col(h, 'TaxonRank');
    const dims = EIVE_DIMS.map(([c, label]) => ({ i: col(h, c), iN: col(h, `${c}.n`), label }));
    const rows: Row[] = [];
    const rank: Record<string, number> = {};
    for (const r of t.slice(1)) {
      if (!r[iN]) continue;
      rank[r[iR]] = (rank[r[iR]] ?? 0) + 1;
      if (r[iR] !== 'Species') continue;
      const vals = dims.map((d) => (r[d.i] && r[d.i] !== 'NA' && Number.isFinite(Number(r[d.i])) ? `${d.label} ${Number(r[d.i]).toFixed(1)}` : '')).filter(Boolean);
      if (vals.length) rows.push({ name: r[iN], fact: vals.join(', ') });
    }
    return { rows, notes: [`mainTable: ${n(t.length - 1)} taxa (by rank: ${Object.entries(rank).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${n(v)}`).join(', ')}); each with a value, a niche width and the number of source systems for moisture, nitrogen, soil reaction, light and temperature. Only the ${n(rank.Species ?? 0)} of species rank are read: a subspecies or an aggregate never stands for its species. The names are Euro+Med's, with no author.`] };
  },
  line: (facts) => (facts.length ? `EIVE's indicator values, each on a scale of 0 to 10: ${facts[0]}. (EIVE 1.0)` : null),
  after: () => ['The line of the hand-off states one value with its meaning ("Soil reaction value 7.8 on EIVE\'s scale of 0 to 10, where higher means more alkaline ground"); the draft here gives the five together, and the meaning of each scale would stand once under them: higher moisture means wetter ground, nitrogen more fertile ground, soil reaction more alkaline ground, light more open sites, temperature warmer sites.']
};
/** Kew's level-3 areas of Europe (continent 1), for an introduced range, which the distribution file's native sets do not hold. */
const EUROPE_L3 = new Set(['DEN', 'FIN', 'FOR', 'GRB', 'ICE', 'IRE', 'NOR', 'SVA', 'SWE', 'AUT', 'BGM', 'CZE', 'GER', 'HUN', 'NET', 'POL', 'SWI', 'BAL', 'COR', 'FRA', 'POR', 'SAR', 'SPA', 'ALB', 'BUL', 'GRC', 'ITA', 'KRI', 'ROM', 'SIC', 'TUE', 'YUG', 'BLR', 'BLT', 'KRY', 'RUC', 'RUE', 'RUN', 'RUS', 'RUW', 'UKR']);

// ---- 8. Rosbakh et al. 2023 -----------------------------------------------------------------------------------------

// The four codes' words are the loader's reader's (round 291), so the count and a build word a class the same way.
export { DORMANCY };

const rosbakh: Source = {
  n: 8, id: 'rosbakh-dormancy', folder: '08-rosbakh-dormancy', wave: 1, set: 'open',
  title: 'Rosbakh et al. 2023, seed dormancy',
  credit: 'Rosbakh et al. 2023',
  version: 'Zenodo record 10207191, the one file "Rosbakh et al.(2023)_NewPhyt_Seed dormancy.Rdata" (an R workspace written by R 4.2.2); the record\'s own version and day are not in the download\'s README',
  licence: 'cc-by-4.0 (the Zenodo record)',
  licenceRead: READ,
  files: [{ file: 'Rosbakh et al.(2023)_NewPhyt_Seed dormancy.Rdata', bytes: 41074768, sha256: 'bcf988ee185ea75307b572448ed937f9a86f30fa68bba3cb6cb6933063ccdf91' }],
  async read(dir) {
    // Decoding only: scripts/lists/rdata.ts refuses a workspace that holds anything but vectors, lists and attributes.
    const w = await readRData(join(dir, 'Rosbakh et al.(2023)_NewPhyt_Seed dormancy.Rdata'));
    const dat = w.vars.get('dat'), f = dat && frameOf(dat);
    if (!f) throw new Error('rosbakh: the workspace holds no data frame "dat"');
    const at = (name: string) => { const i = f.names.indexOf(name); if (i < 0) throw new Error(`rosbakh: no column ${name}`); return f.cols[i]; };
    const sp = cell(at('species')), cls = cell(at('DormancyShort'));
    const bySpecies = new Map<string, Map<string, number>>(), codes: Record<string, number> = {};
    for (let i = 0; i < f.rows; i++) {
      const s_ = sp(i), c = cls(i);
      if (s_ == null || c == null) continue;
      codes[c] = (codes[c] ?? 0) + 1;
      let m = bySpecies.get(s_);
      if (!m) bySpecies.set(s_, (m = new Map()));
      m.set(c, (m.get(c) ?? 0) + 1);
    }
    const rows: Row[] = [];
    const perClass: Record<string, number> = {};
    const several: string[] = [];
    let unknown = 0;
    for (const [name, m] of bySpecies) {
      if (m.size > 1) several.push(`${name.replace(/_/g, ' ')} (${[...m].map(([c, k]) => `${c} on ${n(k)} rows`).join(', ')})`);
      for (const c of m.keys()) { if (!DORMANCY[c]) unknown++; perClass[c] = (perClass[c] ?? 0) + 1; rows.push({ name, fact: c }); }
    }
    const tally = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${n(v)}`).join(', ');
    return { rows, notes: [
      `The workspace (version ${w.version}, written by R ${w.writer}) holds one variable, "dat": a data frame of ${n(f.rows)} rows and ${f.names.length} columns (${f.names.join(', ')}). **It is not one row a species.** A row is one place of a species: a longitude and latitude, with the species' order, family and dormancy class repeated on it. ${n(bySpecies.size)} species; rows by class: ${tally(codes)}.`,
      `${several.length === 0 ? '**It does hold one class a species**: no species carries two classes on its rows' : `**It holds one class a species for all but ${n(several.length)}**, which carry two on their rows: ${several.join('; ')}. The draft shows both for those`}. Species by class: ${tally(perClass)}.${unknown ? ` ${n(unknown)} codes have no entry in the draft's table.` : ''} The four codes join the six classes of the literature into four: "PY(PD)" is physical dormancy with or without physiological, "M(P)D" morphological or morphophysiological. The file does not say which of the two a species has.`,
      `The columns DormancyBinary, ND, PD, MD and PY are the class again as 0 and 1. The coordinates are the paper's own occurrence points for its analysis (${n(lengthOf(at('decimallongitude')))} of them); nothing of them is read. The names are written "Genus_species" with no author.`
    ] };
  },
  line: (facts) => (facts.length ? `Seed dormancy class: ${facts.map((c) => `${DORMANCY[c] ?? c} (${c})`).join('; ')} (Rosbakh et al. 2023).` : null)
};

// ---- Held: the file is missing, is not the file wanted, or needs a reader the repo lacks ------------------------------

// ---- 4. Howard et al. 2019 -------------------------------------------------------------------------------------------

/**
 * The file's own column `geophyte_type` is a number with no legend in the file. The dataset's description on Dryad gives
 * it (bulb 0, corm 1, rhizome 2, tuber 3, non-geophyte 4; the downloads list of 16 December), and twelve plants whose
 * organ is not in doubt read so in the file (17 December: tulip, daffodil and onion 0; crocus, gladiolus and taro 1; ginger
 * and bearded iris 2; lords-and-ladies and the greater yam 3; annual meadow grass 4). The dataset's own README is not here yet.
 */
export const ORGAN: Record<string, string> = { '0': 'bulb', '1': 'corm', '2': 'rhizome', '3': 'tuber', '4': 'none' };
/**
 * The monocot families, by APG IV's 77 and the three Kew keeps apart from them (Taccaceae, Thismiaceae, Afrothismiaceae):
 * the source samples monocots only, so a page of another family was not asked. The count checks the list against the
 * file: a matched page outside it is reported.
 */
export const MONOCOT_FAMILIES: ReadonlySet<string> = new Set(('Acoraceae Alismataceae Aponogetonaceae Araceae Butomaceae Cymodoceaceae Hydrocharitaceae Juncaginaceae Maundiaceae Posidoniaceae Potamogetonaceae Ruppiaceae Scheuchzeriaceae Tofieldiaceae Zosteraceae ' +
  'Petrosaviaceae Burmanniaceae Dioscoreaceae Nartheciaceae Taccaceae Thismiaceae Afrothismiaceae Cyclanthaceae Pandanaceae Stemonaceae Triuridaceae Velloziaceae ' +
  'Alstroemeriaceae Campynemataceae Colchicaceae Corsiaceae Liliaceae Melanthiaceae Petermanniaceae Philesiaceae Ripogonaceae Smilacaceae ' +
  'Amaryllidaceae Asparagaceae Asphodelaceae Asteliaceae Blandfordiaceae Boryaceae Doryanthaceae Hypoxidaceae Iridaceae Ixioliriaceae Lanariaceae Orchidaceae Tecophilaeaceae Xeronemataceae ' +
  'Arecaceae Dasypogonaceae Commelinaceae Haemodoraceae Hanguanaceae Philydraceae Pontederiaceae Cannaceae Costaceae Heliconiaceae Lowiaceae Marantaceae Musaceae Strelitziaceae Zingiberaceae ' +
  'Bromeliaceae Cyperaceae Ecdeiocoleaceae Eriocaulaceae Flagellariaceae Joinvilleaceae Juncaceae Mayacaceae Poaceae Rapateaceae Restionaceae Thurniaceae Typhaceae Xyridaceae').split(' '));

const howard: Source = {
  n: 4, id: 'howard-geophytes', folder: '04-howard-geophytes', wave: 1, set: 'open',
  title: 'Howard et al. 2019, storage organs of monocots',
  credit: 'Howard et al. 2019',
  version: 'Dryad doi:10.5061/dryad.jn67k8n, version 1 (published 21 August 2019), the one file mean_monocot_climate_data.csv; the paper is Howard, Folk, Beaulieu & Cellinese 2019, American Journal of Botany',
  licence: 'CC0 1.0 (the Dryad record)',
  licenceRead: READ,
  files: [{ file: 'mean_monocot_climate_data.csv', bytes: 606047, sha256: '503083e40e76c92798bee967608bc21171dcc123ad88c893fee4d97cc9f648af' }],
  scope: { words: 'monocots only: pages of another family', has: (e) => !!e.family && MONOCOT_FAMILIES.has(e.family) },
  read(dir) {
    const t = parseDelimited(readText(join(dir, 'mean_monocot_climate_data.csv')));
    const h = t[0], iS = col(h, 'species'), iG = col(h, 'geophyte_type');
    const rows: Row[] = [];
    const codes: Record<string, number> = {};
    let odd = 0;
    for (const r of t.slice(1)) {
      if (!r[iS]) continue;
      const c = (r[iG] ?? '').trim();
      codes[c] = (codes[c] ?? 0) + 1;
      if (!ORGAN[c] || !/^[A-Z][a-z-]+_[a-z-]+$/.test(r[iS])) { odd++; continue; }
      rows.push({ name: r[iS].replace('_', ' '), fact: ORGAN[c] });
    }
    return { rows, notes: [`mean_monocot_climate_data.csv: ${n(t.length - 1)} species, each once, written "Genus_species" with no author; the column geophyte_type: ${Object.entries(codes).sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => `${k} (${ORGAN[k] ?? 'no word'}) ${n(v)}`).join(', ')}; ${n(odd)} rows left out for a code with no word or a name not of that form. The other nine columns are the species' mean climate (WorldClim's bio1 and eight more), which the count does not read.`] };
  },
  // "None" is the source's code for a monocot that is no geophyte: the draft draws the line for the four organs.
  line: (facts) => { const f = facts.filter((x) => x !== 'none'); return f.length ? `Storage organ: ${list(f)} (Howard et al. 2019).` : null; },
  after: ({ count, site }) => {
    const by: Record<string, number> = {}, outside: string[] = [];
    for (const [key, v] of count.lines) { for (const f of v.facts) by[f] = (by[f] ?? 0) + 1; const e = site.byKey.get(key)!; if (!e.family || !MONOCOT_FAMILIES.has(e.family)) outside.push(`${e.name} (${e.family ?? 'no family'})`); }
    const none = [...count.lines.values()].filter((v) => v.facts.length === 1 && v.facts[0] === 'none').length;
    return [
      `By organ, of the ${n(count.pages.matched)} pages matched: ${['bulb', 'corm', 'rhizome', 'tuber', 'none'].map((o) => `${o} ${n(by[o] ?? 0)}`).join(', ')}. ${n(none)} pages read "none" alone: left without a line, as Taseski's "free-standing" is, ${n(count.pages.matched - none)} pages would carry one.`,
      outside.length ? `Matched pages of a family outside the monocot list (the list or the match is wrong for these): ${outside.slice(0, 20).join('; ')}${outside.length > 20 ? ` and ${n(outside.length - 20)} more` : ''}.` : 'Every matched page is of a family in the monocot list.'
    ];
  }
};

// ---- 5. Taylor et al., vascular epiphytes -----------------------------------------------------------------------------

const taylor: Source = {
  n: 5, id: 'taylor-epiphytes', folder: '05-taylor-epiphytes', wave: 1, set: 'open',
  title: 'Taylor et al., vascular epiphyte distributions',
  credit: 'Taylor et al.',
  version: 'Dryad doi:10.5061/dryad.kwh70rz46, version 4 (published 4 June 2022), the one workbook Supplementary_GEB.xlsx (sheets "seeds" and "ferns"); the year of the paper the credit should carry is not read at source',
  licence: 'CC0 1.0 (the Dryad record)',
  licenceRead: READ,
  files: [{ file: 'Supplementary_GEB.xlsx', bytes: 1791463, sha256: '72a65db7963b1ef4875bcbdae730671b6ebd64baec772c37dea63b03313976f4' }],
  read(dir) {
    const wb = readWorkbook(readFileSync(join(dir, 'Supplementary_GEB.xlsx')));
    const rows: Row[] = [];
    const per: string[] = [];
    const all = new Map<string, Set<string>>();
    for (const sheet of ['seeds', 'ferns']) {
      const t = wb.get(sheet);
      if (!t) throw new Error(`taylor: the workbook holds no sheet "${sheet}"`);
      const h = t[0].map((x) => x.trim()), iS = col(h, 'species_full'), iL = col(h, 'link_ID');
      const here = new Set<string>();
      for (const r of t.slice(1)) { const sp = (r[iS] ?? '').trim(); if (!sp) continue; here.add(sp); let c = all.get(sp); if (!c) all.set(sp, (c = new Set())); c.add((r[iL] ?? '').trim()); }
      per.push(`"${sheet}" ${n(t.length - 1)} rows, ${n(here.size)} species`);
    }
    for (const sp of all.keys()) rows.push({ name: sp, fact: 'epiphyte' });
    const one = [...all.values()].filter((c) => c.size === 1).length;
    return { rows, notes: [`Supplementary_GEB.xlsx: a row is a species in a botanical country (Kew's level-3 area, by its code), with no author: ${per.join('; ')}; ${n(all.size)} species in the two together (the dataset's abstract says 27,850), ${n(one)} of them in one country only. The sheet "meta" describes the columns; the dataset's own README is not here yet. Two more sheets count epiphytes by country and are not read.`] };
  },
  line: (facts) => (facts.length ? 'Growth form: epiphyte (Taylor et al.).' : null)
};

export const SOURCES: readonly Source[] = [
  gypsum,
  howard, taylor,
  taseski, brasil,
  rosbakh,
  grinUses, grinNames, glonaf, griis, eive
];
