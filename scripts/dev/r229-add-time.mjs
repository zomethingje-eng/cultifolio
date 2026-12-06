// Round 229 (docs/REVIEW-ROUND-229.md): sums tests/e2e/r229m-add-time.spec.ts's lines ("R229 {…}") from a Playwright log.
//   node scripts/dev/r229-add-time.mjs <log> [<label>]
// For each engine, over its runs: the median and the worst of the wall time from the press to the address (Playwright's
// clock), of the router's push of the address (the page's clock, from the press), of the last write's completion, and of
// the last script file fetched after the press or still arriving from before it; and the count of runs that fetched code
// after the press. Prints what it read and what it found (rule 6).
import { readFileSync } from 'node:fs';

const [file, label = file] = process.argv.slice(2);
if (!file) { console.error('usage: node scripts/dev/r229-add-time.mjs <log> [<label>]'); process.exit(2); }
const rows = readFileSync(file, 'utf8').split(/\r?\n/).flatMap((l) => { const i = l.indexOf('R229 {'); return i < 0 ? [] : [JSON.parse(l.slice(i + 5))]; });
console.log(`r229: read ${file}: ${rows.length} runs`);
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
const worst = (a) => (a.length ? Math.max(...a) : null);
const pick = (a, f) => a.map(f).filter((x) => x != null);
for (const engine of [...new Set(rows.map((r) => r.engine))].sort()) {
  const r = rows.filter((x) => x.engine === engine);
  const cols = {
    wall: pick(r, (x) => x.wall),
    pushed: pick(r, (x) => x.pushed),
    lastWrite: pick(r, (x) => (x.tx.length ? Math.max(...x.tx.map((t) => t.done ?? Infinity)) : null)),
    writes: pick(r, (x) => x.tx.length),
    code: pick(r, (x) => Math.max(x.codeAfterEnd ?? 0, x.codeLateEnd ?? 0) || null)
  };
  const line = Object.entries(cols).map(([k, v]) => `${k} ${med(v)}/${worst(v)}`).join(', ');
  console.log(`${label} ${engine} (${r.length} runs, median/worst ms): ${line}; code fetched after the press in ${r.filter((x) => x.codeAfter).length}`);
}
