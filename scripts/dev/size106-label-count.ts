// SIZE-2's round 106 (the size hand-off, part 2): a count of what herbarium labels say, and nothing more. Read-only: it
// reads the bulk download (bulk/occurrence.zip, GBIF 0038605-260928105237408, a Darwin Core Archive; occurrence.txt
// streamed, never extracted), the index and the dossiers, and writes only under bulk/size/labels106/. No size is taken
// from a label, nothing goes in the size table, no page changes.
//
// For each record of a page in the index:
//   1. licence CC0 or CC BY (rule 4: a CC BY-NC record's text is neither counted nor quoted);
//   2. its notes (occurrenceRemarks, fieldNotes, dynamicProperties, habitat, found by name in the header) state a length
//      with a metric unit (LENGTH below), not an elevation (ELEVATION, read beside the figure);
//   3. the builder's own test admits it: wild (no living specimen, nothing cultivated, no institution or default point),
//      placed, and inside Kew's range (`readRecords` with the page's `rangeTest`), as the page counts its records.
// It counts, for Orchidaceae, Araceae and Bromeliaceae and across the whole index: species in the index, species whose
// keys hold any row of this download, species with one such record or more, and with five or more; each of those numbers
// again by basisOfRecord, preserved specimens apart from observations (the owner's split of 13 December; BASIS below);
// and draws 20 notes a family at random (a reservoir, seeded) with each record's GBIF key and dataset, for the owner.
//
//   node --max-old-space-size=11000 --import tsx scripts/dev/size106-label-count.ts [--rows N]
// reads static/s/v3/index.json, static/s/v3/<key>.json, bulk/occurrence.zip, scripts/tdwg3-shapes.json,
// scripts/institutions.txt, scripts/default-points.txt; writes bulk/size/labels106/counts.tsv (a line a family and the
// whole index), bulk/size/labels106/species.tsv (a line a species with a record), bulk/size/labels106/sample.tsv (the 60
// notes) and bulk/size/labels106/count.log (what it read and wrote, and the totals).
import { readFileSync, writeFileSync, existsSync, mkdirSync, appendFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { occHeader, parseOccRow } from '../../src/lib/dossier/bulk';
import { readRecords, rangeTest } from '../../src/lib/dossier/build';
import { regionTester, SHAPES_FILE, type ShapesFile } from '../../src/lib/dossier/tdwg-shapes';
import { parsePlaces, PlaceIndex } from '../../src/lib/dossier/clean';
import { parseDefaultPoints } from '../../src/lib/dossier/default-points';

const ZIP = 'bulk/occurrence.zip', OUT = 'bulk/size/labels106';
const STOP = (() => { const i = process.argv.indexOf('--rows'); return i >= 0 ? Number(process.argv[i + 1]) : Infinity; })();
const FAMILIES = ['Orchidaceae', 'Araceae', 'Bromeliaceae'] as const;
const SAMPLE = 20;
const NOTE_FIELDS = ['occurrenceRemarks', 'fieldNotes', 'dynamicProperties', 'habitat'] as const;
const OPEN_LICENCES = new Set(['CC0_1_0', 'CC_BY_4_0']);
/** The split by basisOfRecord: preserved specimens (herbarium sheets), observations (human, machine, or unstated which),
 *  and every other basis together, so the three add up to the whole. */
type Basis = 'preserved specimens' | 'observations' | 'other bases';
const BASES: Basis[] = ['preserved specimens', 'observations', 'other bases'];
export function basisOf(b: string | undefined): Basis {
  if (b === 'PRESERVED_SPECIMEN') return 'preserved specimens';
  if (b === 'HUMAN_OBSERVATION' || b === 'OBSERVATION' || b === 'MACHINE_OBSERVATION') return 'observations';
  return 'other bases';
}

/**
 * A length with a unit: a number (a decimal point or comma allowed), or a range of two ("30-40", "30 a 40", "30 até 40",
 * "2 x 3"), then a metric unit as written in English, Spanish or Portuguese, not followed by a letter.
 */
const NUM = String.raw`\d+(?:[.,]\d+)?`;
const UNIT = String.raw`(?:mm|cm|dm|m|mts?|millimet(?:er|re)s?|centimet(?:er|re)s?|met(?:er|re)s?|mil[ií]metros?|cent[ií]metros?|metros?)`;
export const LENGTH = new RegExp(String.raw`(?<![\p{L}\d.,])${NUM}(?:\s*(?:-|–|—|to|a|até|ate|x|×)\s*${NUM})?\s*${UNIT}(?![\p{L}\d])\.?`, 'giu');
/** An elevation, not a length ("de alto", tall, is a length; "alt." and "altitud" are not): "alt. 1200 m", "elev. 300 m", "1200 m s.n.m.", "300 m a.s.l.", "a 1500 m de altitud". */
export const ELEVATION_BEFORE = /(?:alt|elev|altitud|altitude|altura sobre|asl|a\.s\.l|msnm|s\.n\.m)[^\d]{0,20}$/iu;
export const ELEVATION_AFTER = /^\s*(?:s\.?\s?n\.?\s?m|a\.?\s?s\.?\s?l|asl|msnm|m\.?s\.?n\.?m|alt(?:\.|itud|itude|\b)|elev|above sea|de altitud|de alt\.|sobre el nivel|acima do nível|snm)/iu;

/** A vegetation plot's header (the European Vegetation Archive's relevés): the plot's area, aspect, slope and place, never the plant. */
export const RELEVE = /Relev[ée] no\.\s*\[/u;
/** A cover-abundance code (Braun-Blanquet's "2m", "2a"), not a length: taken out of the note before it is read. */
export const COVER_CODE = /['"]?coverScaleCode['"]?\s*[:=]\s*['"][^'"]*['"]/giu;

/** The lengths a note states: elevations, plot headers and cover codes left out. */
export function lengthsIn(raw: string): string[] {
  if (RELEVE.test(raw)) return [];
  const note = raw.replace(COVER_CODE, '');
  const out: string[] = [];
  for (const m of note.matchAll(LENGTH)) {
    const before = note.slice(Math.max(0, m.index! - 30), m.index!);
    const after = note.slice(m.index! + m[0].length, m.index! + m[0].length + 20);
    if (ELEVATION_BEFORE.test(before) || ELEVATION_AFTER.test(after)) continue;
    out.push(m[0].trim());
  }
  return out;
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/dev/size106-label-count.ts')) await main();

async function main() {
  mkdirSync(OUT, { recursive: true });
  const LOG = `${OUT}/count.log`;
  writeFileSync(LOG, '');
  const log = (s: string) => { console.log(s); appendFileSync(LOG, s + '\n'); };
  log(`size round 106 label count, started ${new Date().toISOString()}${Number.isFinite(STOP) ? ` (a trial of ${STOP} rows: its counts are not the round's)` : ''}`);
  log(`pattern: ${LENGTH.source} (flags ${LENGTH.flags}); elevation before: ${ELEVATION_BEFORE.source}; after: ${ELEVATION_AFTER.source}`);

  type Page = { key: string; slug: string; name: string; family: string; keys: number[]; boxes: unknown[]; verified: boolean; native: unknown[]; admit?: unknown; seen: boolean; hits: number; seenBy: Set<Basis>; hitsBy: Map<Basis, number> };
  const index = JSON.parse(readFileSync('static/s/v3/index.json', 'utf8')) as Array<{ key: string; slug: string; name: string; family?: string }>;
  const pages: Page[] = [];
  let noDossier = 0, noKey = 0;
  for (const e of index) {
    const f = `static/s/v3/${e.key}.json`;
    if (!existsSync(f)) { noDossier++; continue; }
    const d = JSON.parse(readFileSync(f, 'utf8'));
    const keys = [...new Set([d.ids?.gbif, ...(d.occurrences?.keys ?? []).map((k: { key: number }) => k.key)].filter((k): k is number => typeof k === 'number'))];
    if (!keys.length) noKey++;
    pages.push({ key: e.key, slug: e.slug, name: e.name, family: e.family ?? '', keys, boxes: d.distribution?.boxes ?? [], verified: d.distribution?.verified !== false, native: d.distribution?.native ?? [], seen: false, hits: 0, seenBy: new Set(), hitsBy: new Map() });
  }
  log(`read static/s/v3/index.json: ${index.length} pages; ${pages.length} dossiers read, ${noDossier} absent, ${noKey} with no GBIF key`);

  const pagesOfKey = new Map<number, Page[]>();
  for (const p of pages) for (const k of p.keys) (pagesOfKey.get(k) ?? pagesOfKey.set(k, []).get(k)!).push(p);
  const regions = regionTester(JSON.parse(readFileSync(SHAPES_FILE, 'utf8')) as ShapesFile);
  const places = existsSync('scripts/institutions.txt') ? new PlaceIndex(parsePlaces(readFileSync('scripts/institutions.txt', 'utf8'))) : undefined;
  const defaults = existsSync('scripts/default-points.txt') ? parseDefaultPoints(readFileSync('scripts/default-points.txt', 'utf8')) : undefined;
  log(`read ${SHAPES_FILE}, scripts/institutions.txt (${places ? 'read' : 'absent'}), scripts/default-points.txt (${defaults ? defaults.size + ' points' : 'absent'})`);

  // A seeded generator, so the sample is the same on a second run of the same download.
  let seed = 106;
  const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  type Note = { family: string; species: string; gbifID: string; datasetKey: string; licence: string; basis: string; field: string; lengths: string; note: string };
  const sample = new Map<string, Note[]>(FAMILIES.map((f) => [f, []]));
  const seenInFamily = new Map<string, number>(FAMILIES.map((f) => [f, 0]));
  const byField = new Map<string, number>(NOTE_FIELDS.map((f) => [f, 0]));

  const child = spawn(process.platform === 'win32' ? 'C:\\Windows\\System32\\tar.exe' : 'unzip', process.platform === 'win32' ? ['-xOf', ZIP, 'occurrence.txt'] : ['-p', ZIP, 'occurrence.txt'], { stdio: ['ignore', 'pipe', 'inherit'] });
  child.stdout.setEncoding('utf8');
  let h: string[] = [], iS = -1, iT = -1, iA = -1, iL = -1, iID = -1, iDS = -1, iB = -1;
  let iN: number[] = [];
  let rows = 0, ofPages = 0, open = 0, stated = 0, counted = 0;
  const t0 = Date.now();
  for await (const line of createInterface({ input: child.stdout, crlfDelay: Infinity })) {
    if (!h.length) {
      const raw = line.replace(/^\uFEFF/, '').split('\t');
      h = occHeader(line);
      iS = h.indexOf('speciesKey'); iT = h.indexOf('taxonKey'); iA = h.indexOf('acceptedTaxonKey');
      iL = raw.indexOf('license'); iID = raw.indexOf('gbifID'); iDS = raw.indexOf('datasetKey'); iB = raw.indexOf('basisOfRecord');
      iN = NOTE_FIELDS.map((f) => raw.indexOf(f));
      log(`occurrence.txt: ${raw.length} columns; ${NOTE_FIELDS.map((f, k) => `${f} at ${iN[k]}`).join(', ')}; license at ${iL}, gbifID at ${iID}, datasetKey at ${iDS}, basisOfRecord at ${iB}`);
      if (iN.some((i) => i < 0) || iL < 0 || iB < 0) throw new Error('a note field or the licence is not in the header');
      continue;
    }
    if (!line) continue;
    if (rows >= STOP) { child.kill(); break; }
    if (++rows % 5_000_000 === 0) log(`  ${(rows / 1e6).toFixed(0)} million rows read; ${stated.toLocaleString('en-GB')} open records stating a length, ${counted.toLocaleString('en-GB')} of them wild and in range; ${Math.round((Date.now() - t0) / 60000)} min`);
    const c = line.split('\t');
    const hit = new Set<Page>();
    for (const i of [iS, iT, iA]) { const k = Number(c[i]); const ps = k ? pagesOfKey.get(k) : undefined; if (ps) for (const p of ps) hit.add(p); }
    if (!hit.size) continue;
    ofPages++;
    const basis = basisOf(c[iB]);
    for (const p of hit) { p.seen = true; p.seenBy.add(basis); }
    if (!OPEN_LICENCES.has(c[iL])) continue;
    open++;
    let field = '', note = '', lengths: string[] = [];
    for (let k = 0; k < iN.length; k++) {
      const v = c[iN[k]];
      if (!v || !/\d/.test(v)) continue;
      const got = lengthsIn(v);
      if (got.length) { byField.set(NOTE_FIELDS[k], byField.get(NOTE_FIELDS[k])! + 1); if (!field) { field = NOTE_FIELDS[k]; note = v; lengths = got; } }
    }
    if (!field) continue;
    stated++;
    const parsed = parseOccRow(h, line);
    if (!parsed) continue;
    const r = JSON.parse(JSON.stringify(parsed));
    for (const p of hit) {
      if (p.admit === undefined) p.admit = rangeTest(p.native as never, regions)?.admitBy ?? null;
      const got = readRecords([r] as never, p.boxes as never, p.verified, places, (p.admit ?? undefined) as never, defaults);
      if (!got.nInRangeRecords) continue;
      p.hits++;
      p.hitsBy.set(basis, (p.hitsBy.get(basis) ?? 0) + 1);
      counted++;
      const fam = p.family;
      if (sample.has(fam)) {
        const n = seenInFamily.get(fam)! + 1;
        seenInFamily.set(fam, n);
        const s = sample.get(fam)!;
        const item: Note = { family: fam, species: p.name, gbifID: c[iID], datasetKey: c[iDS], licence: c[iL], basis: c[iB], field, lengths: lengths.join(' | '), note: note.replace(/\s+/g, ' ').slice(0, 400) };
        if (s.length < SAMPLE) s.push(item);
        else { const j = Math.floor(rand() * n); if (j < SAMPLE) s[j] = item; }
      }
    }
  }
  log(`read ${ZIP} (occurrence.txt): ${rows.toLocaleString('en-GB')} rows in ${Math.round((Date.now() - t0) / 60000)} min; ${ofPages.toLocaleString('en-GB')} of an index page; ${open.toLocaleString('en-GB')} of those CC0 or CC BY; ${stated.toLocaleString('en-GB')} of those state a length with a unit in their notes; ${counted.toLocaleString('en-GB')} record-page pairs wild and in range`);
  log(`records stating a length, by field (a record may state one in more than one): ${[...byField].map(([f, n]) => `${f} ${n.toLocaleString('en-GB')}`).join(', ')}`);

  const groups: Array<[string, (p: Page) => boolean]> = [...FAMILIES.map((f) => [f, (p: Page) => p.family === f] as [string, (p: Page) => boolean]), ['the whole index', () => true]];
  const lines = ['group\tspecies in the index\tspecies with rows in this download\tspecies with 1 or more such records\tspecies with 5 or more\trecords'];
  for (const [name, inG] of groups) {
    const g = pages.filter(inG);
    const row = [name, g.length, g.filter((p) => p.seen).length, g.filter((p) => p.hits >= 1).length, g.filter((p) => p.hits >= 5).length, g.reduce((t, p) => t + p.hits, 0)];
    lines.push(row.join('\t'));
    log(`${name}: ${row[1]} species in the index, ${row[2]} with rows in this download, ${row[3]} with one or more records stating a length, ${row[4]} with five or more (${row[5]} records)`);
  }
  // The same numbers by basisOfRecord (a species may be counted under more than one basis; its five records are five of that basis).
  lines.push('', 'group\tbasis of record\tspecies in the index\tspecies with rows of this basis in this download\tspecies with 1 or more such records of this basis\tspecies with 5 or more\trecords');
  for (const [name, inG] of groups) {
    const g = pages.filter(inG);
    for (const b of BASES) {
      const row = [name, b, g.length, g.filter((p) => p.seenBy.has(b)).length, g.filter((p) => (p.hitsBy.get(b) ?? 0) >= 1).length, g.filter((p) => (p.hitsBy.get(b) ?? 0) >= 5).length, g.reduce((t, p) => t + (p.hitsBy.get(b) ?? 0), 0)];
      lines.push(row.join('\t'));
      log(`  ${name}, ${b}: ${row[3]} species with rows, ${row[4]} with one or more records stating a length, ${row[5]} with five or more (${row[6]} records)`);
    }
  }
  writeFileSync(`${OUT}/counts.tsv`, lines.join('\n') + '\n');
  writeFileSync(`${OUT}/species.tsv`, ['slug\tname\tfamily\trecords'].concat(pages.filter((p) => p.hits).sort((a, b) => b.hits - a.hits).map((p) => [p.slug, p.name, p.family, p.hits].join('\t'))).join('\n') + '\n');
  const sl = ['family\tspecies\tgbifID\tdatasetKey\tlicence\tbasis of record\tfield\tlengths read\tnote'];
  for (const f of FAMILIES) for (const s of sample.get(f)!) sl.push([s.family, s.species, s.gbifID, s.datasetKey, s.licence, s.basis, s.field, s.lengths, s.note.replace(/\t/g, ' ')].join('\t'));
  writeFileSync(`${OUT}/sample.tsv`, sl.join('\n') + '\n');
  log(`wrote ${OUT}/counts.tsv, ${OUT}/species.tsv (${pages.filter((p) => p.hits).length} species) and ${OUT}/sample.tsv (${sl.length - 1} notes: ${FAMILIES.map((f) => `${f} ${sample.get(f)!.length} of ${seenInFamily.get(f)}`).join(', ')})`);
  log(`done ${new Date().toISOString()}`);
}
