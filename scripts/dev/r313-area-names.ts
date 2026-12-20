/**
 * Round 313 (D54, D57): Kew's names of its level-3 areas, read from the checklist's distribution file, written as one
 * line a code and its name (fixtures/kew-area-names.txt). The site's two tables of area names (src/lib/dossier/tdwg3.json
 * and src/lib/browse/tdwg-levels.json's level 3) take their names from it, and r313a holds all 369 to it. The file is
 * committed because Kew's file (141 MB) is on the PC only.
 *
 *   npx tsx scripts/dev/r313-area-names.ts <wcvp_distribution.csv> "<release words>" [out]
 *
 * Reads only the two columns `area_code_l3` and `area`. Stops, writing nothing, when a code has two spellings or a
 * name two codes: the rule is one name a code, and a second spelling is a choice for a person, not this script.
 */
import { createReadStream, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';

const [file, release, out = 'fixtures/kew-area-names.txt'] = process.argv.slice(2);
if (!file || !release) { console.error('usage: r313-area-names.ts <wcvp_distribution.csv> "<release words>" [out]'); process.exit(2); }

const names = new Map<string, Set<string>>();
let head: string[] | null = null, rows = 0;
for await (const line of createInterface({ input: createReadStream(file, 'utf8'), crlfDelay: Infinity })) {
  if (!line) continue;
  const f = line.split('|');
  if (!head) { head = f; continue; }
  const code = f[head.indexOf('area_code_l3')], name = f[head.indexOf('area')];
  if (!code) continue;
  rows++;
  (names.get(code) ?? names.set(code, new Set()).get(code)!).add(name);
}
if (!head || head.indexOf('area_code_l3') < 0 || head.indexOf('area') < 0) { console.error('r313-area-names: no area_code_l3 or area column'); process.exit(1); }
const twoSpellings = [...names].filter(([, s]) => s.size > 1).map(([c, s]) => `${c}: ${[...s].join(' / ')}`);
const byName = new Map<string, string[]>();
for (const [c, s] of names) for (const n of s) byName.set(n, [...(byName.get(n) ?? []), c]);
const twoCodes = [...byName].filter(([, cs]) => cs.length > 1).map(([n, cs]) => `${n}: ${cs.join(', ')}`);
if (twoSpellings.length || twoCodes.length) {
  console.error(`r313-area-names: nothing written. ${twoSpellings.length} codes with two spellings${twoSpellings.length ? ` (${twoSpellings.join('; ')})` : ''}; ${twoCodes.length} names with two codes${twoCodes.length ? ` (${twoCodes.join('; ')})` : ''}`);
  process.exit(1);
}
const lines = [...names].sort(([a], [b]) => (a < b ? -1 : 1)).map(([c, s]) => `${c}\t${[...s][0]}`);
const day = new Date().toISOString().slice(0, 10);
writeFileSync(out, [`# Kew's names of its level-3 areas: the columns area_code_l3 and area of wcvp_distribution.csv, ${release}; read ${day} by scripts/dev/r313-area-names.ts. One line a code and its name, a tab between.`, ...lines].join('\n') + '\n');
console.log(`r313-area-names: ${names.size} codes from ${rows.toLocaleString('en-GB')} rows, one spelling each, written to ${out}`);
