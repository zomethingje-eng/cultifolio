/**
 * TRY request 55040, one pass (SIZE-3; repo round 262): the 9.8 GB text file is read as a stream out of its zip (`unzip -p`,
 * never extracted to disk) and only what the trial reads is kept: the height rows that pass the cuts (`notRead`) of traits
 * 3106 and 3107, each with its observation's latitude, longitude, exposition and maturity. Everything counted on the way
 * is printed and written beside the extract (rule 6).
 *
 *   npx tsx scripts/size/try55040-extract.ts --zip "<size-handoff>/data/55040_12122026183819.zip" --out bulk/size/try55040
 *
 * Writes: heights.tsv.gz (one kept row a line), references.tsv (each reference once, by id), counts.json.
 */
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { TRY_COLUMNS, TRAIT_VEGETATIVE, TRAIT_GENERATIVE, COV, parseTryLine, notRead } from './try55040-lib';

const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const ZIP = arg('--zip'), OUT = arg('--out') ?? 'bulk/size/try55040', MEMBER = arg('--member') ?? '55040.txt';
if (!ZIP) { console.error('try55040-extract: --zip <the request\'s zip> is needed'); process.exit(2); }

type Kept = { trait: string; datasetId: string; dataset: string; speciesName: string; accName: string; obsId: string; dataName: string; valueKind: string; stdValue: string; errorRisk: string; ref: number };

async function main() {
  mkdirSync(OUT, { recursive: true });
  const started = Date.now();
  const unzip = spawn('unzip', ['-p', ZIP, MEMBER], { stdio: ['ignore', 'pipe', 'pipe'] });
  let err = '';
  unzip.stderr.on('data', (d) => { err += String(d); });
  unzip.stdout.setEncoding('latin1');
  const rl = createInterface({ input: unzip.stdout, crlfDelay: Infinity });
  const counts = { lines: 0, short: 0, traitRows: {} as Record<string, number>, covRows: 0, vegetative: { rows: 0, duplicate: 0, 'error risk': 0, 'no value': 0, 'dataset left out': 0, kept: 0 }, generative: { rows: 0, kept: 0 }, covConflicts: 0 };
  const kept: Kept[] = [];
  const refs = new Map<string, number>();
  const refList: Array<{ datasetId: string; reference: string }> = [];
  const lat = new Map<string, string>(), lon = new Map<string, string>(), expo = new Map<string, string>(), mat = new Map<string, string>();
  const covOf: Record<string, Map<string, string>> = { [COV.lat]: lat, [COV.lon]: lon, [COV.exposition]: expo, [COV.maturity]: mat };
  let head = true;
  for await (const line of rl) {
    if (head) {
      head = false;
      const h = line.split('\t').filter((x) => x !== '');
      if (h.join('|') !== TRY_COLUMNS.join('|')) throw new Error(`the header is not TRY 7.0's 28 columns: ${h.join('|')}`);
      continue;
    }
    counts.lines++;
    if (counts.lines % 1_000_000 === 0) process.stdout.write(`\r  ${(counts.lines / 1e6).toFixed(0)} M rows, ${kept.length} heights kept…   `);
    const r = parseTryLine(line);
    if (!r) { counts.short++; continue; }
    if (r.traitId !== '') {
      counts.traitRows[r.traitId] = (counts.traitRows[r.traitId] ?? 0) + 1;
      if (r.traitId !== TRAIT_VEGETATIVE && r.traitId !== TRAIT_GENERATIVE) continue;
      const why = notRead(r);
      if (r.traitId === TRAIT_VEGETATIVE) { counts.vegetative.rows++; if (why) { counts.vegetative[why]++; continue; } counts.vegetative.kept++; }
      else { counts.generative.rows++; if (why) continue; counts.generative.kept++; }
      const rk = `${r.datasetId}\u0001${r.reference}`;
      let ref = refs.get(rk);
      if (ref === undefined) { ref = refList.length; refs.set(rk, ref); refList.push({ datasetId: r.datasetId, reference: r.reference }); }
      kept.push({ trait: r.traitId, datasetId: r.datasetId, dataset: r.dataset, speciesName: r.speciesName, accName: r.accName, obsId: r.obsId, dataName: r.dataName, valueKind: r.valueKind, stdValue: r.stdValue, errorRisk: r.errorRisk, ref });
      continue;
    }
    const m = covOf[r.dataId];
    if (!m) continue;
    counts.covRows++;
    const v = r.dataId === COV.lat || r.dataId === COV.lon ? r.stdValue : r.stdValueStr.trim();
    const had = m.get(r.obsId);
    if (had === undefined) m.set(r.obsId, v);
    else if (had !== v) counts.covConflicts++; // the first kept; conflicts counted
  }
  const code: number = await new Promise((res) => unzip.on('close', (c) => res(c ?? 0)));
  process.stdout.write('\n');
  // unzip warns of extra bytes in this zip (SIZE-3) and still writes the member whole: a warning exits 1, a failure higher.
  if (code > 1) throw new Error(`unzip ended ${code}: ${err.trim()}`);
  const cell = (s: string) => s.replace(/[\t\r\n]+/g, ' ');
  const out = ['trait\tdataset_id\tdataset\tspecies_name\tacc_species_name\tobservation_id\tdata_name\tvalue_kind\tstd_value\terror_risk\tref\tlat\tlon\texposition\tmaturity'];
  for (const k of kept) out.push([k.trait, k.datasetId, k.dataset, k.speciesName, k.accName, k.obsId, k.dataName, k.valueKind, k.stdValue, k.errorRisk, String(k.ref), lat.get(k.obsId) ?? '', lon.get(k.obsId) ?? '', expo.get(k.obsId) ?? '', mat.get(k.obsId) ?? ''].map(cell).join('\t'));
  writeFileSync(`${OUT}/heights.tsv.gz`, gzipSync(out.join('\n') + '\n'));
  writeFileSync(`${OUT}/references.tsv`, 'ref\tdataset_id\treference\n' + refList.map((r, i) => [String(i), r.datasetId, cell(r.reference)].join('\t')).join('\n') + '\n');
  const summary = { read: new Date().toISOString().slice(0, 10), zip: ZIP, member: MEMBER, unzipExit: code, unzipSaid: err.trim(), seconds: Math.round((Date.now() - started) / 1000), ...counts, kept: kept.length, references: refList.length, observationsWithLat: lat.size };
  writeFileSync(`${OUT}/counts.json`, JSON.stringify(summary, null, 2) + '\n');
  console.log(`try55040-extract: ${counts.lines} rows read in ${summary.seconds} s; trait 3106: ${JSON.stringify(counts.vegetative)}; trait 3107: ${JSON.stringify(counts.generative)}; trait 18: ${counts.traitRows['18'] ?? 0} rows, not read`);
  console.log(`  ${kept.length} height rows kept, ${refList.length} references, ${lat.size} observations with a latitude, ${counts.covConflicts} covariate conflicts (the first kept); written to ${OUT}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
