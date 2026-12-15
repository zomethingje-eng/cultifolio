/**
 * The size row's one rule, counted over the whole table (round 264; the owner's answers of 14 December 2026, item 1 "Your
 * rec" and item 2). Lists; changes no value and draws nothing on a page.
 *
 * What the row shows (SIZE.md 91, SIZE-2 104, SIZE-3 108, the owner's decisions of 12 December, and round 264):
 *   - the order (`ROW_ORDER`, scripts/size/size-lib.ts): CactEcoDB and PalmTraits; the e-Flora's sentence; AusTraits;
 *     TRY's global mean; TRY 55040's stated maxima (A); the tallest measured (B). The first is the row, the rest "Also:".
 *   - AusTraits says "in Australia" where Kew has the species native beyond Australia (round 255, decision 2); such a
 *     figure contradicts nothing.
 *   - the one rule (`sizeRule`): a figure more than twice a maximum another source states, with no regional words, is an
 *     outright contradiction, and the lower-ranked source's figure is not shown and is listed. Round 262's rule (A not
 *     shown where under half the mean) is this rule, A ranking below the mean.
 *   - a figure the Corrections record withholds (corrections/corrections.json, `done: "withheld"`) is not in the table:
 *     size-table.ts leaves it out of size-statements.tsv, and this leaves out A's and B's here.
 * The means are the global file's; the stated maxima CactEcoDB's, PalmTraits' stems (a leaf blade is not a height),
 * AusTraits' and A's; B the tallest of five or more plants measured. A quoted sentence is not read for a figure.
 *
 * It writes, the most grown first:
 *   <size>/size-rule-held.tsv     every figure the rule does not show: the page, the figure, the one it contradicts, why
 *   <size>/size-rule-changes.tsv  every page whose figures shown differ from the row as planned before round 264 (A not
 *                                 shown where under half the mean, nothing else held, A and B before the mean)
 * and prints the counts of pages that change: a figure shown or not, the row itself, the order of "Also:" only.
 *
 *   npx tsx scripts/size-mean-check.ts --size bulk/size/r264 --a bulk/size/r264-try55040 --index static/s/v3/index.json --bulk bulk [--corrections corrections/corrections.json]
 */
