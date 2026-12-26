/**
 * Round 412: the English names two species or more show whole, read from an index, and what a rule for "neither leads"
 * would change. Reads only. `node --import tsx scripts/dev/r412-shared-names.ts <index.json> [name ...]`: with names, the
 * first hits of each and whether they stand level; without, the count over every shared name.
 */
import { readFileSync } from 'node:fs';
import { prepare, search, everydayFit, everydayLevel, holdsTheName, type Searchable } from '../../src/lib/core/search';
import { words } from '../../src/lib/core/postings';
type E = Searchable & { grown?: number };
const idx = JSON.parse(readFileSync(process.argv[2], 'utf8')) as E[];
const names = process.argv.slice(3);
const at = (h: E, q: string) => [h.common, ...(h.commons ?? [])].filter(Boolean).findIndex((n) => words(n!).join('') === words(q).join(''));
if (names.length) {
  const P = prepare(idx);
  for (const q of names) {
    const hits = search(P, q, 8);
    console.log(`== ${q}: ${everydayLevel(q, hits).map((h) => h.name).join(' = ') || 'the first leads'}`);
    for (const h of hits) console.log(`  ${h.name} | ${h.common} | grown ${h.grown} | at ${at(h, q)} | ${(h.commons ?? []).slice(0, 5).join('; ')}`);
  }
} else {
  const by = new Map<string, Set<E>>();
  for (const e of idx) for (const n of [e.common, ...(e.commons ?? [])]) if (n) { const k = words(n).join(' '); if (k.includes(' ')) (by.get(k) ?? by.set(k, new Set()).get(k)!).add(e); }
  const shared = [...by].filter(([, s]) => s.size > 1);
  let led = 0; const level: Array<[string, E[]]> = [];
  const lead: Array<{ k: string; a: E; b: E }> = [];
  for (const [k, s] of shared) {
    const hits = search(prepare([...s]), k, 30) as E[];
    if (!hits.length || !everydayFit(prepare([hits[0]])[0], words(k))) continue;
    led++;
    const l = everydayLevel(k, hits) as E[];
    if (l.length) level.push([k, l]);
    else { const b = hits.slice(1).filter((h) => holdsTheName(k, h)).sort((x, y) => (y.grown ?? 0) - (x.grown ?? 0))[0]; if (b) lead.push({ k, a: hits[0], b }); }
  }
  console.log(`${idx.length} species; ${shared.length} names of two words or more shown by two species or more; ${led} led by one; ${level.length} level`);
  const show = (x: E, k: string) => `${x.name} ${x.grown ?? 0} (${at(x, k) + 1})`;
  level.sort((a, b) => (b[1][0].grown ?? 0) - (a[1][0].grown ?? 0));
  for (const [k, l] of level.slice(0, 60)) console.log(`level  ${k}: ${l.map((x) => show(x, k)).join(' = ')}`);
  lead.sort((x, y) => (y.b.grown ?? 0) - (x.b.grown ?? 0));
  for (const { k, a, b } of lead.slice(0, 40)) console.log(`leads  ${k}: ${show(a, k)} > ${show(b, k)}`);
}
