/**
 * Round 301: `--fill ground`'s run, kept out of build-dossiers.ts so that file gains a few lines only. The build hands each
 * page's cells and records to `sink` (`BuildOptions.ground`, on GBIF's path and Kew's); the page loop calls `take` with the
 * page on disk and the climate derived for it; `take` checks the climate is the page's (`groundWhy`), reads the maps and
 * appends one line to the tally file. No page is written.
 *
 * The maps are readers in a list (`GROUND_READERS`): each takes the page's places and adds its part to the line, so
 * another reader (track B's habitat words) joins the same pass by adding an entry, with no second walk of the pages.
 *
 * Records whose coordinates are rounded or withheld: a search answer's record says so itself (`GroundPoint.rounded`); for
 * the download, whose kept rows hold no such column, round 300's file of them is joined on the GBIF id (`--rounded`).
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { BuildOptions } from '../../src/lib/dossier/build';
import type { Dossier } from '../../src/lib/dossier/schema';
import { soilTally, rockTally, hitTally, groundEntries, withheldCount, WITHHELD, type GroundInput, type GroundLine, type GroundPoint, type RockMap, type CellLayer, type HitMap } from '../../src/lib/dossier/ground';
import { groundWhy, groundCounts, countGround, groundLine } from '../../src/lib/dossier/ground-fill';
import { soilLayer, usgsMap, egdiMap, ultramaficMap } from './maps';

/** A reader adds its part to a page's line from the page's places. */
export interface GroundReader {
  id: string;
  label: string;
  read(input: GroundInput, line: GroundLine): void;
  /** The names a rock map's codes stand for, where its line is worded from codes. */
  names?: Omit<RockMap, 'at'>;
}

/** The cell ids `row:col` of the climate grid, as the soil layer reads them. */
const cellLayerRead = (layer: CellLayer) => (cells: readonly string[]) => soilTally(cells, layer);

/** The readers whose prepared files are there, and the ones that are not, by the folder of bulk\data1. */
export function groundReaders(data1: string, o: { ultramaficCover?: (lat: number, lon: number) => boolean } = {}): { readers: GroundReader[]; missing: string[] } {
  const readers: GroundReader[] = [], missing: string[] = [];
  const soil = soilLayer(join(data1, '16-soiltemp', 'prepared'));
  if (soil) {
    const read = cellLayerRead(soil);
    readers.push({ id: 'soil-temperature', label: soil.label, read: (i, l) => { l.soil = read(i.cells); } });
  } else missing.push('soil-temperature (16-soiltemp\\prepared\\soiltemp-005.i16)');
  for (const [id, map, file] of [
    ['rock-usgs', usgsMap(join(data1, '17-usgs-sgmc-2017', 'prepared')), '17-usgs-sgmc-2017\\prepared\\usgs-250m.u16'],
    ['rock-egdi', egdiMap(join(data1, '18-egdi-lithology', 'prepared')), '18-egdi-lithology\\prepared\\egdi-250m.u8']
  ] as const) {
    if (!map) { missing.push(`${id} (${file})`); continue; }
    readers.push({ id, label: map.label, names: map, read: (i, l) => { (l.rock ??= {})[id] = rockTally(i, map); } });
  }
  // Source 19 is read only with its cover (what its README says was compiled): without it, not run, and its pages not asked.
  const um = o.ultramaficCover ? ultramaficMap(join(data1, '19-ultramafic-americas', 'geodatabase_Americas.zip'), o.ultramaficCover) : null;
  if (!o.ultramaficCover) missing.push('rock-ultramafic (its cover, from the README, is not given yet)');
  else if (um) readers.push({ id: 'rock-ultramafic', label: um.label, read: (i, l) => { (l.hit ??= {})['rock-ultramafic'] = hitTally(i, um as HitMap); } });
  else missing.push('rock-ultramafic (19-ultramafic-americas\\geodatabase_Americas.zip)');
  return { readers, missing };
}