import { readFileSync, writeFileSync, createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { sizeRule, applyWithheld, withheldOf, ROW_NAMES, type Figure, type RowSource } from './size/size-lib';

const arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const SIZE = arg('--size', 'bulk/size/r264'), A = arg('--a', 'bulk/size/r264-try55040'), INDEX = arg('--index', 'static/s/v3/index.json'), BULK = arg('--bulk', 'bulk');
const CORRECTIONS = arg('--corrections', 'corrections/corrections.json');

const tsv = (p: string) => { const l = readFileSync(p, 'utf8').split('\n').filter(Boolean); const h = l[0].split('\t'); return l.slice(1).map((x) => { const c = x.split('\t'); return Object.fromEntries(h.map((k, i) => [k, c[i] ?? ''])) as Record<string, string>; }); };
const TO_M: Record<string, number> = { m: 1, cm: 0.01, mm: 0.001 };
const m = (v: string, unit: string) => { const n = Number(v); return Number.isFinite(n) && n > 0 && unit in TO_M ? n * TO_M[unit] : null; };

type Fig = Figure & { text: string };
type Tsv = Record<string, string> & { key: string; source: string; unit: string; value: string };

async function main() {
  const index = JSON.parse(readFileSync(INDEX, 'utf8')) as Array<{ key: string; slug: string; name: string; grown?: number }>;
  const grown = new Map(index.map((e) => [e.key, e.grown ?? 0] as const));
  const keyOf = new Map(index.map((e) => [e.slug, e.key] as const));
  const size = tsv(`${SIZE}/size-statements.tsv`);
  // A's and B's figures, less those the Corrections record withholds (size-table.ts has left out its own sources' already).
  const withheld = withheldOf(JSON.parse(readFileSync(CORRECTIONS, 'utf8')));
  const aRows: Tsv[] = tsv(`${A}/a-stated.tsv`).map((r) => ({ ...r, key: r.key, source: 'try55040-a', unit: r.unit || 'm', value: r.max }));
  const bRows: Tsv[] = tsv(`${A}/b-measured.tsv`).map((r) => ({ ...r, key: r.key, source: 'try55040-b', unit: r.unit || 'm', value: r.value }));
  const aw = applyWithheld(aRows, withheld, (s) => keyOf.get(s), new Set(['try55040-a']));
  const bw = applyWithheld(bRows, withheld, (s) => keyOf.get(s), new Set(['try55040-b']));
  const problems = [...aw.problems, ...bw.problems];
  if (problems.length) { for (const p of problems) console.error(`size-mean-check: ${p}`); process.exit(1); }
  // Native beyond Australia (Kew's level-2 region 50), for AusTraits' words.
  const want = new Set(size.filter((r) => r.source === 'austraits').map((r) => r.key.slice(1)));
  const beyond = new Set<string>();
  { let h: Record<string, number> | null = null; const rl = createInterface({ input: createReadStream(`${BULK}/wcvp_distribution.csv`, { encoding: 'utf8' }), crlfDelay: Infinity });
    for await (const l of rl) { const c = l.split('|'); if (!h) { h = Object.fromEntries(c.map((k, i) => [k, i])); continue; } const id = c[h.plant_name_id]; if (want.has(id) && c[h.introduced] === '0' && c[h.location_doubtful] === '0' && c[h.region_code_l2] !== '50') beyond.add(`k${id}`); } }
  const figs = new Map<string, { page: string; f: Fig[] }>();
  const add = (key: string, page: string, f: Fig) => { const x = figs.get(key) ?? { page, f: [] }; x.f.push(f); figs.set(key, x); };
  for (const r of size) {
    const max = r.max || r.value;
    if (r.source === 'try') add(r.key, r.page, { source: 'try', kind: 'mean', metres: m(r.value, r.unit), text: `${r.value} m · a species mean of wild plants · TRY` });
    else if (r.source === 'cactecodb') add(r.key, r.page, { source: 'cactecodb', kind: 'maximum', metres: m(max, r.unit), text: `${r.value} cm · the tallest a mature plant is recorded · CactEcoDB` });
    else if (r.source === 'palmtraits') { const stem = r.basis.startsWith('stem'); add(r.key, r.page, { source: 'palmtraits', kind: stem ? 'maximum' : 'other', metres: m(r.value, r.unit), text: `${stem ? 'stem to' : 'leaf blade to'} ${r.value} m${/climbing palm/.test(r.basis) ? ' long' : ''} · PalmTraits 1.0` }); }
    else if (r.source === 'austraits') { const reg = beyond.has(r.key) ? 'in Australia' : ''; add(r.key, r.page, { source: 'austraits', kind: 'maximum', metres: m(max, r.unit), ...(reg ? { regional: reg } : {}), text: `${r.min ? `${r.min} to ${max}` : `to ${max}`} m${reg ? ' in Australia' : ''} · from specimens and floras · AusTraits` }); }
    else if (r.source === 'eflora') add(r.key, r.page, { source: 'eflora', kind: 'other', metres: null, text: `"${r.value.slice(0, 90)}${r.value.length > 90 ? '…' : ''}" · e-Flora of South Africa` });
  }
  for (const r of aw.kept) add(r.key, r.page, { source: 'try55040-a', kind: 'maximum', metres: m(r.max, r.unit), text: `${r.min ? `${r.min} to ${r.max}` : `to ${r.max}`} m · as ${r.dataset.trim()} gives it · via TRY` });
  for (const r of bw.kept) add(r.key, r.page, { source: 'try55040-b', kind: 'measured', metres: m(r.value, r.unit), text: `${r.value} m · the tallest of ${r.plants} plants measured in its native range · ${r.dataset.trim()}, via TRY` });
  // The row as planned before round 264, for the count of pages that change: A not shown where under half the mean, and
  // nothing else held, in that plan's order (A and B before the mean).
  const OLD_ORDER: RowSource[] = ['cactecodb', 'palmtraits', 'eflora', 'austraits', 'try55040-a', 'try55040-b', 'try'];
  const before = (f: Fig[]) => { const mean = f.find((x) => x.kind === 'mean')?.metres ?? null; return f.filter((x) => !(x.source === 'try55040-a' && x.metres !== null && mean !== null && x.metres < mean / 2)).sort((a, b) => OLD_ORDER.indexOf(a.source) - OLD_ORDER.indexOf(b.source)); };
  const kindOf = (h: { fig: Fig; by: Fig }) => `${ROW_NAMES[h.fig.source]} ${h.fig.kind} against ${ROW_NAMES[h.by.source]} ${h.by.kind}`;
  const heldLines: Array<[number, string]> = [];
  const changeLines: Array<[number, string]> = [];
  const byKind = new Map<string, number>();
  let pagesHeld = 0, shownChanged = 0, rowChanged = 0, orderOnly = 0;
  for (const [key, { page, f }] of figs) {
    const g = grown.get(key) ?? 0;
    const { shown, held } = sizeRule(f);
    if (held.length) pagesHeld++;
    for (const h of held) { heldLines.push([g, [page, g, h.fig.text, h.by.text, h.why].join('\t')]); byKind.set(kindOf(h), (byKind.get(kindOf(h)) ?? 0) + 1); }
    const old = before(f);
    const was = old.map((x) => x.text), now = shown.map((x) => x.text);
    if (was.join('\n') === now.join('\n')) continue;
    const sameSet = was.length === now.length && was.every((t) => now.includes(t));
    if (sameSet) orderOnly++; else shownChanged++;
    if (was[0] !== now[0]) rowChanged++;
    changeLines.push([g, [page, g, sameSet ? 'order' : 'shown', now[0] ?? '', now.slice(1).join(' | '), was[0] ?? '', was.slice(1).join(' | '), held.map((h) => h.why).join(' | ')].join('\t')]);
  }
  const sorted = (l: Array<[number, string]>) => l.sort((a, b) => b[0] - a[0] || (a[1] < b[1] ? -1 : 1)).map((x) => x[1]);
  writeFileSync(`${SIZE}/size-rule-held.tsv`, ['page\tgrown\tnot shown\tthe figure it contradicts\twhy', ...sorted(heldLines)].join('\n') + '\n');
  writeFileSync(`${SIZE}/size-rule-changes.tsv`, ['page\tgrown\tchange\tthe row\tAlso:\tthe row before\tAlso: before\twhat is not shown', ...sorted(changeLines)].join('\n') + '\n');
  console.log(`size-mean-check: read ${SIZE}/size-statements.tsv (${size.length} rows), ${A}/a-stated.tsv (${aw.kept.length} kept, ${aw.withheld.length} withheld), b-measured.tsv (${bw.kept.length} kept, ${bw.withheld.length} withheld); ${figs.size} pages with a figure`);
  console.log(`  the one rule: ${heldLines.length} figures not shown on ${pagesHeld} pages; by kind: ${[...byKind].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ')}`);
  console.log(`  pages that change from the row as planned before round 264: ${shownChanged + orderOnly}; ${shownChanged} show other figures, ${orderOnly} the same in another order; the row itself changes on ${rowChanged}`);
  console.log(`  not compared: AusTraits maxima worded "in Australia" (native beyond Australia: ${beyond.size} species); quoted sentences; palm leaf blades`);
  console.log(`  → ${SIZE}/size-rule-held.tsv, ${SIZE}/size-rule-changes.tsv, the most grown first`);
}
main().catch((e) => { console.error(e); process.exit(1); });
