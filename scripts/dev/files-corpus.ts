// A corpus read through its files, as the live site reads one, for the browser tests' second server (round 172; the
// review hand-off's 63: every browser test read the fixture corpus through its index, so the growers' code that asked
// for the whole index passed them and failed on the live site, where a corpus read through its files refuses that ask).
//
//   npx tsx scripts/dev/files-corpus.ts <persist dir>
//
// Clears the directory, then writes into its local R2 bucket (the Worker's STORE, through wrangler's own local platform,
// the bucket `wrangler dev --persist-to <dir>` then serves): the products the build writes for the fixture index (the
// lookup, sheet and search files under a manifest that names them), each fixture dossier and genus record under its path, and
// the manifest last. Prints what it wrote. Nothing leaves the PC.
import { readFileSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { getPlatformProxy } from 'wrangler';
import { buildProducts } from '../../src/lib/dossier/products';
import { manifestPath, productPath } from '../../src/lib/dossier/manifest';
import { dossierPath, genusPath, parseDossier } from '../../src/lib/dossier/schema';
import { sheetOf, type Sheet } from '../../src/lib/dossier/sheet';
import { PositionsTally } from '../../src/lib/dossier/positions';
import { bucketOf } from '../../src/lib/core/bucket';
import type { IndexEntry } from '../../src/lib/dossier/index-entry';
import type { PageId } from '../../src/lib/core/page-id';

const dir = process.argv[2];
if (!dir) { console.error('files-corpus: name the persist directory'); process.exit(2); }
if (existsSync(dir)) rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });

const FIX = 'fixtures/dossiers';
// Round 414: here alone, Copiapoa humilis stands for a page whose rain the gauges show too high. Round 432: and Refusia testii for a fern.
const FERN = 'Aspleniaceae';
const index = (JSON.parse(readFileSync(join(FIX, 'index.json'), 'utf8')) as IndexEntry[]).map((e) => (e.slug === 'copiapoa-humilis' ? { ...e, wet: 1 as const } : e.slug === 'refusia-testii' ? { ...e, family: FERN } : e));
const indexText = JSON.stringify(index);
// Round 374: here, and not in the fixtures the first server reads, Copiapoa cinerea holds what its other typical places read.
const read = (f: string) => { const d = JSON.parse(readFileSync(f, 'utf8')); if (d.slug === 'copiapoa-cinerea') d.climate.alike = { squares: 12, read: 12, lo: 4.4, hi: 8.6, min: 3.1, max: 10.2 }; if (d.slug === 'copiapoa-humilis') d.climate.gauges = 'high'; if (d.slug === 'refusia-testii') d.name.family = FERN; return JSON.stringify(d); };
// Each species' sheet in its bucket, as the build files them (scripts/build-dossiers.ts, sheetBuckets): a plant's page
// reads its species through these, so a corpus without them answers that the reference holds no page for it.
// The six figures' places (round 361), tallied as the build tallies them; the fixture index read whole has no table.
let tally = new PositionsTally();
const sheetsOf = (count: number) => {
  tally = new PositionsTally();
  const buckets = new Map<string, Sheet[]>();
  for (const e of index) {
    const f = join(FIX, 's/v3', `${e.key}.json`);
    if (!existsSync(f)) continue;
    const d = parseDossier(JSON.parse(read(f)));
    tally.add(d);
    const b = bucketOf(e.slug, count);
    (buckets.get(b) ?? buckets.set(b, []).get(b)!).push({ ...sheetOf(d, e.thumb, e.credit), slug: e.slug });
  }
  return buckets;
};
const p = buildProducts(index, indexText, sheetsOf, '2026-12-03T00:00:00Z', [], undefined, undefined, { positions: () => tally.table() });

const { env, dispose } = await getPlatformProxy<{ STORE: R2Bucket }>({ configPath: 'wrangler.jsonc', persist: { path: join(dir, 'v3') } });
let n = 0;
const put = async (key: string, body: string) => { await env.STORE.put(key, body, { httpMetadata: { contentType: 'application/json' } }); n++; };
for (const [name, body] of p.files) await put(productPath(p.manifest.files[name]), body);
for (const [hash, body] of p.stored) await put(productPath(hash), body);
for (const e of index) {
  const f = join(FIX, 's/v3', `${e.key}.json`);
  if (existsSync(f)) await put(dossierPath(e.key as PageId), read(f));
}
const gdir = join(FIX, 's/v3/g');
if (existsSync(gdir)) for (const f of readdirSync(gdir).filter((x) => x.endsWith('.json'))) await put(genusPath(f.slice(0, -5)), readFileSync(join(gdir, f), 'utf8'));
await put(manifestPath(), JSON.stringify(p.manifest));
await dispose();
console.log(`files-corpus: ${n} objects written to the local bucket in ${dir} (${index.length} species of ${FIX}/index.json, read through the lookup files)`);
