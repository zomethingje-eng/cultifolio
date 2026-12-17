/**
 * Round 298: which much-grown species with no English name (after GRIN's names) a query reaches only by other words,
 * first among the English names' matches: a replacement for /about/how's "loquat", which GRIN names.
 *   node --import tsx scripts/dev/r298-example.ts <index.json>
 *   node --import tsx scripts/dev/r298-example.ts <index.json> --q arctic   (the first hits of one query, and no more)
 */
import { readFileSync } from 'node:fs';
import { prepare, search, GROWN_AMONG_NAMES } from '../../src/lib/core/search';
import type { IndexEntry } from '../../src/lib/dossier/index-entry';

const index = JSON.parse(readFileSync(process.argv[2], 'utf8')) as IndexEntry[];
const prepared = prepare(index);
const one = process.argv.indexOf('--q');
if (one > 0) {
  for (const e of search(prepared, process.argv[one + 1]).slice(0, 4)) console.log(`${e.name}\t${e.common ?? '(no English name)'}\tgrown ${e.grown ?? 0}`);
  process.exit(0);
}
const bare = index.filter((e) => (e.grown ?? 0) >= GROWN_AMONG_NAMES && !e.common && !(e.commons ?? []).length);
console.log(`${bare.length} species grown ${GROWN_AMONG_NAMES} times or more with no English name`);
const commonWords = new Map<string, number>();
for (const e of index) for (const c of [e.common, ...(e.commons ?? [])]) if (c) for (const w of c.toLowerCase().split(/[^a-z]+/)) if (w.length >= 4) commonWords.set(w, (commonWords.get(w) ?? 0) + 1);
let shown = 0;
for (const e of bare.sort((a, b) => (b.grown ?? 0) - (a.grown ?? 0))) {
  const words = new Set<string>();
  for (const o of [...(e.older ?? []), ...(e.spellings ?? []), ...(e.syn ?? [])]) for (const w of String(o).toLowerCase().split(/[^a-z]+/)) if (w.length >= 4) words.add(w);
  for (const w of words) {
    // A query that is a whole word of some English name, or the start of the older name's word that is one.
    for (const q of new Set([w, w.slice(0, 6), w.slice(0, 5)])) {
      if (!commonWords.has(q)) continue;
      const r = search(prepared, q) as unknown as Array<{ name?: string; e?: IndexEntry; entry?: IndexEntry }>;
      const names = r.slice(0, 4).map((x) => (x as { name?: string }).name ?? (x.e ?? x.entry)?.name ?? JSON.stringify(x).slice(0, 60));
      if (names[0] === e.name && r.length > 1) { console.log(`${q}\t${e.name} (grown ${e.grown})\tthen ${names.slice(1).join(' | ')}\tolder: ${(e.older ?? []).slice(0, 3).join('; ')}`); shown++; }
    }
  }
  if (shown >= 25) break;
}
