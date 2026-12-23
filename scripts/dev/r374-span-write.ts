// Round 374: puts the spans `r374-span-fill.ts` worked out into the pages, `climate.alike` alone. A page built again since, or at another
// spot, is left and counted. Without --write it only counts. A second run writes nothing.
//   node --import tsx scripts/dev/r374-span-write.ts <corpus dir> <out.json>... [--write]
import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';
import type { Alike } from '../../src/lib/climate/alike';

const write = process.argv.includes('--write'), [dir, ...lists] = process.argv.slice(2).filter((a) => a !== '--write');
const n = { written: 0, same: 0, 'built again': 0, 'another spot': 0, gone: 0 };
for (const l of lists) for (const r of JSON.parse(readFileSync(l, 'utf8')) as Array<{ key: string; built: string; cell: string; alike?: Alike }>) {
  if (!r.alike) continue;
  const f = `${dir}/${r.key}.json`;
  if (!existsSync(f)) { n.gone++; continue; }
  const d = JSON.parse(readFileSync(f, 'utf8'));
  if (d.built !== r.built) { n['built again']++; continue; }
  if (d.climate?.cell !== r.cell) { n['another spot']++; continue; }
  if (JSON.stringify(d.climate.alike) === JSON.stringify(r.alike)) { n.same++; continue; }
  n.written++;
  if (!write) continue;
  d.climate.alike = r.alike;
  const tmp = `${f}.${process.pid}.tmp`; writeFileSync(tmp, JSON.stringify(d)); renameSync(tmp, f);
}
console.log(write ? 'written' : 'counted only', JSON.stringify(n));
