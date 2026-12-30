// Round 444: how many pages each of the round's notices is on, by the site's own functions. Reads the scan of the corpus (one JSON a line, made
// by hand) and a local read of the list sources; prints counts, and the houseplants' none. No position is read or printed.
//   node --import tsx scripts/dev/r444-counts.ts <corpus dir> <keys.json: {key: grown}> <lists read dir>
import { readFileSync } from 'node:fs';
import { listReader, listSpots } from '../../src/lib/dossier/lists';
import { LIST_CARDS } from '../../src/lib/dossier/list-cards';
import { parseDossier } from '../../src/lib/dossier/schema';
import { rangeNote } from '../../src/lib/dossier/range-words';
import { foodNote } from '../../src/lib/dossier/food-note';
import { grownNote } from '../../src/lib/dossier/grown-note';
import { waterGround, isWaterPlant } from '../../src/lib/dossier/water-ground';
import { coldSectionDrawn } from '../../src/lib/ui/ref/cold-words';
import { spotHeight } from '../../src/lib/ui/ref/spot-height';
import { isSeagrass } from '../../src/lib/core/seagrass';
const [dir, keys, lists] = process.argv.slice(2), grown = JSON.parse(readFileSync(keys, 'utf8')) as Record<string, number | null>;
const reader = listReader('open'), n: Record<string, number> = {}, add = (k: string) => (n[k] = (n[k] ?? 0) + 1), said: string[] = [];
for (const [key, g] of Object.entries(grown)) {
  const d = parseDossier(JSON.parse(readFileSync(`${dir}/${key}.json`, 'utf8'))) as any, c = d.climate, ok = c.status === 'ok';
  const p = await reader.page(async (f) => JSON.parse(readFileSync(`${lists}/${f}`, 'utf8')), key), set = p ? [{ cards: LIST_CARDS, now: p.now, entries: p.entries }] : [];
  if (grownNote(ok, g, d.occurrences, 'x')) { add('cultivated: by the rule'); if (rangeNote(d)) add('cultivated: the range note stands'); else if (foodNote(ok, set)) add('cultivated: the food note stands'); else { add('cultivated: drawn'); said.push(d.slug); } }
  if (isWaterPlant(d.distribution.kew?.lifeform, d.name.family)) {
    add('water: by the rule');
    const rows = isSeagrass(d.name.family, d.name.scientific) ? '' : listSpots(set, { lifeform: null, wildPhoto: false }).ground?.html ?? '';
    if (coldSectionDrawn(c) && listSpots(set, { lifeform: null, wildPhoto: false }).cold) add('water: a soil temperature withheld');
    if (waterGround(rows, d.distribution.kew?.lifeform, d.name.family) !== rows) add('water: over a rock line');
  }
  const m = ok ? Number(/(-?[\d,]+) m/.exec(c.src.elevation ?? '')?.[1]?.replace(/,/g, '') ?? NaN) : NaN;
  if (Number.isFinite(m) && spotHeight(m, c.elevationRange, String)) { add('height: by the rule'); if (c.extremes) add('height: drawn'); if (c.extremes && m < c.elevationRange.p10) add('height: drawn, below'); if (c.inPart) add('height: read in part'); }
}
console.log(JSON.stringify(n, null, 1)); if (process.argv[5]) console.log(said.join(' '));
