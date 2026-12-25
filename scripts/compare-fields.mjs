// Every field of every page built again, against the page as it was (round 398; the reviewer's reply 102: a step of every
// rebuild). A build can lose a line no list of figures would show: on 24 December 7,677 of 24,329 pages had lost the count of
// GBIF's records they read a sample of, and a comparison of the figures passed them. This reads everything a page holds and
// prints each kind of change once: how many pages show it, whether the field is new, gone, longer, shorter, in another order
// or changed, and one page to look at. Each kind needs a reason before the upload; it judges none itself.
//
//   node scripts/compare-fields.mjs [--was backups/v3-<id>] [--now static/s/v3] [--keys corpus-writes.txt] [--out kinds.json]
//
// Without --was, the newest folder of backups/ named v3-*; --keys takes the build's record of what it wrote, or a JSON list of
// keys or index rows, and any page of it in neither folder is named. The build's day and fingerprint (`built`, `changed`) are
// left out. No value is printed, so no position is. Reads eight pages' worth at once; 24,000 pages take about a minute.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const SKIP = new Set(['.built', '.builtAt', '.changed']);
const plain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** The kinds of change between two values, as "path\tkind", into `out`. A key that is a number is written '#'. */
export function kindsOf(was, now, path = '', out = new Set()) {
  if (SKIP.has(path)) return out;
  if (plain(was) && plain(now)) {
    for (const k of new Set([...Object.keys(was), ...Object.keys(now)])) {
      const p = `${path}.${/^k?\d+$/.test(k) ? '#' : k}`;
      if (SKIP.has(p)) continue;
      if (!(k in was)) out.add(`${p}\tnew`); else if (!(k in now)) out.add(`${p}\tgone`); else kindsOf(was[k], now[k], p, out);
    }
  } else if (Array.isArray(was) && Array.isArray(now)) {
    if (was.length !== now.length) out.add(`${path}\t${now.length > was.length ? 'longer' : 'shorter'}`);
    else if (JSON.stringify(was) !== JSON.stringify(now)) {
      const s = (l) => l.map((x) => JSON.stringify(x)).sort().join('\n');
      if (s(was) === s(now)) out.add(`${path}\torder`); else was.forEach((x, i) => kindsOf(x, now[i], `${path}[]`, out));
    }
  } else if (was !== now) out.add(`${path}\tchanged`);
  return out;
}

/** The keys of a list: the build's own record (`k123<tab>…` a line), or JSON of keys or of rows with a `key`. */
export function keysOf(text) {
  const t = text.trim();
  const all = t.startsWith('[') ? JSON.parse(t).map((x) => (typeof x === 'string' ? x : x.key)) : t.split(/\r?\n/).map((l) => l.split('\t')[0].trim());
  return [...new Set(all.map((k) => String(k).replace(/\.json$/, '')).filter(Boolean))].sort();
}

function read(keys, was, now) {
  const kinds = {}, missing = [];
  let pages = 0, same = 0;
  for (const k of keys) {
    const a = join(was, `${k}.json`), b = join(now, `${k}.json`);
    if (!existsSync(a) || !existsSync(b)) { missing.push(k); continue; }
    pages++;
    const x = readFileSync(a, 'utf8'), y = readFileSync(b, 'utf8');
    const found = x === y ? new Set() : kindsOf(JSON.parse(x), JSON.parse(y));
    if (!found.size) same++;
    for (const f of found) (kinds[f] ??= []).push(k);
  }
  return { kinds, missing, pages, same };
}

async function main(argv) {
  const opt = (n, d) => { const i = argv.indexOf(n); return i < 0 ? d : argv[i + 1]; };
  const newest = () => (existsSync('backups') ? readdirSync('backups').filter((f) => /^v3-/.test(f)).map((f) => join('backups', f)).filter((f) => statSync(f).isDirectory()).sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0] : undefined);
  const was = opt('--was', newest()), now = opt('--now', join('static', 's', 'v3')), list = opt('--keys', 'corpus-writes.txt');
  for (const [n, f] of [['--was', was], ['--now', now], ['--keys', list]]) if (!f || !existsSync(f)) { console.error(`compare-fields: ${n}: nothing at ${f ?? '(none named)'}`); process.exit(64); }
  const keys = keysOf(readFileSync(list, 'utf8'));
  if (!keys.length) { console.error(`compare-fields: ${list} names no page`); process.exit(64); }
  const n = Math.min(8, keys.length);
  const parts = await Promise.all(Array.from({ length: n }, (_, i) => new Promise((ok, no) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { keys: keys.filter((__, j) => j % n === i), was: resolve(was), now: resolve(now) } });
    w.once('message', ok); w.once('error', no);
  })));
  const kinds = {}, missing = [];
  let pages = 0, same = 0;
  for (const p of parts) { pages += p.pages; same += p.same; missing.push(...p.missing); for (const [k, v] of Object.entries(p.kinds)) (kinds[k] ??= []).push(...v); }
  const rows = Object.entries(kinds).sort(([a], [b]) => (a < b ? -1 : 1));
  console.log(`${pages} pages compared over every field, ${was} against ${now}: ${rows.length} kinds of change; ${same} the same.`);
  for (const [k, v] of rows) { const [p, h] = k.split('\t'); console.log(`${String(v.length).padStart(7)}  ${h.padEnd(8)} ${p}  (${v.sort()[0]})`); }
  if (missing.length) console.log(`${missing.length} listed and not in both folders: ${missing.sort().slice(0, 20).join(', ')}${missing.length > 20 ? ', …' : ''}`);
  const out = opt('--out');
  if (out) writeFileSync(out, JSON.stringify(Object.fromEntries(rows), null, 1));
}

if (!isMainThread) parentPort.postMessage(read(workerData.keys, workerData.was, workerData.now));
else if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main(process.argv.slice(2));
