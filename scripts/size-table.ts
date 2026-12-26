/**
 * Size in habitat, the table and its trial (round 255; the owner's size hand-off of 11 December 2026, its round 90).
 * Reads the four sources, matches each name to the reference's pages through Kew's names (scripts/size/size-lib.ts says
 * the rules), keeps a regional source to its natives, and writes:
 *
 *   <out>/size-statements.tsv   one row a species and source (`TABLE_HEAD`)
 *   <out>/size-refused.tsv      every name not matched or not kept, with the reason, and every figure the Corrections
 *                               record withholds (round 264: corrections/corrections.json, `done: "withheld"`)
 *   <out>/size-trial.md         the trial: counts per source, the synonym matches of the most grown 300, the spot check
 *
 * Nothing on a page changes. Asks nothing of the internet.
 *
 *   npx tsx scripts/size-table.ts --data "<size-handoff>\data" --austraits bulk/size/austraits-7.0.0.zip --bulk bulk \
 *     --index static/s/v3/index.json --out bulk/size [--corrections corrections/corrections.json]
 */
import { readFileSync, writeFileSync, mkdirSync, createReadStream, readdirSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { unzipSync, strFromU8 } from 'fflate';
import { kewLoader, type Kew } from './select-species-lib';
import { readWorkbook } from './size/xlsx';
import { NATIVE, nativeHere, matchName, applyWithheld, withheldOf, SOURCES, heightSentence, ccByMarked, sentences, splitAuthor, tableLine, TABLE_HEAD, unitSlips, disagreements, SYNONYM_LEFT_OUT, type SizeRow, type SourceId, type Native, type SizePair } from './size/size-lib';

const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const DATA = arg('--data'), AUS = arg('--austraits'), BULK = arg('--bulk') ?? 'bulk', INDEX = arg('--index') ?? 'static/s/v3/index.json', OUT = arg('--out') ?? 'bulk/size';
const CORRECTIONS = arg('--corrections') ?? 'corrections/corrections.json';
const today = new Date().toISOString().slice(0, 10);

type Entry = { key: string; slug: string; name: string; grown?: number; group?: string };
type Cand = { source: SourceId; name: string; author?: string | null; row: Omit<SizeRow, 'key' | 'page' | 'how' | 'via' | 'asGiven' | 'read' | 'source'>; extra?: Record<string, string> };
type Refusal = { source: SourceId; name: string; why: string };

const readZip = (path: string, member: string) => { const f = unzipSync(readFileSync(path), { filter: (x) => x.name === member }); if (!f[member]) throw new Error(`${path} holds no ${member}`); return f[member]; };
const csvSplit = (line: string): string[] => {
  const out: string[] = []; let cur = ''; let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true; else if (c === ',') { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur); return out;
};
const col = (head: string[], ...names: string[]) => { for (const n of names) { const i = head.indexOf(n); if (i >= 0) return i; } throw new Error(`no column ${names.join(' or ')} in: ${head.join(' | ')}`); };

async function lines(path: string, f: (l: string) => void) { const rl = createInterface({ input: createReadStream(path, { encoding: 'utf8' }), crlfDelay: Infinity }); for await (const l of rl) f(l); }

// ---- The sources ---------------------------------------------------------------------------------------------------

function readTry(): { cands: Cand[]; read: string } {
  const zip = `${DATA}/${readdirOf(DATA!).find((f) => /^Try.*_Dataset\.zip$/.test(f))}`;
  const wb = readWorkbook(readZip(zip, 'Dataset/Species_mean_traits.xlsx'));
  const [sheet, rows] = [...wb.entries()][0];
  const head = rows[0];
  const iName = col(head, 'Species name standardized against TPL', 'Species name standardised against TPL', 'Species');
  const iH = col(head, 'Plant height (m)');
  const iN = col(head, 'Plant height (n.o.)');
  const iRank = head.indexOf('Taxonomic level');
  const cands: Cand[] = [];
  for (const r of rows.slice(1)) {
    const h = r[iH]?.trim();
    if (!h || h === 'NA') continue;
    cands.push({ source: 'try', name: r[iName], extra: { rank: iRank >= 0 ? r[iRank] : '' }, row: { kind: 'number', value: h, unit: 'm', what: 'species mean', count: r[iN] ?? '', reference: '' } });
  }
  return { cands, read: `${zip}: Species_mean_traits.xlsx, sheet "${sheet}", ${rows.length - 1} rows, ${cands.length} with a height` };
}

function readCact(): { cands: Cand[]; forms: Array<{ name: string; form: string; binary: string }>; read: string } {
  const zip = `${DATA}/30940019.zip`;
  const text = strFromU8(readZip(zip, 'CactEcoDB_V1.csv')).split(/\r?\n/).filter(Boolean);
  const head = csvSplit(text[0]);
  const iS = col(head, 'species'), iH = col(head, 'max_height'), iF = col(head, 'growth_form_detailed'), iB = col(head, 'growth_form_binary');
  // Each species' source for each variable, and each shorthand's full reference.
  const src = sourcesOfCact(zip);
  const cands: Cand[] = [];
  const forms: Array<{ name: string; form: string; binary: string }> = [];
  for (const l of text.slice(1)) {
    const r = csvSplit(l);
    const name = r[iS].replace(/_/g, ' ');
    const h = r[iH];
    if (h && h !== 'NA' && h !== '#N/A') cands.push({ source: 'cactecodb', name, row: { kind: 'number', value: h, unit: 'cm', what: 'maximum', reference: src.of(r[iS], 'max_height') } });
    if (r[iF] && r[iF] !== 'NA') forms.push({ name, form: r[iF], binary: r[iB] });
  }
  return { cands, forms, read: `${zip}: CactEcoDB_V1.csv, ${text.length - 1} species, ${cands.length} with a height, ${forms.length} with a growth form; sources from ${src.read}` };
}

function sourcesOfCact(zip: string): { of: (species: string, variable: string) => string; read: string } {
  const look = readWorkbook(readZip(zip, 'CactEcoDB_full_references_lookup.xlsx'));
  const full = new Map<string, string>();
  for (const rows of look.values()) {
    const head = rows[0].map((x) => x.toLowerCase());
    const iK = head.findIndex((x) => /short/.test(x)), iR = head.findIndex((x) => /ref|citation|full/.test(x) && !/short/.test(x));
    if (iK < 0 || iR < 0) continue;
    for (const r of rows.slice(1)) if (r[iK]) full.set(r[iK].trim(), r[iR]?.trim() ?? '');
  }
  const wb = readWorkbook(readZip(zip, 'CactEcoDB_full_sources_shorthand.xlsx'));
  const by = new Map<string, string>();
  let sheets = 0;
  for (const [name, rows] of wb) {
    const head = rows[0]?.map((x) => x.toLowerCase()) ?? [];
    const iSp = head.findIndex((x) => /species/.test(x));
    const iV = head.findIndex((x) => /variable|trait/.test(x));
    const iSrc = head.findIndex((x) => /source|reference|shorthand/.test(x));
    if (iSp < 0 || iSrc < 0) continue;
    sheets++;
    for (const r of rows.slice(1)) {
      const v = iV >= 0 ? r[iV] : name;
      by.set(`${r[iSp]}\u0000${v}`, r[iSrc] ?? '');
    }
  }
  return {
    of: (sp, v) => { const s = (by.get(`${sp}\u0000${v}`) ?? by.get(`${sp.replace(/_/g, ' ')}\u0000${v}`) ?? '').trim(); return s ? (full.get(s) ? `${s}: ${full.get(s)}` : s) : ''; },
    read: `CactEcoDB_full_sources_shorthand.xlsx (${sheets} sheets read, ${by.size} species-variable rows) and CactEcoDB_full_references_lookup.xlsx (${full.size} shorthands)`
  };
}

async function readAusTraits(): Promise<{ cands: Cand[]; read: string; basis: Record<string, number> }> {
  // traits.csv is 339 MB: streamed from the zip with fflate's inflate, line by line.
  const { Unzip, UnzipInflate } = await import('fflate');
  const member = 'austraits-7.0.0/traits.csv';
  const byTaxon = new Map<string, Array<{ ds: string; obs: string; vt: string; v: string; unit: string; src: string }>>();
  const basis: Record<string, number> = {};
  let head: string[] | null = null, n = 0, kept = 0;
  let iT = 0, iTr = 0, iV = 0, iU = 0, iE = 0, iVT = 0, iBR = 0, iDS = 0, iObs = 0, iSrc = 0;
  let rest = '';
  const onLine = (l: string) => {
    if (!head) { head = csvSplit(l); iT = col(head, 'taxon_name'); iTr = col(head, 'trait_name'); iV = col(head, 'value'); iU = col(head, 'unit'); iE = col(head, 'entity_type'); iVT = col(head, 'value_type'); iBR = col(head, 'basis_of_record'); iDS = col(head, 'dataset_id'); iObs = col(head, 'observation_id'); iSrc = col(head, 'source_id'); return; }
    if (!l.includes(',plant_height,')) return;
    const r = csvSplit(l);
    if (r[iTr] !== 'plant_height') return;
    n++;
    const b = `${r[iE]} · ${r[iVT]} · ${r[iBR] || '(none)'}`;
    basis[b] = (basis[b] ?? 0) + 1;
    // A species' description: its minimum or maximum, from a specimen, a flora or the field; never a garden or a trial.
    if (r[iE] !== 'species' || (r[iVT] !== 'maximum' && r[iVT] !== 'minimum')) return;
    if (/captive|cultivat|experiment|glasshouse|lab/i.test(r[iBR])) return;
    kept++;
    const list = byTaxon.get(r[iT]) ?? [];
    list.push({ ds: r[iDS], obs: r[iObs], vt: r[iVT], v: r[iV], unit: r[iU], src: r[iSrc] });
    byTaxon.set(r[iT], list);
  };
  await new Promise<void>((resolve, reject) => {
    const uz = new Unzip((file) => {
      if (file.name !== member) return;
      const dec = new TextDecoder();
      file.ondata = (err, chunk, final) => {
        if (err) { reject(err); return; }
        const t = rest + dec.decode(chunk, { stream: !final });
        const parts = t.split(/\r?\n/);
        rest = final ? '' : parts.pop() ?? '';
        for (const p of parts) if (p) onLine(p);
        if (final) { if (rest) onLine(rest); resolve(); }
      };
      file.start();
    });
    uz.register(UnzipInflate);
    const s = createReadStream(AUS!);
    s.on('data', (c) => uz.push(c as Uint8Array));
    s.on('end', () => uz.push(new Uint8Array(0), true));
    s.on('error', reject);
  });
  // Item 7: the largest maximum the source states; with the minimum of the same source row (dataset and observation)
  // where it has one. The record says how many maxima and datasets it was the largest of.
  const cands: Cand[] = [];
  for (const [taxon, list] of byTaxon) {
    const maxes = list.filter((x) => x.vt === 'maximum' && x.unit === 'm' && Number.isFinite(Number(x.v)));
    if (!maxes.length) continue;
    const top = maxes.reduce((a, b) => (Number(b.v) > Number(a.v) ? b : a));
    const min = list.find((x) => x.vt === 'minimum' && x.ds === top.ds && x.obs === top.obs && x.unit === 'm');
    const datasets = new Set(maxes.map((x) => x.ds));
    cands.push({
      source: 'austraits', name: taxon,
      row: {
        kind: 'number', value: top.v, unit: 'm', min: min?.v, max: top.v, what: min ? 'minimum and maximum' : 'maximum',
        basis: `the largest of ${maxes.length} maxima from ${datasets.size} dataset${datasets.size === 1 ? '' : 's'}${min ? '; the minimum from the same row' : ''}`,
        reference: `${top.ds}${top.src ? `, source ${top.src}` : ''}`
      }
    });
  }
  return { cands, basis, read: `${AUS}: traits.csv, ${n} plant_height rows, ${kept} a species' minimum or maximum not from cultivation, ${cands.length} taxa with a maximum in metres` };
}

function readEflora(): { cands: Cand[]; read: string; stats: { taxa: number; withMorph: number; withHeight: number; first: number; later: number } } {
  const zip = `${DATA}/dwca-flora_descriptions-v1.42.zip`;
  const tsv = (m: string) => strFromU8(readZip(zip, m)).split(/\r?\n/).filter(Boolean).map((l) => l.split('\t'));
  const taxa = tsv('taxon.txt');
  const refs = new Map(tsv('reference.txt').slice(1).map((r) => [r[1], r[2]] as const));
  const desc = tsv('description.txt');
  const morph = new Map<string, Array<{ text: string; src: string }>>();
  for (const r of desc.slice(1)) if (r[2] === 'Morphology') { const l = morph.get(r[0]) ?? []; l.push({ text: r[1], src: r[3] }); morph.set(r[0], l); }
  const stats = { taxa: taxa.length - 1, withMorph: 0, withHeight: 0, first: 0, later: 0 };
  const cands: Cand[] = [];
  for (const t of taxa.slice(1)) {
    const list = morph.get(t[0]);
    if (!list) continue;
    stats.withMorph++;
    // The first of its Morphology rows, in the file's order, that states a height and is marked [CC BY] (round 417).
    let got: { s: string; src: string; first: boolean } | null = null;
    for (const d of list) { if (!ccByMarked(refs.get(d.src))) continue; const s = heightSentence(d.text); if (s) { got = { s, src: d.src, first: sentences(d.text)[0] === s }; break; } }
    if (!got) continue;
    stats.withHeight++;
    if (got.first) stats.first++; else stats.later++;
    const { name, author } = splitAuthor(t[2]);
    cands.push({ source: 'eflora', name, author, extra: { wfo: t[0], first: got.first ? 'first' : 'later' }, row: { kind: 'quote', value: got.s, unit: '', what: 'quote', reference: refs.get(got.src) ?? '' } });
  }
  return { cands, stats, read: `${zip}: taxon.txt ${stats.taxa} taxa, ${stats.withMorph} with a Morphology description, ${stats.withHeight} stating a height (${stats.first} in the first sentence, ${stats.later} later)` };
}

/**
 * PalmTraits 1.0 (SIZE-2's round 104 with the amendment of 13 December 2026): the stem's maximum, or for a palm the file
 * marks acaulescent (1) the leaf blade's, never a stem height of 0. The row's words follow from `basis` (the flags as the
 * file gives them); the figure is the file's, as written. The source is the species' line of ReferenceToSpecies.
 */
function readPalm(): { cands: Cand[]; stats: Record<string, number>; read: string } {
  const dir = `${DATA}/PalmTraits_1.0_dryad.ts45225`;
  const text = readFileSync(`${dir}/PalmTraits_1.0.txt`, 'utf8').split(/\r?\n/).filter(Boolean);
  const head = text[0].split('\t').map((x) => x.trim());
  const iN = col(head, 'SpecName'), iC = col(head, 'Climbing'), iA = col(head, 'Acaulescent'), iS = col(head, 'MaxStemHeight_m'), iB = col(head, 'Max_Blade_Length_m');
  const refs = new Map<string, string>();
  for (const l of readFileSync(`${dir}/ReferenceToSpecies_PalmTraits_1.0.txt`, 'latin1').split(/\r?\n/).slice(1)) { const [n, r] = l.split('\t'); if (n && r) refs.set(n.trim(), r.trim().replace(/^"|"$/g, '')); }
  const stats = { species: text.length - 1, stem: 0, blade: 0, none: 0, zeroStem: 0, acaulWithStem: 0 };
  const cands: Cand[] = [];
  for (const l of text.slice(1)) {
    const r = l.split('\t');
    const name = r[iN].trim();
    if (num(r[iS]) === 0) stats.zeroStem++;
    const c = palmCand(name, r[iC]?.trim(), r[iA]?.trim(), r[iS]?.trim(), r[iB]?.trim(), refs.get(name) ?? '');
    if (!c) { stats.none++; continue; }
    if (c.row.basis!.startsWith('stem')) stats.stem++; else { stats.blade++; if (/MaxStemHeight_m/.test(c.row.basis!)) stats.acaulWithStem++; }
    cands.push(c);
  }
  return { cands, stats, read: `${dir}/PalmTraits_1.0.txt: ${stats.species} species; ${stats.stem} a stem row, ${stats.blade} a leaf blade row, ${stats.none} none (no stem above 0 and no blade); ${stats.zeroStem} with a stem height of 0; ${stats.acaulWithStem} acaulescent with a stem height above 0 (kept to the fold)` };
}

const num = (x: string | undefined) => { const v = Number(x?.trim()); return x && x.trim() !== '' && x.trim() !== 'NA' && Number.isFinite(v) ? v : null; };
/** One palm's row by the amendment's words (exported for r264b), or null where it gives none. */
export function palmCand(name: string, climb: string | undefined, acaul: string | undefined, stemS: string | undefined, bladeS: string | undefined, reference: string): Cand | null {
  const stem = num(stemS), blade = num(bladeS);
  const flags = [climb === '1' ? 'a climbing palm (the stem figure is a length)' : climb === '2' ? 'climbing in some populations' : '', acaul === '2' ? 'with or without a visible stem, by population' : ''].filter(Boolean);
  if (acaul !== '1' && stem !== null && stem > 0) return { source: 'palmtraits', name, row: { kind: 'number', value: stemS!.trim(), unit: 'm', what: 'maximum', basis: ['stem', ...flags].join('; '), reference } };
  if (blade !== null && blade > 0) {
    const why = acaul === '1' ? 'no visible stem above ground, as PalmTraits records it' : 'no stem height above 0 in the file';
    return { source: 'palmtraits', name, row: { kind: 'number', value: bladeS!.trim(), unit: 'm', what: 'maximum', basis: [`leaf blade; ${why}`, ...flags, ...(acaul === '1' && stem !== null && stem > 0 ? [`the file's MaxStemHeight_m: ${stemS!.trim()} (in the fold, not the row)`] : [])].join('; '), reference } };
  }
  return null;
}

const readdirOf = (dir: string): string[] => readdirSync(dir);

// ---- Kew -----------------------------------------------------------------------------------------------------------

async function loadKewAll(): Promise<Kew> {
  const l = kewLoader();
  await lines(`${BULK}/wcvp_names.csv`, (x) => l.add(x));
  return l.kew;
}

async function loadNative(ids: Set<string>): Promise<Map<string, Native>> {
  const out = new Map<string, Native>();
  let h: Record<string, number> | null = null;
  await lines(`${BULK}/wcvp_distribution.csv`, (l) => {
    const c = l.split('|');
    if (!h) { h = Object.fromEntries(c.map((k, i) => [k, i])); return; }
    const id = c[h.plant_name_id];
    if (!ids.has(id)) return;
    if (c[h.introduced] !== '0' || c[h.location_doubtful] !== '0') return;
    const n = out.get(id) ?? { areas: new Set(), regions: new Set() };
    n.areas.add(c[h.area_code_l3]); n.regions.add(c[h.region_code_l2]);
    out.set(id, n);
  });
  return out;
}

// ---- The run -------------------------------------------------------------------------------------------------------

async function main() {
  if (!DATA || !AUS) { console.error('size-table: --data <folder of the three archives> and --austraits <zip> are needed'); process.exit(2); }
  mkdirSync(OUT, { recursive: true });
  const index = JSON.parse(readFileSync(INDEX, 'utf8')) as Entry[];
  const page = new Map(index.map((e) => [e.key, e] as const));
  console.log(`size-table: the index ${INDEX}, ${index.length} species`);
  const kew = await loadKewAll();
  console.log(`size-table: Kew's names, ${kew.rows.size} rows`);
  const tr = readTry(); console.log(`  ${tr.read}`);
  const ca = readCact(); console.log(`  ${ca.read}`);
  const au = await readAusTraits(); console.log(`  ${au.read}`);
  const ef = readEflora(); console.log(`  ${ef.read}`);
  const pa = readPalm(); console.log(`  ${pa.read}`);
  const all: Cand[] = [...ca.cands, ...pa.cands, ...ef.cands, ...au.cands, ...tr.cands];
  // Matching, then the native rule.
  const matched: Array<{ c: Cand; id: string; how: SizeRow['how']; via?: string }> = [];
  const refused: Refusal[] = [];
  for (const c of all) {
    const m = matchName(kew, c.name, c.author);
    const out = m.id !== null && m.how === 'synonym' ? SYNONYM_LEFT_OUT.get(c.name) : undefined;
    if (out) { refused.push({ source: c.source, name: c.name + (c.author ? ` ${c.author}` : ''), why: `left out: ${out}` }); continue; }
    if (m.id === null) { refused.push({ source: c.source, name: c.name + (c.author ? ` ${c.author}` : ''), why: m.why }); continue; }
    matched.push({ c, id: m.id, how: m.how, via: m.via });
  }
  const native = await loadNative(new Set(matched.map((x) => x.id)));
  const rows: SizeRow[] = [];
  const seen = new Map<string, number>();
  const counts: Record<SourceId, { read: number; matched: number; page: number; native: number; rows: number; synonym: number; twice: number }> = Object.fromEntries((['try', 'cactecodb', 'palmtraits', 'austraits', 'eflora'] as SourceId[]).map((s) => [s, { read: 0, matched: 0, page: 0, native: 0, rows: 0, synonym: 0, twice: 0 }])) as never;
  for (const c of all) counts[c.source].read++;
  for (const x of matched) {
    const k = counts[x.c.source];
    k.matched++;
    const key = `k${x.id}`;
    const e = page.get(key);
    if (!e) { refused.push({ source: x.c.source, name: x.c.name, why: `Kew's species ${x.id} has no page here` }); continue; }
    k.page++;
    if ((x.c.source === 'eflora' || x.c.source === 'austraits') && !nativeHere(x.c.source, native.get(x.id))) { refused.push({ source: x.c.source, name: x.c.name, why: `not ${NATIVE[x.c.source].words} in Kew's distribution` }); continue; }
    k.native++;
    // Two names of one source leading to one page: the second is not taken, and both are logged.
    const sk = `${key}\u0000${x.c.source}`;
    if (seen.has(sk)) { k.twice++; refused.push({ source: x.c.source, name: x.c.name, why: `a second name of this source for ${e.name}: the first, ${rows[seen.get(sk)!].asGiven}, is taken` }); continue; }
    seen.set(sk, rows.length);
    if (x.how === 'synonym') k.synonym++;
    rows.push({ key, page: e.name, source: x.c.source, ...x.c.row, asGiven: x.c.name + (x.c.author ? ` ${x.c.author}` : ''), how: x.how, via: x.via, read: today });
    k.rows++;
  }
  // Round 264: the figures the Corrections record withholds, each left off its page and listed with its reason. An entry
  // whose figure is not the source's row on that page stops the table: nothing is left out that was not read.
  const w = applyWithheld(rows, withheldOf(JSON.parse(readFileSync(CORRECTIONS, 'utf8'))), (slug) => index.find((e) => e.slug === slug)?.key, new Set(Object.keys(SOURCES)));
  if (w.problems.length) { for (const p of w.problems) console.error(`size-table: ${p}`); process.exit(1); }
  for (const x of w.withheld) { counts[x.row.source].rows--; refused.push({ source: x.row.source, name: x.row.asGiven, why: `withheld on ${x.entry.page} by the Corrections record (${CORRECTIONS}): ${x.row.max ?? x.row.value} ${x.row.unit}, ${x.entry.reason} (${x.entry.against.join('; ')})` }); }
  rows.splice(0, rows.length, ...w.kept);
  console.log(`size-table: ${w.withheld.length} figures withheld by ${CORRECTIONS}${w.withheld.length ? `: ${w.withheld.map((x) => `${x.row.page}, ${x.row.source} ${x.row.max ?? x.row.value} ${x.row.unit}`).join('; ')}` : ''}`);
  writeFileSync(`${OUT}/size-statements.tsv`, [TABLE_HEAD.join('\t'), ...rows.map(tableLine)].join('\n') + '\n');
  writeFileSync(`${OUT}/size-refused.tsv`, ['source\tname\twhy', ...refused.map((r) => `${r.source}\t${r.name}\t${r.why}`)].join('\n') + '\n');
  const forms = ca.forms.map((f) => ({ f, m: matchName(kew, f.name) })).filter((x) => x.m.id && page.has(`k${x.m.id}`));
  writeFileSync(`${OUT}/growth-forms.tsv`, ['key\tpage\tform\tbinary\tas_given\thow', ...forms.map((x) => `k${x.m.id}\t${page.get(`k${x.m.id}`)!.name}\t${x.f.form}\t${x.f.binary}\t${x.f.name}\t${(x.m as { how: string }).how}`)].join('\n') + '\n');
  // The trial.
  const bySpecies = new Map<string, SizeRow[]>();
  for (const r of rows) { const l = bySpecies.get(r.key) ?? []; l.push(r); bySpecies.set(r.key, l); }
  const grown = index.filter((e) => e.grown != null).sort((a, b) => (b.grown ?? 0) - (a.grown ?? 0) || (a.name < b.name ? -1 : 1));
  const top300 = new Set(grown.slice(0, 300).map((e) => e.key));
  const top1000 = new Set(grown.slice(0, 1000).map((e) => e.key));
  const cacti = index.filter((e) => /^(k|g)/.test(e.key) && (e as unknown as { family?: string }).family === 'Cactaceae');
  const cactusHeights = new Set(rows.filter((r) => r.source === 'cactecodb').map((r) => r.key));
  const trial = {
    counts, any: bySpecies.size, two: [...bySpecies.values()].filter((l) => l.length >= 2).length, top1000: [...bySpecies.keys()].filter((k) => top1000.has(k)).length,
    cacti: cacti.length, cactusHeights: [...cactusHeights].filter((k) => cacti.some((e) => e.key === k)).length, forms: forms.length,
    synonyms300: rows.filter((r) => r.how === 'synonym' && top300.has(r.key)),
    twoSources: grown.filter((e) => (bySpecies.get(e.key)?.length ?? 0) >= 2).slice(0, 50).map((e) => bySpecies.get(e.key)!),
    eflora: ef.stats, palmtraits: pa.stats, austraitsBasis: au.basis, refusedWhy: tally(refused)
  };
  writeFileSync(`${OUT}/size-trial.json`, JSON.stringify(trial, null, 1));
  // SIZE-2's 105: the unit slips and the disagreements, the most grown first. Reported; no value changed.
  const rank = new Map(grown.map((e, i) => [e.key, i] as const));
  const order = (l: SizePair[]) => l.sort((x, y) => (rank.get(x.key) ?? 1e9) - (rank.get(y.key) ?? 1e9) || (x.page < y.page ? -1 : 1));
  const side = (r: SizeRow) => `${r.source} ${r.what}: ${r.min ? `${r.min} to ` : ''}${r.max ?? r.value} ${r.unit}`;
  const pairLines = (l: SizePair[]) => ['key\tpage\tgrown\tone\tother\tratio\twhy', ...l.map((p) => `${p.key}\t${p.page}\t${page.get(p.key)?.grown ?? ''}\t${side(p.a)}\t${side(p.b)}\t${p.ratio.toFixed(2)}\t${p.why}`)].join('\n') + '\n';
  const slips = order([...bySpecies.values()].flatMap(unitSlips));
  const dis = order([...bySpecies.values()].flatMap(disagreements));
  writeFileSync(`${OUT}/size-unit-slips.tsv`, pairLines(slips));
  writeFileSync(`${OUT}/size-disagreements.tsv`, pairLines(dis));
  console.log(`size-table: ${slips.length} possible unit slips (size-unit-slips.tsv); ${dis.length} disagreements, ${dis.filter((p) => p.why === 'a maximum below a mean').length} of them a maximum below a mean (size-disagreements.tsv)`);
  console.log(`size-table: ${rows.length} rows for ${bySpecies.size} species (${trial.two} with two sources or more); ${refused.length} names not taken → ${OUT}/size-statements.tsv, size-refused.tsv, growth-forms.tsv, size-trial.json`);
  const het = refused.filter((r) => r.why.startsWith('heterotypic'));
  console.log(`size-table: the synonym rule (round 264): ${rows.filter((r) => r.how === 'synonym').length} rows taken through a homotypic synonym or a spelling; ${het.length} names left out as heterotypic (${Object.entries(tally(het)).map(([s, w]) => `${s} ${Object.values(w).reduce((a, b) => a + b, 0)}`).join(', ')})`);
  for (const [s, k] of Object.entries(counts)) console.log(`  ${s}: ${k.read} read, ${k.matched} matched to a Kew species, ${k.page} with a page here, ${k.native} after the native rule, ${k.rows} rows (${k.synonym} through a synonym, ${k.twice} a second name for one page)`);
}

function tally(r: Refusal[]): Record<string, Record<string, number>> {
  const o: Record<string, Record<string, number>> = {};
  for (const x of r) { const why = x.why.replace(/\d+/g, 'N'); (o[x.source] ??= {})[why] = ((o[x.source] ?? {})[why] ?? 0) + 1; }
  return o;
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/size-table.ts')) main().catch((e) => { console.error(e); process.exit(1); });
