// Round 374 (the owner's yes of 23 December 2026): NASA POWER's daily series for the squares that hold a page's typical places and
// are not on the PC, asked by the site's own fetcher at its own pace (2.1 s between requests), the squares most pages need first.
// A square already held is not asked. Run again, it goes on where it stopped. It stops at a refusal that a wait does not mend, and under 15 GB free.
//   node --import tsx scripts/dev/r374-power-fill.ts <squares prefix> <climate dir> <log> [--max n]
import { readFileSync, writeFileSync, renameSync, existsSync, appendFileSync, statfsSync } from 'node:fs';
import { makeFetcher } from '../../src/lib/dossier/fetch';
import { fetchPowerSeries, powerCell } from '../../src/lib/climate/power';

const [pre, dir, log] = process.argv.slice(2), mx = process.argv.indexOf('--max');
const need = new Map<string, number>();
for (let i = 0; i < 8; i++) for (const r of JSON.parse(readFileSync(`${pre}${i}.json`, 'utf8')) as Array<{ squares: string[]; missing: string[] }>) if (r.squares.length > 1) for (const s of r.missing) need.set(s, (need.get(s) ?? 0) + 1);
const file = (id: string) => `${dir}/power-cache/${id}.json`;
const list = [...need].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([id]) => id).filter((id) => !existsSync(file(id))).slice(0, mx < 0 ? undefined : Number(process.argv[mx + 1]));
const say = (x: string) => { const l = `${new Date().toISOString().slice(0, 19)}Z  ${x}`; console.log(l); appendFileSync(log, l + '\n'); };
say(`${need.size} squares needed, ${list.length} to ask`);
const f = makeFetcher(), t = { ok: 0, none: 0, failed: 0 }; let at = 0, run = 0, stop = '';
async function worker() {
  while (at < list.length && !stop) {
    const id = list[at++], [lat, lon] = id.split('_').map(Number);
    if (powerCell(lat, lon).id !== id) { stop = `the square ${id} is not read back as itself`; return; }
    const r = await fetchPowerSeries(f, lat, lon);
    if (r.status === 'ok') { const tmp = `${file(id)}.${process.pid}.tmp`; writeFileSync(tmp, JSON.stringify(r.data)); renameSync(tmp, file(id)); t.ok++; run = 0; }
    else if (r.status === 'none') { t.none++; say(`${id}: none`); }
    else {
      t.failed++; run++; say(`${id}: ${r.status}, ${'detail' in r ? r.detail : ''}`);
      if (run % 5 === 0) { if (run >= 30) { stop = '30 failures in a row'; return; } await new Promise((g) => setTimeout(g, 11 * 60_000)); }
    }
    const done = t.ok + t.none + t.failed;
    if (done % 250 === 0) { const s = statfsSync(dir), gb = (s.bavail * s.bsize) / 1e9; say(`${done} of ${list.length}: ${t.ok} read, ${t.none} none, ${t.failed} failed; ${gb.toFixed(0)} GB free`); if (gb < 15) stop = 'under 15 GB free'; }
  }
}
await Promise.all([worker(), worker(), worker()]);
say(`${stop ? `stopped: ${stop}` : 'done'}; ${JSON.stringify(t)}, ${list.length - t.ok - t.none} left`);
process.exit(stop || t.failed ? 1 : 0);
