// Round 374: every weather cell on the PC, its mean yearly lowest night at its own height (`squareLowOf`), into one small file a count reads in place
// of 44 years of days a cell. Cells already in <out.json> are kept; a cell on the PC is never rewritten. Nothing is asked of a source.
//   node --import tsx scripts/dev/r374-square-lows.ts <power-cache dir> <out.json> <i/n>
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { squareLowOf } from '../../src/lib/climate/provider';
import type { PowerSeries } from '../../src/lib/climate/power';
const [dir, out, shard] = process.argv.slice(2), [i, n] = shard.split('/').map(Number);
const was: Record<string, unknown> = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : {};
readdirSync(dir).filter((f) => f.endsWith('.json')).sort().forEach((f, k) => {
  const id = f.slice(0, -5);
  if (k % n !== i || id in was) return;
  try { was[id] = squareLowOf(JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) as PowerSeries); } catch { console.log(`not read: ${f}`); }
});
writeFileSync(out, JSON.stringify(was));
console.log(`${Object.keys(was).length} cells`);
