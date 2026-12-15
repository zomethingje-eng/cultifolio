// The owner's decision of 14 December 2026: for the first week of daily runs at 07:00 UTC (15 to 21 December), each run's
// GBIF 429 answers, Wikidata 502s and total time beside the week of 00:00 runs before it. Reads corpus-step.log only and
// writes nothing.
//
//   node scripts/dev/daily-run-figures.mjs [--from 2026-12-08]
//
// A run is the lines from a "step 1 of 14: dossier --grow" header to the next "the day's run is done". Counted in it:
// "api.gbif.org 429" (each 429 answer GBIF gave, retried or not), "query.wikidata.org 502" (each line naming a 502 from
// Wikidata's query service), and the minutes from the first header to the done line. The grow step's minutes are given
// apart: the grow is where GBIF's search is asked most.
import { readFileSync } from 'node:fs';

const from = (() => { const i = process.argv.indexOf('--from'); return i > 0 ? process.argv[i + 1] : '2026-12-08'; })();
const lines = readFileSync('corpus-step.log', 'utf8').split('\n');
const at = (l) => { const m = /^=== (\d{4}-\d{2}-\d{2}) (\d{2}):(\d{2}):(\d{2})/.exec(l); return m ? { day: m[1], t: Date.parse(`${m[1]}T${m[2]}:${m[3]}:${m[4]}Z`) } : null; };
const runs = [];
let run = null;
for (const l of lines) {
  if (/^=== .* step 1 of 14: dossier --grow/.test(l)) { const a = at(l); run = { day: a.day, start: a.t, g429: 0, w502: 0, growEnd: null }; continue; }
  if (!run) continue;
  if (run.growEnd === null && /^=== .* step 3 of 14:/.test(l)) run.growEnd = at(l).t;
  if (l.includes('api.gbif.org 429')) run.g429 += (l.match(/api\.gbif\.org 429/g) || []).length;
  if (l.includes('query.wikidata.org 502')) run.w502++;
  if (/^=== .* the day's run is done/.test(l)) { run.end = at(l).t; runs.push(run); run = null; }
}
const hm = (ms) => `${Math.floor(ms / 3_600_000)} h ${String(Math.round((ms % 3_600_000) / 60_000)).padStart(2, '0')} min`;
console.log('run of      start (UTC)  GBIF 429s  Wikidata 502s  grow and build  total');
for (const r of runs.filter((r) => r.day >= from)) {
  const start = new Date(r.start).toISOString().slice(11, 16);
  console.log(`${r.day}  ${start}        ${String(r.g429).padStart(9)}  ${String(r.w502).padStart(13)}  ${(r.growEnd ? hm(r.growEnd - r.start) : '?').padStart(14)}  ${hm(r.end - r.start)}`);
}
if (run) console.log(`${run.day}  (running)`);
