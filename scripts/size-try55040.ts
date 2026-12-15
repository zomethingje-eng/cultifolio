/**
 * TRY request 55040, the trial (SIZE-3's round 107; repo round 262). Nothing here is shown on a page. Reads the extract
 * that scripts/size/try55040-extract.ts wrote, matches each row to a page, and writes A (a stated maximum) and B (the
 * tallest of five or more plants measured in the native range) beside round 255's table, with the six reports SIZE-3 asks
 * for. The rules are in scripts/size/try55040-lib.ts; the datasets' classes in scripts/size/try55040-datasets.ts.
 *
 * Matching (rule 3; SIZE.md: an unsure match is no match, and is logged). TRY standardises its names to GBIF's backbone,
 * and the index holds each page's GBIF key, so a row goes through that: `AccSpeciesName` to the backbone's species usages
 * of those words (a synonym to its accepted usage), then to the one page that holds the key. Two pages, or none, is no
 * match. The contributor's own name (`SpeciesName`) must lead to the same page: a hybrid, a variety or a subspecies does
 * not stand for its species (TRY files "Abelia × grandiflora" under Abelia chinensis), and a name TRY moved to another
 * species, or that GBIF does not hold, is no match. A row whose own name differs and leads to the same page is a match
 * through a synonym, listed for the owner.
 *
 *   npx tsx scripts/size-try55040.ts --extract bulk/size/try55040 --bulk bulk --index static/s/v3/index.json --out bulk/size/try55040
 */
import { readFileSync, writeFileSync, createReadStream, existsSync, mkdirSync } from 'node:fs';
import { gunzipSync, createGunzip } from 'node:zlib';
import { createInterface } from 'node:readline';
import { regionTester, SHAPES_FILE, type ShapesFile } from '../src/lib/dossier/tdwg-shapes';
import { statedKind, notMeasuredPlant, tallestOf, statedRange, regionHolds, binomial, TRAIT_VEGETATIVE, B_MIN_PLANTS, type Plant, type DatasetClass } from './size/try55040-lib';
import { DATASET_CLASS } from './size/try55040-datasets';
import { unitSlips, disagreements, synonymRule, type SizeRow, type SizePair } from './size/size-lib';
import { kewLoader } from './select-species-lib';

const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const EXTRACT = arg('--extract') ?? 'bulk/size/try55040', BULK = arg('--bulk') ?? 'bulk', INDEX = arg('--index') ?? 'static/s/v3/index.json', OUT = arg('--out') ?? EXTRACT;
const STATEMENTS = arg('--statements') ?? 'bulk/size/size-statements.tsv';
const BACKBONE = `${BULK}/backbone/simple.txt.gz`;

type Entry = { key: string; gbif?: number; name: string; grown?: number; family?: string };
type H = { trait: string; datasetId: string; dataset: string; speciesName: string; accName: string; obsId: string; dataName: string; valueKind: string; stdValue: string; ref: number; lat: string; lon: string; exposition: string; maturity: string };
type How = 'strict' | 'synonym' | 'name';
type Match = { page: Entry; how: How; via?: string } | { page: null; why: string };

const tsvRows = (text: string) => { const l = text.split('\n').filter((x) => x !== ''); const h = l[0].split('\t'); return l.slice(1).map((x) => { const c = x.split('\t'); return Object.fromEntries(h.map((k, i) => [k, c[i] ?? ''])); }); };

async function backboneUsages(wanted: Set<string>): Promise<Map<string, Array<{ key: number; syn: boolean; accepted: number }>>> {
  // The simple export's columns (scripts/backbone-load.ts): id 0, parent 1, is_synonym 3, rank 5, kingdom 10, canonical 19.
  const out = new Map<string, Array<{ key: number; syn: boolean; accepted: number }>>();
  const rl = createInterface({ input: createReadStream(BACKBONE).pipe(createGunzip()), crlfDelay: Infinity });
  for await (const line of rl) {
    const c = line.split('\t');
    if (c[10] !== '6' || c[5] !== 'SPECIES' || !wanted.has(c[19])) continue;
    const key = Number(c[0]), syn = c[3] === 't', parent = Number(c[1]);
    const l = out.get(c[19]) ?? [];
    l.push({ key, syn, accepted: syn && parent > 0 ? parent : key });
    out.set(c[19], l);
  }
  return out;
}

