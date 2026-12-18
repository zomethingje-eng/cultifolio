/**
 * Round 301b (the reviewer's reply 32, part 1): the longest mapped-rock line the cutting rule can make on any page of a
 * ground tally, with no budget: each class named with its leading rock only (the second rock in a bracket is what the
 * rule cuts first), both tails where they apply. Read-only.
 *
 *   npx tsx scripts/dev/r301-longest-line.ts <tally.jsonl> <bulk>/data1
 */
import { join } from 'node:path';
import { readTally } from '../ground/fill';
import { usgsMap, egdiMap } from '../ground/maps';
import { drawnLine, rockWords, type RockTally } from '../../src/lib/dossier/ground';
const [tally, data1] = process.argv.slice(2);
const t = readTally(tally);
const maps = { 'rock-usgs': usgsMap(join(data1, '17-usgs-sgmc-2017', 'prepared'))!, 'rock-egdi': egdiMap(join(data1, '18-egdi-lithology', 'prepared'))! };
const bytes = (s: string) => Buffer.byteLength(s, 'utf8');
for (const [id, map] of Object.entries(maps)) {
  let best = { n: 0, key: '', line: '' }, full = { n: 0, key: '' };
  for (const l of t.lines) {
    const r = drawnLine(l).rock?.[id] as RockTally | undefined;
    if (!r) continue;
    // Infinity first, to see the line with both rocks; then the rule's floor: the shortest budget at which no class
    // named loses its leading rock, which is the line with one rock a bracket.
    const all = rockWords(r, map, 'places', Infinity);
    if (!all) continue;
    if (bytes(all) > full.n) full = { n: bytes(all), key: l.key };
    let lo = 0, hi = bytes(all);
    const named = (s: string) => (s.match(/ under [\d,]+/g) ?? []).length;
    const want = named(all);
    while (lo < hi) { const mid = (lo + hi) >> 1; const s = rockWords(r, map, 'places', mid)!; if (named(s) === want && bytes(s) <= mid) hi = mid; else lo = mid + 1; }
    const line = rockWords(r, map, 'places', lo)!;
    if (bytes(line) > best.n) best = { n: bytes(line), key: l.key, line };
  }
  console.log(`${id}\tlongest with one rock a bracket: ${best.n} bytes on ${best.key}\t${best.line}`);
  console.log(`${id}\tlongest with both rocks: ${full.n} bytes on ${full.key}`);
}
