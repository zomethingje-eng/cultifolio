/**
 * Round 290 (DATA-1's step 0): the first lines of a downloaded file, to see what it holds before any count is written
 * (the hand-off's part 2: "Open it first"). Reads; writes nothing; runs nothing from the file.
 *
 *   npx tsx scripts/dev/r290-peek.ts <file> [--member <name in a zip>] [--sheet <name>] [--lines 8] [--grep <text>]
 *
 * A .zip: its member (whole, in memory: use scripts/dev/r290-zip-head.mjs for an archive of gigabytes). An .xlsx: its
 * sheets with their sizes, and the first rows of each (or of --sheet). Anything else: its first lines as text.
 */
import { readFileSync } from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';
import { readWorkbook } from '../size/xlsx';

const args = process.argv.slice(2);
const opt = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const file = args[0];
const LINES = Number(opt('--lines') ?? 8), member = opt('--member'), sheet = opt('--sheet'), grep = opt('--grep');
if (!file) { console.error('usage: npx tsx scripts/dev/r290-peek.ts <file> [--member <name>] [--sheet <name>] [--lines N] [--grep <text>]'); process.exit(2); }

const show = (text: string) => {
  const all = text.split(/\r?\n/);
  const ls = grep ? all.filter((l, i) => i === 0 || l.includes(grep)) : all;
  console.log(`  ${all.length.toLocaleString('en-GB')} lines${grep ? `, ${ls.length - 1} holding "${grep}"` : ''}`);
  for (const l of ls.slice(0, LINES)) console.log(`  ${l.length > 700 ? `${l.slice(0, 700)} …` : l}`);
};

if (/\.xlsx$/i.test(file)) {
  const wb = readWorkbook(readFileSync(file), sheet ? [sheet] : undefined);
  for (const [name, rows] of wb) {
    console.log(`sheet "${name}": ${rows.length.toLocaleString('en-GB')} rows, ${Math.max(0, ...rows.slice(0, 50).map((r) => r.length))} columns`);
    const ls = grep ? rows.filter((r, i) => i === 0 || r.some((c) => c.includes(grep))) : rows;
    for (const r of ls.slice(0, LINES)) console.log(`  ${r.join(' | ').slice(0, 900)}`);
  }
} else if (/\.zip$/i.test(file)) {
  const z = unzipSync(readFileSync(file), { filter: (f) => (member ? f.name === member : false) });
  if (!member || !z[member]) { console.error(`give --member: one of the names scripts/dev/r290-zip-head.mjs lists${member ? ` (no ${member})` : ''}`); process.exit(2); }
  console.log(`${file} » ${member}: ${z[member].length.toLocaleString('en-GB')} B`);
  show(strFromU8(z[member]));
} else {
  const b = readFileSync(file);
  console.log(`${file}: ${b.length.toLocaleString('en-GB')} B`);
  show(b.toString('utf8'));
}