async function main() {
  const read = new Date().toISOString().slice(0, 10);
  const index = JSON.parse(readFileSync(INDEX, 'utf8')) as Entry[];
  const byGbif = new Map<number, Entry[]>();
  for (const e of index) if (e.gbif) byGbif.set(e.gbif, [...(byGbif.get(e.gbif) ?? []), e]);
  const byName = new Map(index.map((e) => [e.name, e] as const));
  const hs = tsvRows(gunzipSync(readFileSync(`${EXTRACT}/heights.tsv.gz`)).toString('utf8')).map((r) => ({ trait: r.trait, datasetId: r.dataset_id, dataset: r.dataset, speciesName: r.species_name, accName: r.acc_species_name, obsId: r.observation_id, dataName: r.data_name, valueKind: r.value_kind, stdValue: r.std_value, ref: Number(r.ref), lat: r.lat, lon: r.lon, exposition: r.exposition, maturity: r.maturity })) as H[];
  const refs = new Map(tsvRows(readFileSync(`${EXTRACT}/references.tsv`, 'utf8')).map((r) => [Number(r.ref), r.reference] as const));
  console.log(`size-try55040: ${hs.length} height rows from ${EXTRACT}; the index, ${index.length} species`);
  // The backbone's species usages of every name the rows carry.
  const own = new Map<string, ReturnType<typeof binomial>>();
  const wanted = new Set<string>();
  for (const h of hs) { wanted.add(h.accName); if (!own.has(h.speciesName)) { const b = binomial(h.speciesName); own.set(h.speciesName, b); if ('name' in b) wanted.add(b.name); } }
  const usages = await backboneUsages(wanted);
  console.log(`  GBIF backbone: ${usages.size} of ${wanted.size} names held at species rank`);
  const pageOf = (name: string): Match => {
    const us = usages.get(name);
    if (!us?.length) return { page: null, why: 'not a species of GBIF\'s backbone (2023-08-28)' };
    // An accepted usage of the words is the name; a synonym usage is read only where GBIF accepts none (a homonym held as
    // another species' synonym is not that species: "Acer rubrum" is also a synonym of Acer saccharinum).
    const acc = us.filter((u) => !u.syn);
    const keys = new Set(acc.length ? acc.map((u) => u.key) : us.map((u) => u.accepted));
    const pages = new Map<string, Entry>();
    for (const k of keys) for (const e of byGbif.get(k) ?? []) pages.set(e.key, e);
    if (pages.size === 0) {
      // No page holds the key: a page whose name, Kew's accepted one, is the same words GBIF accepts is that plant (two
      // authorities agree on the name); marked "name" for the owner.
      const e = acc.length === 1 ? byName.get(name) : undefined;
      return e ? { page: e, how: 'name', via: `${name}: GBIF's accepted key ${acc[0].key}, the page's ${e.gbif ?? 'none'}` } : { page: null, why: 'no page holds its GBIF key' };
    }
    if (pages.size > 1) return { page: null, why: `two pages or more hold its GBIF keys (${[...pages.values()].map((e) => e.name).join('; ')})` };
    const page = [...pages.values()][0];
    return acc.length ? { page, how: 'strict' } : { page, how: 'synonym', via: `${name} (GBIF: a synonym, accepted as key ${page.gbif})` };
  };
  // Kew's names, for the owner's synonym rule (round 264): a match through a synonym is taken only where Kew holds the
  // name as the page's own, homotypic, or a spelling.
  const kl = kewLoader();
  { const rl = createInterface({ input: createReadStream(`${BULK}/wcvp_names.csv`, { encoding: 'utf8' }), crlfDelay: Infinity }); for await (const l of rl) kl.add(l); }
  const kew = kl.kew;
  console.log(`  Kew's names: ${kew.rows.size} rows read from ${BULK}/wcvp_names.csv`);
  /** The spellings Kew does not list that the rule took (name as written, the page), for the owner to read. */
const spellings: string[] = [];
const synonymsChecked = { taken: 0, same: 0, homotypic: 0, spelling: 0, heterotypic: 0, spellingOffList: 0, unknown: 0 };
  const memo = new Map<string, Match>();
  const match = (h: H): Match => {
    const k = `${h.speciesName}\u0001${h.accName}`;
    const had = memo.get(k);
    if (had) return had;
    let m: Match;
    const b = own.get(h.speciesName)!;
    const acc = pageOf(h.accName);
    if ('refused' in b) m = { page: null, why: `the contributor's name: ${b.refused}` };
    else if (acc.page === null) m = acc;
    else if (b.name === h.accName) m = acc;
    else {
      const o = pageOf(b.name);
      if (o.page === null) m = { page: null, why: `TRY moved "${b.name}" to ${h.accName}; "${b.name}" itself: ${o.why}` };
      else if (o.page.key !== acc.page.key) m = { page: null, why: `TRY moved "${b.name}" to ${h.accName}, but "${b.name}" is ${o.page.name}'s here` };
      else m = { page: acc.page, how: 'synonym', via: `${b.name}, as the contributor wrote it, filed by TRY under ${h.accName}${acc.how === 'synonym' ? `; ${acc.via}` : ''}` };
    }
    if (m.page !== null && m.how === 'synonym') {
      // Every name the match passed through: the contributor's (where TRY moved it) and TRY's own (where GBIF holds it as a synonym).
      const through = [...new Set([...('name' in b && b.name !== h.accName ? [b.name] : []), ...(acc.page !== null && acc.how === 'synonym' ? [h.accName] : [])])];
      const pageId = /^k\d+$/.test(m.page.key) ? m.page.key.slice(1) : null;
      const verdicts = through.map((n) => synonymRule(kew, n, pageId));
      const no = verdicts.find((v) => !v.take);
      if (no && !no.take) { m = { page: null, why: no.why }; if (no.why.startsWith('heterotypic')) synonymsChecked.heterotypic++; else if (no.why.startsWith('a spelling Kew does not list')) synonymsChecked.spellingOffList++; else synonymsChecked.unknown++; }
      else { synonymsChecked.taken++; verdicts.forEach((v, i) => { if (v.take) { synonymsChecked[v.kind]++; if (v.kind === 'spelling') spellings.push(`${through[i]}\t${m.page!.name}`); } }); }
    }
    memo.set(k, m);
    return m;
  };
  // Kew's native places of the matched pages (level-3 areas and level-2 regions; not introduced, not doubtful).
  const kewIds = new Set<string>();
  const matched: Array<{ h: H; page: Entry; how: How; via?: string }> = [];
  const refused = new Map<string, { why: string; rows: number }>();
  for (const h of hs) {
    if (h.trait !== TRAIT_VEGETATIVE) continue;
    const m = match(h);
    if (m.page === null) { const k = `${h.speciesName}\t${h.accName}`; const r = refused.get(k) ?? { why: m.why, rows: 0 }; r.rows++; refused.set(k, r); continue; }
    matched.push({ h, page: m.page, how: m.how, via: m.via });
    if (/^k\d+$/.test(m.page.key)) kewIds.add(m.page.key.slice(1));
  }
  const native = new Map<string, { areas: Set<string>; regions: Set<string> }>();
  {
    let head: Record<string, number> | null = null;
    const rl = createInterface({ input: createReadStream(`${BULK}/wcvp_distribution.csv`, { encoding: 'utf8' }), crlfDelay: Infinity });
    for await (const l of rl) {
      const c = l.split('|');
      if (!head) { head = Object.fromEntries(c.map((k, i) => [k, i])); continue; }
      const id = c[head.plant_name_id];
      if (!kewIds.has(id) || c[head.introduced] !== '0' || c[head.location_doubtful] !== '0') continue;
      const n = native.get(`k${id}`) ?? { areas: new Set(), regions: new Set() };
      n.areas.add(c[head.area_code_l3]); n.regions.add(c[head.region_code_l2]);
      native.set(`k${id}`, n);
    }
  }
  if (!existsSync(SHAPES_FILE)) throw new Error(`no ${SHAPES_FILE}`);
  const tester = regionTester(JSON.parse(readFileSync(SHAPES_FILE, 'utf8')) as ShapesFile);
  // A: the stated maxima, by page and dataset; B: the plants, by page.
  const aGroups = new Map<string, { page: Entry; datasetId: string; dataset: string; rows: H[]; how: How; via?: string }>();
  const bPlants = new Map<string, { page: Entry; plants: Plant[]; how: How; via?: string }>();
  const bOut: Record<string, number> = {};
  const aDatasets = new Map<string, { dataset: string; rows: number; species: Set<string>; kinds: Map<string, number>; names: Map<string, number>; refs: Set<number> }>();
  for (const x of matched) {
    const k = statedKind(x.h);
    if (k === 'max' || k === 'min') {
      const g = `${x.page.key}\u0001${x.h.datasetId}`;
      const a = aGroups.get(g) ?? { page: x.page, datasetId: x.h.datasetId, dataset: x.h.dataset, rows: [], how: x.how, via: x.via };
      a.rows.push(x.h); if (x.how === 'synonym') { a.how = 'synonym'; a.via = x.via; }
      aGroups.set(g, a);
      const d = aDatasets.get(x.h.datasetId) ?? { dataset: x.h.dataset, rows: 0, species: new Set(), kinds: new Map(), names: new Map(), refs: new Set() };
      d.rows++; d.species.add(x.page.key); d.refs.add(x.h.ref);
      d.kinds.set(x.h.valueKind || '(none)', (d.kinds.get(x.h.valueKind || '(none)') ?? 0) + 1);
      d.names.set(x.h.dataName, (d.names.get(x.h.dataName) ?? 0) + 1);
      aDatasets.set(x.h.datasetId, d);
      continue;
    }
    const why = notMeasuredPlant(x.h, x.h);
    if (why) { if (k === 'single') bOut[why] = (bOut[why] ?? 0) + 1; continue; }
    const b = bPlants.get(x.page.key) ?? { page: x.page, plants: [], how: x.how, via: x.via };
    b.plants.push({ value: x.h.stdValue, datasetId: x.h.datasetId, dataset: x.h.dataset, reference: refs.get(x.h.ref) ?? '', lat: Number(x.h.lat), lon: Number(x.h.lon) });
    if (x.how === 'synonym') { b.how = 'synonym'; b.via = x.via; }
    bPlants.set(x.page.key, b);
  }
  // A's rows: a dataset of a class, a species native to its region.
  type ARow = { key: string; page: string; datasetId: string; dataset: string; what: string; min?: string; max: string; maxima: number; reference: string; how: string; via?: string };
  const aRows: ARow[] = [];
  const aNot: Record<string, number> = {};
  for (const a of aGroups.values()) {
    const cls: DatasetClass | undefined = DATASET_CLASS.get(a.datasetId);
    if (!cls || cls.kind === 'not used') { aNot[cls ? `not used: ${a.dataset}` : `not classed: ${a.dataset}`] = (aNot[cls ? `not used: ${a.dataset}` : `not classed: ${a.dataset}`] ?? 0) + 1; continue; }
    if (!regionHolds(cls, native.get(a.page.key))) { aNot[`not native to ${cls.of}: ${a.dataset}`] = (aNot[`not native to ${cls.of}: ${a.dataset}`] ?? 0) + 1; continue; }
    const r = statedRange(a.rows);
    if (!r) { aNot[`a minimum only: ${a.dataset}`] = (aNot[`a minimum only: ${a.dataset}`] ?? 0) + 1; continue; }
    const refIds = [...new Set(a.rows.map((h) => h.ref))];
    aRows.push({ key: a.page.key, page: a.page.name, datasetId: a.datasetId, dataset: a.dataset, what: r.what, min: r.min, max: r.max, maxima: r.maxima, reference: refIds.map((i) => refs.get(i) ?? '').join(' | '), how: a.how, via: a.via });
  }
  // B's rows: the tallest of five or more inside the native range.
  type BRow = { key: string; page: string; value: string; plants: number; datasets: number; datasetId: string; dataset: string; reference: string; how: string; via?: string };
  const bRows: BRow[] = [];
  const outsideBy = new Map<string, number>();
  let bUnder5 = 0, bNoRange = 0;
  const dsName = new Map<string, string>();
  for (const b of bPlants.values()) {
    for (const p of b.plants) dsName.set(p.datasetId, p.dataset);
    const n = native.get(b.page.key);
    const codes = n ? [...n.areas] : [];
    if (!codes.length) { bNoRange++; continue; }
    const { row, outside } = tallestOf(b.plants, (lat, lon) => tester.admit(lat, lon, codes, null, null) !== null);
    for (const [d, c] of outside) outsideBy.set(d, (outsideBy.get(d) ?? 0) + c);
    if (!row) { bUnder5++; continue; }
    bRows.push({ key: b.page.key, page: b.page.name, ...row, how: b.how, via: b.via });
  }
  // The global file's rows (round 255's table, source "try"), for the floor and checks 4 and 5.
  const statements = existsSync(STATEMENTS) ? tsvRows(readFileSync(STATEMENTS, 'utf8')) : [];
  const globalMean = new Map(statements.filter((r) => r.source === 'try').map((r) => [r.key, r] as const));
  const keysA = new Set(aRows.map((r) => r.key)), keysB1 = new Set([...bPlants.values()].filter((b) => b.plants.length >= 1).map((b) => b.page.key)), keysB5 = new Set(bRows.map((r) => r.key));
  const keysAny = new Set(matched.map((x) => x.page.key));
  const notGlobal = (s: Set<string>) => [...s].filter((k) => !globalMean.has(k)).length;
  // The rough floor, as SIZE-3 counted it: AccSpeciesName equal to an index name.
  const rough = new Set<string>();
  for (const h of hs) if (h.trait === TRAIT_VEGETATIVE && byName.has(h.accName)) rough.add(byName.get(h.accName)!.key);
  const grown = index.filter((e) => e.grown != null).sort((a, b) => (b.grown ?? 0) - (a.grown ?? 0) || (a.name < b.name ? -1 : 1));
  const rank = new Map(grown.map((e, i) => [e.key, i] as const));
  const top300 = new Set(grown.slice(0, 300).map((e) => e.key));
  const byRank = <T extends { key: string; page: string }>(l: T[]) => l.sort((x, y) => (rank.get(x.key) ?? 1e9) - (rank.get(y.key) ?? 1e9) || (x.page < y.page ? -1 : 1));
  // Check 4: A's maximum beside the global mean; every one below it. Check 5: B's tallest beside A's maximum.
  const aBest = new Map<string, ARow>();
  for (const r of aRows) { const had = aBest.get(r.key); if (!had || Number(r.max) > Number(had.max)) aBest.set(r.key, r); }
  const withBoth = byRank([...aBest.values()].filter((r) => globalMean.has(r.key)));
  const check4 = withBoth.slice(0, 50).map((r) => ({ key: r.key, page: r.page, max: r.max, dataset: r.dataset, mean: globalMean.get(r.key)!.value }));
  const below = byRank(aRows.filter((r) => globalMean.has(r.key) && Number(r.max) < Number(globalMean.get(r.key)!.value))).map((r) => ({ key: r.key, page: r.page, max: r.max, dataset: r.dataset, mean: globalMean.get(r.key)!.value }));
  const bA = byRank(bRows.filter((r) => aBest.has(r.key)));
  const check5 = bA.slice(0, 50).map((r) => ({ key: r.key, page: r.page, tallest: r.value, plants: r.plants, max: aBest.get(r.key)!.max, maxDataset: aBest.get(r.key)!.dataset }));
  const taller = bA.filter((r) => Number(r.value) > 1.5 * Number(aBest.get(r.key)!.max)).map((r) => ({ key: r.key, page: r.page, tallest: r.value, plants: r.plants, dataset: r.dataset, max: aBest.get(r.key)!.max, maxDataset: aBest.get(r.key)!.dataset }));
  // Round 105's two checks, on the same table: every species' rows of all sources together.
  const asSize = (r: { key: string; page: string }, what: SizeRow['what'], value: string, source: string): SizeRow => ({ key: r.key, page: r.page, source: source as never, kind: 'number', value, unit: 'm', what, reference: '', asGiven: '', how: 'strict', read });
  const all = new Map<string, SizeRow[]>();
  const put = (r: SizeRow) => all.set(r.key, [...(all.get(r.key) ?? []), r]);
  for (const r of statements) put({ key: r.key, page: r.page, source: r.source as never, kind: r.kind as SizeRow['kind'], value: r.value, unit: r.unit, max: r.max || undefined, min: r.min || undefined, what: r.what as SizeRow['what'], reference: '', asGiven: '', how: 'strict', read });
  for (const r of aRows) put({ ...asSize(r, r.min ? 'minimum and maximum' : 'maximum', r.max, `TRY 55040 A (${r.dataset})`), max: r.max, min: r.min });
  for (const r of bRows) put(asSize(r, 'maximum', r.value, `TRY 55040 B (tallest of ${r.plants})`));
  const withNew = [...all.values()].filter((l) => l.some((r) => String(r.source).startsWith('TRY 55040')));
  const slips = withNew.flatMap(unitSlips).filter((p) => String(p.a.source).startsWith('TRY 55040') || String(p.b.source).startsWith('TRY 55040'));
  const dis = withNew.flatMap(disagreements).filter((p) => String(p.a.source).startsWith('TRY 55040') || String(p.b.source).startsWith('TRY 55040'));
  const side = (r: SizeRow) => `${r.source} ${r.what}: ${r.min ? `${r.min} to ` : ''}${r.max ?? r.value} ${r.unit}`;
  const pairLines = (l: SizePair[]) => ['key\tpage\tone\tother\tratio\twhy', ...byRank(l).map((p) => `${p.key}\t${p.page}\t${side(p.a)}\t${side(p.b)}\t${p.ratio.toFixed(2)}\t${p.why}`)].join('\n') + '\n';
  // Written.
  const cell = (s: string | number | undefined) => String(s ?? '').replace(/[\t\r\n]+/g, ' ');
  const tsv = (head: string[], rows: Array<Array<string | number | undefined>>) => [head.join('\t'), ...rows.map((r) => r.map(cell).join('\t'))].join('\n') + '\n';
  const version = 'TRY 7.0, request 55040, released 12 December 2026';
  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/a-stated.tsv`, tsv(['key', 'page', 'source', 'what', 'min', 'max', 'unit', 'maxima_stated', 'dataset_id', 'dataset', 'reference', 'how', 'via', 'version', 'licence', 'read'], byRank(aRows).map((r) => [r.key, r.page, 'try55040-a', r.what, r.min, r.max, 'm', r.maxima, r.datasetId, r.dataset, r.reference, r.how, r.via, version, 'CC BY', read])));
  writeFileSync(`${OUT}/b-measured.tsv`, tsv(['key', 'page', 'source', 'what', 'value', 'unit', 'plants', 'datasets', 'dataset_id', 'dataset', 'reference', 'how', 'via', 'version', 'licence', 'read'], byRank(bRows).map((r) => [r.key, r.page, 'try55040-b', 'tallest measured', r.value, 'm', r.plants, r.datasets, r.datasetId, r.dataset, r.reference, r.how, r.via, version, 'CC BY', read])));
  writeFileSync(`${OUT}/refused.tsv`, tsv(['species_name', 'acc_species_name', 'rows', 'why'], [...refused.entries()].sort((a, b) => b[1].rows - a[1].rows).map(([k, v]) => [...k.split('\t'), v.rows, v.why])));
  writeFileSync(`${OUT}/a-datasets.tsv`, tsv(['dataset_id', 'dataset', 'rows', 'species', 'class', 'of', 'value_kinds', 'data_names', 'references'], [...aDatasets.entries()].sort((a, b) => b[1].species.size - a[1].species.size).map(([id, d]) => { const c = DATASET_CLASS.get(id); return [id, d.dataset, d.rows, d.species.size, c?.kind ?? 'not classed', c?.of ?? '', [...d.kinds].map(([k, n]) => `${k} ${n}`).join('; '), [...d.names].map(([k, n]) => `${k} ${n}`).join('; '), [...d.refs].slice(0, 3).map((i) => refs.get(i)).join(' | ') + (d.refs.size > 3 ? ` | (and ${d.refs.size - 3} more)` : '')]; })));
  writeFileSync(`${OUT}/unit-slips.tsv`, pairLines(slips));
  writeFileSync(`${OUT}/disagreements.tsv`, pairLines(dis));
  const refusedWhy: Record<string, number> = {};
  for (const v of refused.values()) { const w = v.why.replace(/"[^"]*"/g, '"…"').replace(/ to [A-Z][a-z-]+ [a-z-]+/, ' to …').replace(/is [A-Z][a-z-]+ [a-z-]+'s/, "is …'s").replace(/\(.*\)/, '(…)').replace(/key \d+/, 'key N'); refusedWhy[w] = (refusedWhy[w] ?? 0) + v.rows; }
  const trial = {
    read, version,
    floor: {
      roughAny: rough.size, roughAnyNotGlobal: notGlobal(rough),
      any: keysAny.size, anyNotGlobal: notGlobal(keysAny),
      a: keysA.size, aNotGlobal: notGlobal(keysA),
      b1: keysB1.size, b1NotGlobal: notGlobal(keysB1),
      b5: keysB5.size, b5NotGlobal: notGlobal(keysB5),
      aOrB5: new Set([...keysA, ...keysB5]).size, aOrB5NotGlobal: notGlobal(new Set([...keysA, ...keysB5])),
      globalNotHere: [...globalMean.keys()].filter((k) => !keysAny.has(k)).length
    },
    rowsMatched: matched.length, rowsRefused: [...refused.values()].reduce((s, v) => s + v.rows, 0), refusedWhy,
    aNotTaken: aNot, bNotPlants: bOut, bUnder5, bNoRange,
    synonyms300: [...byRank(aRows.filter((r) => r.how !== 'strict' && top300.has(r.key))).map((r) => ({ kind: 'A', key: r.key, page: r.page, dataset: r.dataset, via: r.via })), ...byRank(bRows.filter((r) => r.how !== 'strict' && top300.has(r.key))).map((r) => ({ kind: 'B', key: r.key, page: r.page, dataset: r.dataset, via: r.via }))],
    check4, below, check5, taller,
    outsideByDataset: [...outsideBy.entries()].sort((a, b) => b[1] - a[1]).map(([d, n]) => ({ datasetId: d, dataset: dsName.get(d), plants: n })),
    slips: slips.length, disagreements: dis.length, maxBelowMean: dis.filter((p) => p.why === 'a maximum below a mean').length,
    top300: { a: [...keysA].filter((k) => top300.has(k)).length, b5: [...keysB5].filter((k) => top300.has(k)).length }
  };
  writeFileSync(`${OUT}/trial.json`, JSON.stringify(trial, null, 1) + '\n');
  console.log(`size-try55040: ${matched.length} rows matched, ${trial.rowsRefused} not; A ${aRows.length} rows for ${keysA.size} species, B ${bRows.length} species (${B_MIN_PLANTS}+ plants); floor ${JSON.stringify(trial.floor)}`);
  console.log(`  check 4: ${below.length} A maxima below the global mean; check 5: ${taller.length} B plants over half again A's maximum; ${slips.length} unit slips, ${dis.length} disagreements → ${OUT}`);
  writeFileSync(`${OUT}/spellings-taken.tsv`, ['as written\tthe page', ...spellings].join('\n') + '\n');
  console.log(`  synonyms (the owner's rule, round 264), by name pair: ${synonymsChecked.taken} taken (${synonymsChecked.same} Kew's own name, ${synonymsChecked.homotypic} homotypic or a spelling Kew lists, ${synonymsChecked.spelling} a spelling Kew does not list, on the owner's list), ${synonymsChecked.heterotypic} heterotypic left out, ${synonymsChecked.spellingOffList} spellings within two letters not on the owner's list left out (refused.tsv), ${synonymsChecked.unknown} that Kew cannot place left out`);
}

main().catch((e) => { console.error(e); process.exit(1); });
