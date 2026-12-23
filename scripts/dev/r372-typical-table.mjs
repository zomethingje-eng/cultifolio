// Round 372: the shards of `r372-typical-proof.ts` as one table: node scripts/dev/r372-typical-table.mjs <out.json>...
import { readFileSync } from 'node:fs';
const rows = process.argv.slice(2).flatMap((f) => JSON.parse(readFileSync(f, 'utf8')));
const q = (xs, p) => { const s = [...xs].sort((a, b) => a - b), i = (s.length - 1) * p, l = Math.floor(i); return s.length ? s[l] + ((s[l + 1] ?? s[l]) - s[l]) * (i - l) : NaN; };
console.log(`${rows.length} pages; today's rule gives the page's own spot: before ${rows.filter((r) => r.agree[0]).length}, now ${rows.filter((r) => r.agree[1]).length}`);
for (const [label, set] of [['the pages that moved', rows.filter((r) => r.test)], ['the pages that did not', rows.filter((r) => !r.test)]]) {
  console.log(`\n${label}: ${set.length}\nrule       pairs  no POWER  >2 °C       >5 °C      p50   p90   p99   same spot  >1000 km  off: cold p50/p90  warm p50/p90`);
  for (const r of Object.keys(set[0]?.moves ?? {})) {
    const g = set.flatMap((x) => x.moves[r]), m = g.filter((x) => x.low).map((x) => Math.abs(x.low[1] - x.low[0])), n = (t) => { const k = m.filter((x) => x > t).length; return `${k} (${((100 * k) / m.length).toFixed(1)}%)`; };
    const c = set.map((x) => Math.abs(x.moves[r][0].off[0])), w = set.map((x) => Math.abs(x.moves[r][0].off[1]));
    console.log(`${r.padEnd(24)} ${String(g.length).padStart(6)} ${String(g.length - m.length).padStart(8)}  ${n(2).padEnd(12)}${n(5).padEnd(11)}${[0.5, 0.9, 0.99].map((p) => q(m, p).toFixed(1).padStart(5)).join(' ')}  ${`${((100 * g.filter((x) => x.same).length) / g.length).toFixed(0)}%`.padStart(8)} ${String(g.filter((x) => x.km > 1000).length).padStart(9)}   ${q(c, 0.5).toFixed(1)}/${q(c, 0.9).toFixed(1)}            ${q(w, 0.5).toFixed(1)}/${q(w, 0.9).toFixed(1)}`);
  }
}
