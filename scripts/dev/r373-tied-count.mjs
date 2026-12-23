// Round 373: the pages' own count of places as near the middle (the envelope's words), against the weather squares those places
// stand in (`r373-fair-squares.ts`). Nothing is fetched.   node scripts/dev/r373-tied-count.mjs <corpus dir> <sq prefix>
import { readFileSync } from 'node:fs';
const [dir, pre] = process.argv.slice(2);
const rows = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => JSON.parse(readFileSync(`${pre}${i}.json`, 'utf8')));
const t = { pages: 0, extremes: 0, tied2: 0, oneSquare: 0, moved: 0, none: 0 }; const hist = [];
for (const r of rows) {
  const c = JSON.parse(readFileSync(`${dir}/${r.key}.json`, 'utf8')).climate; if (c?.status !== 'ok' || c.coarse) continue;
  t.pages++; if (!c.extremes) continue; t.extremes++;
  const m = /the (\d+) cells within 0\.5 °C of the nearest count as equally near/.exec(c.src.envelope); if (!m) { t.none++; continue; }
  t.tied2++; hist.push(r.squares.length); if (r.squares.length < 2) t.oneSquare++; if (/none of the/.test(c.src.envelope)) t.moved++;
}
hist.sort((a, b) => a - b); console.log(JSON.stringify(t), 'squares, median and 90th', hist[hist.length >> 1], hist[Math.floor(hist.length * 0.9)]);
