// Round 372: how far apart the equally typical places read, and whether their middle is steadier: node scripts/dev/r372-fair-places.mjs <out.json>...
import { readFileSync } from 'node:fs';
const rows = process.argv.slice(2).flatMap((f) => JSON.parse(readFileSync(f, 'utf8')));
const why = {}; for (const r of rows) for (const w of r.why) why[w || 'kept'] = (why[w || 'kept'] ?? 0) + 1;
console.log('the place:', why);
const pct = (k, n) => `${k} of ${n} (${((100 * k) / n).toFixed(1)}%)`;
const many = rows.filter((r) => r.spread.places > 1), known = rows.filter((r) => r.spread.known > 1);
console.log(`pages ${rows.length}; with two or more equally typical places ${many.length}; figures on the PC for two or more ${known.length}; all of them known ${many.filter((r) => r.spread.known === r.spread.places).length}`);
for (const t of [2, 3, 5]) console.log(`places differ by more than ${t} °C: ${pct(known.filter((r) => r.spread.range > t).length, known.length)} of pages with two or more known; ${pct(known.filter((r) => r.spread.range > t).length, rows.length)} of all at least`);
const m = rows.flatMap((r) => r.fair).filter((f) => f.mid).map((f) => Math.abs(f.mid[1] - f.mid[0]));
for (const t of [1, 2, 5]) console.log(`the middle of the equally typical places moves more than ${t} °C: ${pct(m.filter((x) => x > t).length, m.length)}`);
