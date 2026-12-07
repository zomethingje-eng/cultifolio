// Round 235 (docs/REVIEW-ROUND-235.md): sums tests/e2e/r235m-plant-write.spec.ts's "R235 {…}" lines from a run's output
// (a file, or stdin): per engine and cold or warm, the median and worst of the plant's transaction and its parts, and its
// requests by method and store with their mean answer time.
// node scripts/dev/r235-plant-write.mjs <output file>
import { readFileSync } from 'node:fs';
const text = readFileSync(process.argv[2] ?? 0, 'utf8');
const rows = text.split(/\r?\n/).map((l) => /R235 (\{.*\})\s*$/.exec(l)).filter(Boolean).map((m) => JSON.parse(m[1]));
const groups = new Map();
for (const r of rows) { const k = `${r.engine} ${r.run}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
const mw = (a) => `${med(a)} / ${Math.max(...a)}`;
console.log('engine run | n | plant tx (ms, median / worst) | reads n, span | writes n, span | commit | push after it');
for (const [k, g] of [...groups].sort()) {
  const p = g.map((r) => r.plant);
  console.log(`${k} | ${g.length} | ${mw(p.map((x) => x.took))} | ${med(p.map((x) => x.reads))}, ${mw(p.map((x) => x.readSpan))} | ${med(p.map((x) => x.writes))}, ${mw(p.map((x) => x.writeSpan))} | ${mw(p.map((x) => x.commit))} | ${mw(g.map((r) => r.pushedAfterPlant))}`);
}
console.log('\nrequests in the plant tx, by method and store: count, mean answer ms (median over runs)');
for (const [k, g] of [...groups].sort()) {
  const keys = new Set(g.flatMap((r) => Object.keys(r.plant.by)));
  console.log(`${k}: ` + [...keys].sort().map((s) => `${s} ${med(g.map((r) => r.plant.by[s]?.n ?? 0))}x ${med(g.map((r) => r.plant.by[s]?.answer ?? 0))}`).join('; '));
}
console.log('\nevery read-write transaction after the press (first run of each):');
for (const [k, g] of [...groups].sort()) console.log(`${k}: ` + g[0].txs.map((t) => `${t.stores} ${t.begun}→${t.done} (${t.requests})`).join(' | ') + ` | pushed ${g[0].pushed}`);
const pace = text.split(/\r?\n/).map((l) => /R235P (\{.*\})\s*$/.exec(l)).filter(Boolean).map((m) => JSON.parse(m[1]));
if (pace.length) {
  console.log('\nthe engine\'s own pace on a scratch database (ms, median): a 1 ms timer; a read awaited one by one; a put of 60 at once');
  const by = new Map();
  for (const p of pace) { if (!by.has(p.engine)) by.set(p.engine, []); by.get(p.engine).push(p); }
  for (const [e, g] of [...by].sort()) console.log(`${e} | ${med(g.map((x) => x.timer))} | ${med(g.map((x) => x.read))} | ${med(g.map((x) => x.put))}`);
}
