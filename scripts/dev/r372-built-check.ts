// Round 372: the rule as built (`envelope`'s `keep`) on the proof's own pages: the old file's place offered to the new file's
// records. Counts what it kept and how far the average coldest night moved. Nothing is fetched.
//   node --import tsx scripts/dev/r372-built-check.ts <pages.json> <old points> <new points> <climate dir> [--shard i/n]
import { readFileSync, existsSync } from 'node:fs';
import { makeClimateProvider } from '../../src/lib/climate/provider';
import { keptSpotOf } from '../../src/lib/climate/kept-spot';
import type { PowerSeries } from '../../src/lib/climate/power';
import { fileGridSource } from '../file-grid';

const [list, oldFile, newFile, dir] = process.argv.slice(2), at = process.argv.indexOf('--shard');
const [i, n] = at < 0 ? [0, 1] : process.argv[at + 1].split('/').map(Number);
type Points = Record<string, Array<[number, number]>>;
const rd = <T>(f: string) => JSON.parse(readFileSync(f, 'utf8')) as T;
const olds = rd<Points>(oldFile), news = rd<Points>(newFile);
const powerCache = { get: async (id: string) => { const f = `${dir}/power-cache/${id}.json`; return existsSync(f) ? rd<PowerSeries>(f) : null; }, set: async () => {} };
const provider = makeClimateProvider({ grid: fileGridSource(`${dir}/climate.grid`, `${dir}/climate.json`), fetcher: (async () => ({ status: 'refused', detail: 'nothing is fetched' })) as never, powerCache: powerCache as never });
const t = { pages: 0, kept: 0, same: 0, known: 0, over2: 0, freshOver2: 0 };
for (const { key } of rd<Array<{ key: string }>>(list).filter((_, k) => k % n === i)) {
  if (!olds[key]?.length || !news[key]?.length) continue;
  const a = await provider.envelope(olds[key], { today: '2026-12-01' });
  if (a.status !== 'ok') continue;
  const b = await provider.envelope(news[key], { today: '2026-12-23', keep: keptSpotOf({ climate: a }) }), c = await provider.envelope(news[key]);
  if (b.status !== 'ok' || c.status !== 'ok') continue;
  t.pages++; if (b.chosen?.kept) t.kept++; if (b.cell === a.cell) t.same++;
  const low = (x: typeof a) => { const l = x.extremes?.lows?.t.filter((y): y is number => y != null); return l?.length ? l.reduce((s, y) => s + y, 0) / l.length : null; };
  const [la, lb, lc] = [low(a), low(b), low(c)];
  if (la != null && lb != null && lc != null) { t.known++; if (Math.abs(lb - la) > 2) t.over2++; if (Math.abs(lc - la) > 2) t.freshOver2++; }
}
console.log(JSON.stringify(t));
