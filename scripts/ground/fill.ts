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
import { appendFileSync, closeSync, existsSync, openSync, readFileSync, readSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { BuildOptions } from '../../src/lib/dossier/build';
import type { Dossier } from '../../src/lib/dossier/schema';
import { soilTally, rockTally, hitTally, groundEntries, drawnLine, withheldCount, WITHHELD, type GroundInput, type GroundLine, type GroundPoint, type RockMap, type CellLayer, type HitMap } from '../../src/lib/dossier/ground';
import { groundWhy, groundCounts, countGround, groundLine } from '../../src/lib/dossier/ground-fill';
import { soilLayer, usgsMap, egdiMap, ultramaficMap } from './maps';
import { withheldClass, type WithheldClass, type WithheldTable } from './withheld';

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
 * A record's bits: the fields set (`WITHHELD`, bits 0 to 2); above `OFF_SHIFT`, the fields set with a wording the table does
 * not read as "not the place" (all of them without a table); `CLASS1` where a wording holds a pattern of the table's first
 * list. Its class: 2 where no field is off (kept by the table), else 1 with `CLASS1`, else 3.
 */
export const OFF_SHIFT = 3;
export const CLASS1 = 64;
/** The record's class by the table, from its bits. */
export const recordClass = (bits: number): WithheldClass => (!(bits >> OFF_SHIFT & 7) ? 2 : bits & CLASS1 ? 1 : 3);
/** A value's bits for one field: its own, the field off where the table does not keep it, CLASS1 where it is class 1. */
export function valueBits(bit: number, table: WithheldTable | null | undefined, value: string | undefined): number {
  if (!table) return bit | (bit << OFF_SHIFT);
  const c = bit === WITHHELD.unnamed ? 3 : withheldClass(table, value);
  return bit | (c === 2 ? 0 : bit << OFF_SHIFT) | (c === 1 ? CLASS1 : 0);
}
/** Packing: id x 128 + bits, exact while the product stays below 2^53, so an id must be below 2^46. */
const PACK = 128;

/**
 * Round 300's file of records mapped to a page whose `dataGeneralizations` or `informationWithheld` is set: each record's
 * GBIF id to the fields set (`WITHHELD`'s bits), and, above `OFF_SHIFT`, the fields set with a value not on step 2's list
 * (all of them without a list). Read as UTF-8. Its form is round 300's: lines starting `#` say where the file came from;
 * then a header (a first line that is not a number); then a line a field, `gbifID  page  field  value` (tabs), so a record
 * with both fields has two lines. A line with no third field names none (`unnamed`, never on a list).
 */
/** Round 300's records by GBIF id, each to its bits: what the fill reads (`get`, `size`), whatever holds them. */
export interface RoundedIds { get(id: number): number | undefined; readonly size: number; [Symbol.iterator](): Iterator<[number, number]> }

/**
 * The records of round 300's files, held as one sorted Float64Array of id x 128 + bits (exact below 2^53: an id below 2^46),
 * found by binary search. withheld-dwca.tsv is 3.8 GB and 20 million rows: no string holds it whole, and a Map stops at
 * 2^24 entries, so the files are streamed and the ids kept as numbers (about 8 bytes a record).
 */
export class RoundedTable implements RoundedIds {
  private packed: Float64Array;
  private n = 0;
  constructor(initial = 1 << 16) { this.packed = new Float64Array(initial); }
  /** Adds a line's bits; ids repeat (a record with both fields has two lines, and may be in both files). */
  add(id: number, bits: number) {
    // Refused loudly, never rounded: id x 128 must stay exact (the coordinator, 17 December).
    if (!Number.isSafeInteger(id) || id < 0 || !Number.isSafeInteger(id * PACK)) throw new Error(`GBIF id ${id} is out of range: the table holds ids below 2^46`);
    if (!Number.isInteger(bits) || bits < 0 || bits >= PACK) throw new Error(`bits ${bits} do not fit below ${PACK}`);
    if (this.n === this.packed.length) { const g = new Float64Array(this.packed.length * 2); g.set(this.packed); this.packed = g; }
    this.packed[this.n++] = id * PACK + bits;
  }
  /** Sorts and merges each id's lines into one: called once, after the last file. */
  seal(): this {
    const a = this.packed.subarray(0, this.n).sort();
    let w = 0;
    for (let r = 0; r < a.length; r++) {
      const id = Math.floor(a[r] / PACK), bits = a[r] - id * PACK;
      if (w && Math.floor(a[w - 1] / PACK) === id) { const prev = a[w - 1] - id * PACK; a[w - 1] = id * PACK + (prev | bits); }
      else a[w++] = a[r];
    }
    this.packed = a.slice(0, w);
    this.n = w;
    return this;
  }
  get size() { return this.n; }
  get(id: number): number | undefined {
    const a = this.packed;
    let lo = 0, hi = this.n - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1, k = Math.floor(a[mid] / PACK);
      if (k === id) return a[mid] - k * PACK;
      if (k < id) lo = mid + 1; else hi = mid - 1;
    }
    return undefined;
  }
  *[Symbol.iterator](): Iterator<[number, number]> {
    for (let i = 0; i < this.n; i++) { const k = Math.floor(this.packed[i] / PACK); yield [k, this.packed[i] - k * PACK]; }
  }
}

