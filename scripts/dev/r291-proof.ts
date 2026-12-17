/**
 * Round 291: the loader's proof with one real source, read back as a page's server reads it.
 *
 *   npx tsx scripts/dev/r291-proof.ts <out dir of scripts/list-build.ts> <corpus dir: static/s/v3> <page key>...
 *
 * It reads <out>/s/lists/open/ through the page's own reader (`listReader`, src/lib/dossier/lists.ts) with files in
 * place of the bucket, and prints for each page: its state, the row as the server would draw it with the card shown,
 * and the row with the cards as committed (not shown: nothing). Read-only.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LIST_CARDS } from '../../src/lib/dossier/list-cards';
import { listReader, listsHtml, listState, listTable } from '../../src/lib/dossier/lists';

const [out, corpus, ...keys] = process.argv.slice(2);
if (!out || !corpus || !keys.length) { console.error('usage: npx tsx scripts/dev/r291-proof.ts <out dir> <corpus dir> <page key>...'); process.exit(2); }
const asked: string[] = [];
const read = async (path: string) => { asked.push(path); try { return JSON.parse(readFileSync(join(out, path), 'utf8')); } catch { return null; } };
const index = new Map((JSON.parse(readFileSync(join(corpus, 'index.json'), 'utf8')) as Array<{ key: string; name: string }>).map((e) => [e.key, e.name] as const));
const r = listReader('open');
const trial = LIST_CARDS.map((c) => ({ ...c, shown: true }));
for (const key of keys) {
  const p = await r.page(read, key);
  if (!p) { console.log(`${key}: no read`); continue; }
  console.log(`\n${key} ${index.get(key) ?? '(not in the index)'}: ${p.now.sources.map((s) => `${s.id} ${listState(p.entries, s.id).state}`).join(', ')}`);
  const html = listsHtml([{ cards: trial, now: p.now, entries: p.entries }]);
  console.log(`  with the card shown (${Buffer.byteLength(html.what + html.wild)} B): ${html.what + html.wild || '(no row)'}`);
  const committed = listsHtml([{ cards: LIST_CARDS, now: p.now, entries: p.entries }]);
  console.log(`  with the cards as committed: ${committed.what + committed.wild || '(no row)'}`);
}
const now = await r.now(read);
console.log(`\n/about/data with the card shown: ${JSON.stringify(listTable([now ? { cards: trial, now } : null]))}`);
console.log(`/about/data with the cards as committed: ${JSON.stringify(listTable([now ? { cards: LIST_CARDS, now } : null]))}`);
console.log(`files read: ${asked.length} for ${keys.length} pages (${new Set(asked).size} distinct)`);
