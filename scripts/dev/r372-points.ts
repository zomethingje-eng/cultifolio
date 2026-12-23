// Round 372: the points each climate of the proof (`r372-typical-proof.ts`) is read from, out of one GBIF download, by the
// builder's own loader and rules. Read-only but for <out>. `cache:<key>` reads the bulk cache of that name; `scan` the zip.
//   node --max-old-space-size=9000 --import tsx scripts/dev/r372-points.ts <scan|cache:key> <bulk dir> <pages.json> <dossiers dir> <notes.tsv|-> <out.json>
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { loadOccurrences } from '../bulk-load';
import { readCache } from '../bulk-cache';
import { readRecords, rangeTest } from '../../src/lib/dossier/build';
import { regionTester, SHAPES_FILE, type ShapesFile } from '../../src/lib/dossier/tdwg-shapes';
import { parsePlaces, PlaceIndex } from '../../src/lib/dossier/clean';
import { parseDefaultPoints } from '../../src/lib/dossier/default-points';
import { parseNotesFile, notesRuleFor } from '../../src/lib/dossier/notes-left-out';

const [how, bulk, list, dir, notesFile, out] = process.argv.slice(2);
const pages = (JSON.parse(readFileSync(list, 'utf8')) as Array<{ key: string }>).map(({ key }) => {
  const d = JSON.parse(readFileSync(`${dir}/${key}.json`, 'utf8'));
  const keys = [...new Set([d.ids?.gbif, ...(d.occurrences?.keys ?? []).map((k: { key: number }) => k.key)].filter((k): k is number => typeof k === 'number'))];
  return { key, keys, boxes: d.distribution?.boxes ?? [], verified: d.distribution?.verified !== false, native: d.distribution?.native ?? [] };
});
const wanted = new Set(pages.flatMap((p) => p.keys));
const t0 = Date.now();
const loaded = how === 'scan' ? await loadOccurrences(bulk, 2000, wanted, undefined, { cache: 'off' }) : readCache(bulk, how.slice(6), wanted)?.loaded;
if (!loaded) throw new Error('the records could not be read');
console.log(`${wanted.size} keys asked, ${loaded.occ.species} held, ${Math.round((Date.now() - t0) / 1000)} s`);
let notes;
if (notesFile !== '-') { const t = readFileSync(notesFile, 'utf8'); notes = parseNotesFile(t, createHash('sha256').update(t).digest('hex')); }
const regions = regionTester(JSON.parse(readFileSync(SHAPES_FILE, 'utf8')) as ShapesFile);
const places = new PlaceIndex(parsePlaces(readFileSync('scripts/institutions.txt', 'utf8')));
const defaults = parseDefaultPoints(readFileSync('scripts/default-points.txt', 'utf8'));
const got: Record<string, Array<[number, number]>> = {};
for (const p of pages) {
  const seen = new Set<number>();
  const rows = p.keys.flatMap((k) => loaded.occ.get(k) ?? []).filter((r) => !seen.has(r.key) && !!seen.add(r.key));
  const r = readRecords(rows, p.boxes, p.verified, places, rangeTest(p.native, regions)?.admitBy, defaults, undefined, notes ? notesRuleFor(notes, p.keys) : undefined);
  got[p.key] = r.forClimate.map(([lat, lon]) => [lat, lon]);
}
writeFileSync(out, JSON.stringify(got));
console.log(`${Object.values(got).filter((x) => x.length).length} of ${pages.length} pages have points; ${Math.round((Date.now() - t0) / 1000)} s in all`);