/** A file's lines, streamed in chunks of `chunk` bytes and decoded as UTF-8 across the chunks' edges. */
export function* fileLines(file: string, chunk = 64 << 20): Generator<string> {
  const fd = openSync(file, 'r');
  try {
    const buf = Buffer.alloc(chunk), dec = new TextDecoder('utf-8');
    let rest = '';
    for (;;) {
      const got = readSync(fd, buf, 0, chunk, null);
      const text = rest + (got ? dec.decode(buf.subarray(0, got), { stream: true }) : dec.decode());
      const lines = text.split('\n');
      rest = got ? lines.pop()! : '';
      for (const l of lines) yield l.endsWith('\r') ? l.slice(0, -1) : l;
      if (!got) break;
    }
  } finally { closeSync(fd); }
}

export function loadRounded(file: string | readonly string[], o: { table?: WithheldTable | null; chunk?: number } = {}): RoundedTable {
  // Several files (round 300 writes one for the download's archive and one for the SQL download): one table.
  const out = new RoundedTable();
  for (const f of typeof file === 'string' ? [file] : file) {
    let first = true;
    for (const line of fileLines(f, o.chunk)) {
      if (!line || line.startsWith('#')) continue;
      // Tabs, else commas (a value may hold commas, so with tabs only the tab splits).
      const parts = line.includes('\t') ? line.split('\t') : line.split(',');
      const id = parts[0].trim();
      if (!/^\d+$/.test(id)) { if (first) { first = false; continue; } throw new Error(`${f}: "${line.slice(0, 60)}" does not begin with a GBIF id`); }
      if (id.length > 15) throw new Error(`${f}: GBIF id ${id} is out of range: the table holds ids below 2^46`);
      first = false;
      const field = parts[2]?.trim() as keyof typeof WITHHELD | undefined;
      const bit = field && field in WITHHELD && field !== 'unnamed' ? WITHHELD[field] : WITHHELD.unnamed;
      out.add(Number(id), valueBits(bit, o.table, parts.slice(3).join('\t')));
    }
  }
  return out.seal();
}

export interface GroundRun {
  sink: NonNullable<BuildOptions['ground']>;
  take(page: string, prev: Pick<Dossier, 'climate'> | null, derived: Dossier['climate'] | undefined): GroundLine;
  end(): string;
}

/** The run: the tally file starts with one line naming each reader's map, so the shards are built from the maps it read. */
export function groundRun(o: { readers: GroundReader[]; rounded: RoundedIds | null; tally: string; day: string; table?: WithheldTable | null }): GroundRun {
  const got = new Map<string, { cells: string[]; points: GroundPoint[] }>();
  const counts = groundCounts();
  const names = Object.fromEntries(o.readers.filter((r) => r.names).map((r) => [r.id, r.names!]));
  writeFileSync(o.tally, JSON.stringify({ v: 1, day: o.day, maps: Object.fromEntries(o.readers.map((r) => [r.id, r.label])), rounded: o.rounded ? o.rounded.size : null, ...(o.table ? { table: { rounded: o.table.rounded.length, notPlace: o.table.notPlace.length } } : {}) }) + '\n');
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
        // Each point twice: by presence (every flagged record out), and by the table (out unless every wording it carries
        // is "not the place"); each flagged record counted in its class.
        const classes = { rounded: 0, notPlace: 0, neither: 0 };
        const keptByTable: boolean[] = [];
        const flagged = (bits: number) => {
          withheldCount(left, bits & 7);
          const c = o.table ? recordClass(bits) : 3;
          if (c === 1) classes.rounded++; else if (c === 2) classes.notPlace++; else classes.neither++;
          keptByTable.push(!!o.table && c === 2);
        };
        const points = g!.points.map((p) => {
          if (p.search) via.search++; else via.download++;
          if (p.rounded) {
            via.ownField++;
            const own = p.withheld ?? WITHHELD.unnamed;
            let bits = 0;
            for (const f of ['dataGeneralizations', 'informationWithheld', 'unnamed'] as const) if (own & WITHHELD[f]) bits |= valueBits(WITHHELD[f], o.table, f === 'unnamed' ? undefined : p.values?.[f]);
            flagged(bits);
            return p;
          }
          const v = o.rounded?.get(p.key);
          if (v) { via.fromFile++; flagged(v); return { ...p, rounded: true, withheld: v & 7 }; }
          keptByTable.push(false);
          return p;
        });
        line.via = via.ownField || via.fromFile ? { ...via, left, ...(o.table ? { classes } : {}) } : via;
        const input: GroundInput = { cells: g!.cells, points };
        for (const r of o.readers) r.read(input, line);
        const nIn = keptByTable.filter(Boolean).length;
        if (o.table && nIn) {
          const alt: GroundLine = { key: page };
          const byTable: GroundInput = { cells: g!.cells, points: points.map((p, i) => (keptByTable[i] ? { ...p, rounded: false } : p)) };
          for (const r of o.readers) if (r.id !== 'soil-temperature') r.read(byTable, alt);
          line.byTable = { in: nIn, ...(alt.rock ? { rock: alt.rock } : {}), ...(alt.hit ? { hit: alt.hit } : {}) };
        }
      }
      countGround(counts, drawnLine(line), groundEntries(drawnLine(line), names));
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