/**
 * Round 300's file of records mapped to a page whose `dataGeneralizations` or `informationWithheld` is set: each record's
 * GBIF id to the fields set (`WITHHELD`'s bits). Its form is round 300's: lines starting `#` say where the file came from;
 * then a header (a first line that is not a number); then a line a field, `gbifID  page  field  value` (tab or comma between
 * fields), so a record with both fields has two lines. A line with no third field names none (`unnamed`).
 */
export function loadRounded(file: string | readonly string[], out = new Map<number, number>()): Map<number, number> {
  // Several files (round 300 writes one for the download's archive and one for the SQL download): one map.
  if (typeof file !== 'string') { for (const f of file) loadRounded(f, out); return out; }
  const text = readFileSync(file, 'utf8');
  let first = true;
  for (const line of text.split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue;
    const parts = line.split(/[\t,]/, 3);
    const id = parts[0].trim();
    if (!/^\d+$/.test(id)) { if (first) { first = false; continue; } throw new Error(`${file}: "${line.slice(0, 60)}" does not begin with a GBIF id`); }
    first = false;
    const field = parts[2]?.trim() as keyof typeof WITHHELD | undefined;
    const bit = field && field in WITHHELD && field !== 'unnamed' ? WITHHELD[field] : WITHHELD.unnamed;
    out.set(Number(id), (out.get(Number(id)) ?? 0) | bit);
  }
  return out;
}

export interface GroundRun {
  sink: NonNullable<BuildOptions['ground']>;
  take(page: string, prev: Pick<Dossier, 'climate'> | null, derived: Dossier['climate'] | undefined): GroundLine;
  end(): string;
}

/** The run: the tally file starts with one line naming each reader's map, so the shards are built from the maps it read. */
export function groundRun(o: { readers: GroundReader[]; rounded: ReadonlyMap<number, number> | null; tally: string; day: string }): GroundRun {
  const got = new Map<string, { cells: string[]; points: GroundPoint[] }>();
  const counts = groundCounts();
  const names = Object.fromEntries(o.readers.filter((r) => r.names).map((r) => [r.id, r.names!]));
  writeFileSync(o.tally, JSON.stringify({ v: 1, day: o.day, maps: Object.fromEntries(o.readers.map((r) => [r.id, r.label])), rounded: o.rounded ? o.rounded.size : null }) + '\n');
  return {
    sink: (g) => { got.set(g.page, { cells: g.cells, points: g.points }); },
    take(page, prev, derived) {
      const g = got.get(page);
      got.delete(page);
      const why = groundWhy(prev, derived, !!g);
      const line: GroundLine = { key: page };
      if (why) line.why = why;
      else {
        const via = { search: 0, download: 0, ownField: 0, fromFile: 0 };
        const left = { dataGeneralizations: 0, informationWithheld: 0, both: 0, unnamed: 0 };
        const points = g!.points.map((p) => {
          if (p.search) via.search++; else via.download++;
          if (p.rounded) { via.ownField++; withheldCount(left, p.withheld ?? WITHHELD.unnamed); return p; }
          const bits = o.rounded?.get(p.key);
          if (bits) { via.fromFile++; withheldCount(left, bits); return { ...p, rounded: true, withheld: bits }; }
          return p;
        });
        line.via = via.ownField || via.fromFile ? { ...via, left } : via;
        const input: GroundInput = { cells: g!.cells, points };
        for (const r of o.readers) r.read(input, line);
      }
      countGround(counts, line, groundEntries(line, names));
      appendFileSync(o.tally, JSON.stringify(line) + '\n');
      return line;
    },
    end: () => groundLine(counts, o.readers.map((r) => r.id))
  };
}

/** The tally file's lines, for the shards: its header, then each page's line. */
export function readTally(file: string): { head: { v: 1; day: string; maps: Record<string, string>; rounded: number | null }; lines: GroundLine[] } {
  if (!existsSync(file)) throw new Error(`${file}: no tally (run --fill ground first)`);
  const [head, ...rest] = readFileSync(file, 'utf8').split('\n').filter(Boolean);
  return { head: JSON.parse(head), lines: rest.map((l) => JSON.parse(l) as GroundLine) };
}
