// Round 374: the counts the reviewer asked for, from the fill's own list: node scripts/dev/r374-span-table.mjs <out.json>... [--index <index.json>]
import { readFileSync } from 'node:fs';
const at = process.argv.indexOf('--index'), files = process.argv.slice(2, at < 0 ? undefined : at);
const all = files.flatMap((f) => JSON.parse(readFileSync(f, 'utf8'))), left = all.filter((r) => r.left), rows = all.filter((r) => !r.left);
const by = (xs, f) => { const o = {}; for (const x of xs) { const k = f(x); (o[k] ??= []).push(x); } return o; };
const pc = (n) => `${n} (${((100 * n) / rows.length).toFixed(1)}%)`;
console.log(`pages ${all.length}; worked out ${rows.length}; left ${left.length}`, Object.fromEntries(Object.entries(by(left, (r) => r.left)).map(([k, v]) => [k, v.length])));
const kind = (r) => (r.span ? (r.alike.min != null ? 'span, ten or more' : 'span, two to nine') : r.line.replace(/: .*/, ''));
for (const [k, v] of Object.entries(by(rows, kind)).sort((a, b) => b[1].length - a[1].length)) console.log(`  ${k}: ${pc(v.length)}; e.g. ${v.slice(0, 4).map((r) => r.slug).join(', ')}`);
const sp = rows.filter((r) => r.span), w = sp.map((r) => r.alike.hi - r.alike.lo).sort((a, b) => a - b), q = (p) => w[Math.floor(w.length * p)]?.toFixed(1);
console.log(`span: median ${q(0.5)}, 90th ${q(0.9)}, widest ${w.at(-1)?.toFixed(1)}; a square still missing ${pc(rows.filter((r) => r.alike.read < r.alike.squares).length)}`);
const many = sp.filter((r) => r.alike.min != null), o = many.filter((r) => r.out);
console.log(`the figure outside its span: ${o.length} of ${many.length} with ten or more (${((100 * o.length) / many.length).toFixed(1)}%), ${((100 * o.length) / sp.length).toFixed(1)}% of all with a span; colder ${o.filter((r) => r.out === 'colder').length}, milder ${o.filter((r) => r.out === 'milder').length}; e.g. ${o.slice(0, 5).map((r) => r.slug).join(', ')}`);
const mv = rows.filter((r) => r.move), over = (i, t) => mv.filter((r) => Math.abs(r.move[i][1] - r.move[i][0]) > t).length;
console.log(`chosen afresh: ${mv.length} pages outside; another place ${mv.filter((r) => r.move.cell[0] !== r.move.cell[1]).length}; still outside ${mv.filter((r) => r.move.out).length}; another zone ${mv.filter((r) => r.move.zone[0] !== r.move.zone[1]).length}`);
for (const [k, w] of [['mean', 'average coldest night'], ['low', 'record low']]) console.log(`  ${w} moves over 1 °C ${over(k, 1)}, 2 °C ${over(k, 2)}, 5 °C ${over(k, 5)}, 10 °C ${over(k, 10)}`);
for (const r of [...mv].sort((a, b) => Math.abs(b.move.mean[1] - b.move.mean[0]) - Math.abs(a.move.mean[1] - a.move.mean[0])).slice(0, 20)) console.log(`  ${r.slug}: ${r.move.mean.join(' -> ')}; low ${r.move.low.join(' -> ')}; ${r.move.zone.join(' -> ')}; ${r.move.km} km; span ${r.alike.lo} to ${r.alike.hi}`);
// Reply 88: how many of the plants most grown (iNaturalist's observations marked captive or cultivated) are among them.
if (at > 0) {
  const g = JSON.parse(readFileSync(process.argv[at + 1], 'utf8')).filter((e) => e.grown > 0).sort((a, b) => b.grown - a.grown), of = new Map(mv.map((r) => [r.key, r])), far = (r) => Math.abs(r.move.mean[1] - r.move.mean[0]);
  console.log(`grown: ${g.length} species have a count`);
  for (const n of [100, 500, 1000, 5000]) { const x = g.slice(0, n).flatMap((e) => of.get(e.key) ?? []); console.log(`  of the ${n} most grown: ${x.length} move; over 2 °C ${x.filter((r) => far(r) > 2).length}, over 5 °C ${x.filter((r) => far(r) > 5).length}, another zone ${x.filter((r) => r.move.zone[0] !== r.move.zone[1]).length}`); }
  for (const e of g.filter((e) => of.has(e.key)).slice(0, 30)) { const r = of.get(e.key); console.log(`  ${e.name}${e.common ? ` (${e.common})` : ''}: ${r.move.mean.join(' -> ')}; ${r.move.zone.join(' -> ')}`); }
}
