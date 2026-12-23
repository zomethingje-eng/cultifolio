// Round 374 (the reviewer's reply 89): the pages outside their span chosen afresh by two rules, side by side, from the fill's lists.
//   node scripts/dev/r374-two-rules.mjs <index.json> <rule A lists,...> <rule B lists,...>
import { readFileSync } from 'node:fs';
const [ix, a, b] = process.argv.slice(2), read = (l) => l.split(',').flatMap((f) => JSON.parse(readFileSync(f, 'utf8')));
const all = read(a), A = new Map(all.filter((r) => r.move).map((r) => [r.key, r])), B = new Map(read(b).filter((r) => r.move).map((r) => [r.key, r]));
const index = JSON.parse(readFileSync(ix, 'utf8')), name = new Map(index.map((e) => [e.key, e])), keys = [...A.keys()].filter((k) => B.has(k));
const far = (r) => Math.abs(r.move.mean[1] - r.move.mean[0]), mid = (r) => (r.alike.lo + r.alike.hi) / 2, off = (r, i) => Math.abs(r.move.mean[i] - mid(r));
const step = (z) => parseInt(z, 10) * 2 + (z.endsWith('b') ? 1 : 0), q = (x, p) => [...x].sort((m, n) => m - n)[Math.floor(x.length * p)].toFixed(1);
const grown = index.filter((e) => e.grown > 0).sort((m, n) => n.grown - m.grown);
console.log(`${keys.length} pages in both lists`);
for (const [n, M] of [['rule 2', A], ['the middle', B]]) {
  const r = keys.map((k) => M.get(k));
  console.log(`${n}: another place ${r.filter((x) => x.move.cell[0] !== x.move.cell[1]).length}; moves over 2 °C ${r.filter((x) => far(x) > 2).length}, 5 °C ${r.filter((x) => far(x) > 5).length}, 10 °C ${r.filter((x) => far(x) > 10).length}; another zone ${r.filter((x) => x.move.zone[0] !== x.move.zone[1]).length} (two half-zones or more ${r.filter((x) => Math.abs(step(x.move.zone[0]) - step(x.move.zone[1])) > 1).length}); from the middle ${q(r.map((x) => off(x, 0)), 0.5)} -> ${q(r.map((x) => off(x, 1)), 0.5)}, 90th ${q(r.map((x) => off(x, 0)), 0.9)} -> ${q(r.map((x) => off(x, 1)), 0.9)}, over 2 °C from it ${r.filter((x) => off(x, 1) > 2).length}; still outside ${r.filter((x) => x.move.out).length}; median move ${q(r.map(far), 0.5)}`);
  for (const m of [100, 500, 1000, 5000]) { const x = grown.slice(0, m).flatMap((e) => M.get(e.key) ?? []); console.log(`  of the ${m} most grown: ${x.length}; over 2 °C ${x.filter((y) => far(y) > 2).length}, 5 °C ${x.filter((y) => far(y) > 5).length}, another zone ${x.filter((y) => y.move.zone[0] !== y.move.zone[1]).length}`); }
}
const line = (r) => `${r.slug}${name.get(r.key)?.common ? ` (${name.get(r.key).common})` : ''}: ${r.move.mean.map((x) => x.toFixed(1)).join(' -> ')}; low ${r.move.low.map((x) => x.toFixed(1)).join(' -> ')}; ${r.move.zone.join(' -> ')}; span ${r.alike.lo} to ${r.alike.hi}`;
console.log('the twenty largest by the middle:'); for (const r of keys.map((k) => B.get(k)).sort((x, y) => far(y) - far(x)).slice(0, 20)) console.log('  ' + line(r));
console.log('the most grown by the middle:'); for (const e of grown.filter((e) => B.has(e.key)).slice(0, 20)) console.log('  ' + line(B.get(e.key)));
const few = all.filter((r) => r.span && r.alike.min == null), wide = few.filter((r) => r.alike.hi - r.alike.lo > 5), end = wide.filter((r) => { const m = Math.round(r.meanC * 10) / 10; return m <= r.alike.lo || m >= r.alike.hi; });
console.log(`two to nine squares: ${few.length} pages; a span wider than 5 °C ${wide.length}; the figure at its lowest or highest ${end.length}, ${end.filter((r) => grown.slice(0, 1000).some((e) => e.key === r.key)).length} of them among the 1,000 most grown`);
