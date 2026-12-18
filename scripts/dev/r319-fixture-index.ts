/**
 * Round 319 (the coordinator's D76, way A): the fixture index written by the builder's own index step, for every fixture
 * page, in place of the index kept by hand since before rounds 87 and 104 (round 311's `r311-fixture-rd.ts` wrote one
 * field into it; it held no `low`, `rain`, `yr`, `night`, `group` or `life`, which every built index holds).
 *
 * The fixture's pages (fixtures/dossiers/s/v3: every `k…` and `g…` page and the genus records under g/) and its index are
 * copied into a scratch folder, `build-dossiers.ts --fixtures --index` is run there (it reads nothing outside that folder
 * but the repository's code and corrections), and what it wrote is brought back:
 * - fixtures/dossiers/index.json, the index as the step writes it;
 * - each page the step wrote again (the change stamp a build writes into a page whose substance it has not stamped yet,
 *   round sixty-three), so the index's `changed` is the page's own.
 * Nothing else the step writes is kept (its products, manifest, browse files and lists): the test server reads the
 * fixture's index alone (src/lib/server/dossiers.ts).
 *
 *   npx tsx scripts/dev/r319-fixture-index.ts           writes them; a second run changes nothing (r319a holds it)
 *   npx tsx scripts/dev/r319-fixture-index.ts --check   writes nothing; exits 1 and names what a run would change
 */
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, writeFileSync, cpSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const ROOT = resolve('.');
const V3 = 'fixtures/dossiers/s/v3';
const INDEX = 'fixtures/dossiers/index.json';
const check = process.argv.includes('--check');

/** The step's output for the fixture as it is in `root`: the index's text and each page's text, by file name. */
export function fixtureIndex(root: string): { index: string; pages: Map<string, string>; log: string } {
  const dir = mkdtempSync(join(tmpdir(), 'r319-fixture-index-'));
  try {
    const to = join(dir, V3);
    mkdirSync(to, { recursive: true });
    for (const f of readdirSync(join(root, V3))) cpSync(join(root, V3, f), join(to, f), { recursive: true });
    // The index before: the step carries each page's `first` from it, as it does from one live index to the next.
    cpSync(join(root, INDEX), join(dir, INDEX));
    const r = spawnSync(process.execPath, ['--import', pathToFileURL(join(ROOT, 'node_modules/tsx/dist/loader.mjs')).href, join(ROOT, 'scripts/build-dossiers.ts'), '--fixtures', '--index'], { cwd: dir, encoding: 'utf8', env: { ...process.env, TSX_TSCONFIG_PATH: join(ROOT, 'tsconfig.json') } });
    if (r.status !== 0) throw new Error(`the builder's index step failed (${r.status}): ${r.stderr || r.stdout}`);
    const pages = new Map<string, string>();
    for (const f of readdirSync(to)) if (/^[kg]\d+\.json$/.test(f)) pages.set(f, readFileSync(join(to, f), 'utf8'));
    return { index: readFileSync(join(to, 'index.json'), 'utf8'), pages, log: r.stdout };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === resolve('scripts/dev/r319-fixture-index.ts')) {
  const out = fixtureIndex(ROOT);
  const changed: string[] = [];
  if (!existsSync(INDEX) || readFileSync(INDEX, 'utf8') !== out.index) changed.push(INDEX);
  for (const [f, text] of out.pages) if (readFileSync(join(V3, f), 'utf8') !== text) changed.push(`${V3}/${f}`);
  if (check) {
    console.log(changed.length ? `r319-fixture-index: a run would write ${changed.join(', ')}` : 'r319-fixture-index: the fixture index is as the builder writes it');
    process.exit(changed.length ? 1 : 0);
  }
  writeFileSync(INDEX, out.index);
  for (const [f, text] of out.pages) writeFileSync(join(V3, f), text);
  console.log(out.log.split('\n').filter((l) => /index: |entries with a record low|photographs on|dossiers changed/.test(l)).join('\n'));
  console.log(changed.length ? `r319-fixture-index: wrote ${changed.join(', ')}` : 'r319-fixture-index: nothing to write');
}
