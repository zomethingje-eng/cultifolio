/**
 * Round 301: the maps' list entries from `--fill ground`'s tally file, in round 291's form (`Loaded`), so list-build
 * writes them into the open set's shards beside the sources read by name. The maps are read by place, not by name: their
 * readers' `rows` is never called, and each page's entry comes from its tally line (`groundEntries`): the words, nothing
 * (none), or 1 (not asked). A page of the index with no line was not read by the fill, and is not asked.
 *
 * The rock lines are worded from the codes the fill counted, so the names are read from the same prepared files: a map
 * whose label is not the one the tally file names (another rasterising, another source file) is refused.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { listState, type ListEntry } from '../../src/lib/dossier/lists';
import { groundEntries, drawnLine, type GroundLine, type RockMap } from '../../src/lib/dossier/ground';
import type { Description, ListReader, Loaded, PageEntry } from '../lists/loader';
import { readTally } from './fill';
import { usgsMap, egdiMap } from './maps';

export const GROUND_IDS = ['soil-temperature', 'rock-usgs', 'rock-egdi', 'rock-ultramafic'] as const;

const byPlace = (id: string, folder: string): ListReader => ({
  id,
  folder,
  rows: () => { throw new Error(`${id} is read by place, from --fill ground's tally, not by name`); },
  word: () => null
});

/** Readers for `describe`, so the cards pass its checks; their entries come from `groundLoaded`. */
export const GROUND_LIST_READERS: readonly ListReader[] = [
  byPlace('soil-temperature', '16-soiltemp'),
  byPlace('rock-usgs', '17-usgs-sgmc-2017'),
  byPlace('rock-egdi', '18-egdi-lithology'),
  byPlace('rock-ultramafic', '19-ultramafic-americas')
];

const emptyCount = (): Loaded['count'] => ({ rows: 0, names: 0, how: { ipni: 0, exact: 0, author: 0, homotypic: 0, accepted: 0 }, refused: {}, taken: 0, none: 0, notMatched: 0, notAsked: 0, notShown: 0, notWorded: 0, quiet: 0, byAccepted: 0, heldOutside: 0 });

/** Each description's entries from the tally's lines. Pure: the names and the tally are given. */
/**
 * Round 301b: each entry counted by its state (`listState`), so a code is never counted as taken: not asked (1, 20 to
 * 29) in `notAsked`, not shown (38, every record rounded) in `notShown`, and each reason apart in `byWhy` (a source's
 * codes and their pages, for list-build's report and the data page's table; the reviewer's reply 16, part 3).
 */
export type GroundByWhy = Record<string, Record<number, number>>;
export function groundLoaded(ds: readonly Description[], lines: readonly GroundLine[], names: Record<string, Omit<RockMap, 'at'>>, index: readonly PageEntry[], byWhy: GroundByWhy = {}): Loaded[] {
  // Drawn by the table of withheld wordings (the reviewer's reply 13): the presence test is the rule nowhere.
  const byKey = new Map(lines.map((l) => [l.key, drawnLine(l)]));
  const out = ds.map((d): Loaded => ({ id: d.card.id, entries: new Map<string, ListEntry>(), count: emptyCount(), refusedNames: [] }));
  for (const e of index) {
    const line = byKey.get(e.key);
    const got = line ? groundEntries(line, names) : null;
    for (const l of out) {
      const x = got ? got[l.id] : 1;
      if (x === undefined) { l.count.none++; continue; }
      l.entries.set(e.key, x);
      const { state } = listState({ [l.id]: x }, l.id);
      if (typeof x === 'number') { const w = (byWhy[l.id] ??= {}); w[x] = (w[x] ?? 0) + 1; }
      if (state === 'none') l.count.none++; // a coded none (50: no place on a mapped unit)
      else if (state === 'taken') l.count.taken++;
      else if (state === 'not-shown') l.count.notShown++;
      else if (state === 'not-matched') l.count.notMatched++;
      else l.count.notAsked++;
    }
  }
  return out;
}

/** The tally file and the prepared maps it was counted from, checked to be the same. */
/**
 * Round 323: each source's `from` is the tally file's sha-256 (the loader's `Loaded.from`), so a read counted from another
 * tally of the same day has another name (the coordinator's yes of 18 December).
 */
export function loadGround(ds: readonly Description[], tallyFile: string, data1: string, index: readonly PageEntry[]): { loaded: Loaded[]; day: string; byWhy: GroundByWhy } {
  const t = readTally(tallyFile);
  const names: Record<string, Omit<RockMap, 'at'>> = {};
  for (const [id, map] of [['rock-usgs', usgsMap(join(data1, '17-usgs-sgmc-2017', 'prepared'))], ['rock-egdi', egdiMap(join(data1, '18-egdi-lithology', 'prepared'))]] as const) {
    if (!(id in t.head.maps)) continue;
    if (!map) throw new Error(`${tallyFile} counted ${id} from ${t.head.maps[id]}, and no prepared map of it is here to name its codes`);
    if (map.label !== t.head.maps[id]) throw new Error(`${tallyFile} counted ${id} from ${t.head.maps[id]}; the prepared map here is ${map.label}`);
    names[id] = map;
  }
  for (const d of ds) if (!(d.card.id in t.head.maps)) throw new Error(`${d.card.id}: the tally file ${tallyFile} did not read its map, so its pages would all be not asked: run --fill ground with it`);
  const byWhy: GroundByWhy = {};
  const from = createHash('sha256').update(readFileSync(tallyFile)).digest('hex');
  return { loaded: groundLoaded(ds, t.lines, names, index, byWhy).map((l) => ({ ...l, from })), day: t.head.day, byWhy };
}
