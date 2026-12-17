/**
 * Round 300 (DATA-1 part 6, item 2): the records the habitat words are read from, written once from the held archive so
 * the pilot, the later build for every page and track C's mapped rock read a small file and never the 200 GB again.
 *
 * One pass, two files:
 * - the notes file: one row a record that is wild as the build reads wild, under CC0 or CC BY (read record by record, as
 *   round 278 reads type specimens), mapped to a page, and holding words in habitat, occurrenceRemarks or fieldNotes.
 *   Locality is never read (place names such as "Gypsum Mine" would count as hits).
 * - the withheld file: every record mapped to a page whose dataGeneralizations or informationWithheld is set, whatever its
 *   licence or notes (track C leaves those places out of mapped rock).
 *
 * The reader takes a column map, so a Darwin Core Archive's occurrence.txt and GBIF's SQL download (lowercase names) give
 * the same rows. A record is mapped to its pages by the build's own rules: the keys `OccIndex` indexes it under
 * (`recordKeys`), and each page's own key and the other keys it reads, as the page itself records them
 * (`occurrences.keys`, the hand list's keys among them), with their exceptions read by `readsUnderKey`.
 */
import { recordKeys } from './bulk';
import { readsUnderKey } from './build';
import { CULTIVATED_RE } from './sources/gbif';
import { licenceTag } from '../core/licence';

/** The fields read, by the names the reader asks for; a DWCA and an SQL download differ only in case. */
export const HABITAT_FIELDS = [
  'gbifID', 'speciesKey', 'taxonKey', 'acceptedTaxonKey', 'basisOfRecord', 'license', 'establishmentMeans', 'degreeOfEstablishment',
  'habitat', 'occurrenceRemarks', 'fieldNotes', 'recordedBy', 'recordNumber', 'eventDate', 'institutionCode', 'catalogNumber',
  'decimalLatitude', 'decimalLongitude', 'informationWithheld', 'dataGeneralizations',
  // Version 1.1 (the reviewer's reply 14): the dataset, for "the same text from the same dataset counts once", and the
  // country and state the build's range test reads (rangeTest, build.ts), and the uncertainty its default-point rule reads.
  'datasetKey', 'countryCode', 'stateProvince', 'coordinateUncertaintyInMeters'
] as const;
export type HabitatField = (typeof HABITAT_FIELDS)[number];
/** The note fields, in the order a note is shown. Never locality. */
export const NOTE_FIELDS = ['habitat', 'occurrenceRemarks', 'fieldNotes'] as const;
export type NoteField = (typeof NOTE_FIELDS)[number];
export type ColumnMap = Record<HabitatField, number>;

/** The column of each field in a header line (tab-separated), by name with case folded. Throws when one is missing. */
export function columnMap(header: string): ColumnMap {
  const names = header.replace(/^﻿/, '').replace(/\r$/, '').split('\t').map((n) => n.trim().toLowerCase());
  const m = {} as ColumnMap;
  const missing: string[] = [];
  for (const f of HABITAT_FIELDS) {
    const i = names.indexOf(f.toLowerCase());
    if (i < 0) missing.push(f);
    m[f] = i;
  }
  if (missing.length) throw new Error(`the records file has no column ${missing.join(', ')}`);
  return m;
}

/** The fields of one line, by the map; only the columns asked for are cut out (a DWCA line has 230). */
const wantOf = new WeakMap<ColumnMap, { want: Map<number, HabitatField[]>; last: number }>();
export function pick(line: string, m: ColumnMap): Record<HabitatField, string> {
  let w = wantOf.get(m);
  if (!w) {
    const want = new Map<number, HabitatField[]>();
    for (const f of HABITAT_FIELDS) want.set(m[f], [...(want.get(m[f]) ?? []), f]);
    wantOf.set(m, (w = { want, last: Math.max(...want.keys()) }));
  }
  const { want, last } = w;
  const out = {} as Record<HabitatField, string>;
  let col = 0, from = 0;
  while (col <= last) {
    let to = line.indexOf('\t', from);
    if (to < 0) to = line.length;
    const fs = want.get(col);
    if (fs) { const v = line.slice(from, to).replace(/\r$/, '').trim(); for (const f of fs) out[f] = v; }
    if (to >= line.length) { col++; break; }
    from = to + 1; col++;
  }
  for (const f of HABITAT_FIELDS) out[f] ??= '';
  return out;
}

/** Wild as the build reads wild (`build.ts`, the records' loop): not a living specimen, not introduced, naturalised, cultivated, invasive or managed. */
export function isWild(r: Pick<Record<HabitatField, string>, 'basisOfRecord' | 'establishmentMeans' | 'degreeOfEstablishment'>): boolean {
  if (r.basisOfRecord.toUpperCase() === 'LIVING_SPECIMEN') return false;
  return !CULTIVATED_RE.test(`${r.establishmentMeans} ${r.degreeOfEstablishment}`);
}

/** CC0 or CC BY, read on the record itself (GBIF writes CC0_1_0 and CC_BY_4_0; a URL reads the same). Not public domain marks, not BY-SA, never NC. */
export function isOpenRecord(license: string): boolean {
  const t = licenceTag(license);
  return t === 'cc0' || t === 'by';
}

/** A page as its file records the keys its records come from. */
export interface PageKeys { page: string; gbif?: number | null; keys?: ReadonlyArray<{ key: number; left?: { keys: readonly number[] } }> }
export type PageMap = Map<number, Array<{ page: string; except?: readonly number[] }>>;

/** Key → the pages that read it: each page's own key (every record), and its other keys (with their exceptions). */
export function pageMap(pages: Iterable<PageKeys>): PageMap {
  const m: PageMap = new Map();
  const add = (k: number, v: { page: string; except?: readonly number[] }) => m.set(k, [...(m.get(k) ?? []), v]);
  for (const p of pages) {
    if (p.gbif) add(p.gbif, { page: p.page });
    for (const x of p.keys ?? []) if (x.key !== p.gbif) add(x.key, { page: p.page, ...(x.left?.keys.length ? { except: x.left.keys } : {}) });
  }
  return m;
}

/** The pages a record belongs to, each once. */
export function pagesOf(r: Pick<Record<HabitatField, string>, 'speciesKey' | 'taxonKey' | 'acceptedTaxonKey'>, map: PageMap, under?: ReadonlyMap<number, readonly number[]>): string[] {
  const num = (s: string) => (/^\d+$/.test(s) ? Number(s) : undefined);
  const taxonKey = num(r.taxonKey);
  const out = new Set<string>();
  for (const k of recordKeys({ speciesKey: num(r.speciesKey), taxonKey, acceptedTaxonKey: num(r.acceptedTaxonKey) }, under))
    for (const e of map.get(k) ?? []) if (readsUnderKey({ except: e.except ? [...e.except] : undefined }, taxonKey)) out.add(e.page);
  return [...out].sort();
}

/** A field as one cell: tabs and line breaks as spaces (the words otherwise as written). */
const cell = (s: string) => s.replace(/[\t\r\n]+/g, ' ');

export const NOTES_HEADER = ['gbifID', 'page', 'license', 'basisOfRecord', ...NOTE_FIELDS, 'recordedBy', 'recordNumber', 'eventDate', 'institutionCode', 'catalogNumber', 'decimalLatitude', 'decimalLongitude', 'link', 'datasetKey', 'countryCode', 'stateProvince', 'coordinateUncertaintyInMeters'] as const;
export const WITHHELD_HEADER = ['gbifID', 'page', 'field', 'value'] as const;
export const recordLink = (id: string) => `https://www.gbif.org/occurrence/${id}`;

export type Why = 'no page' | 'not wild' | 'not CC0 or CC BY' | 'no note';
/** One record's rows in the two files, and why it is not in the notes file when it is not. */
export function rowsOf(r: Record<HabitatField, string>, pages: readonly string[]): { notes: string[]; withheld: string[]; why?: Why } {
  if (!pages.length) return { notes: [], withheld: [], why: 'no page' };
  const withheld: string[] = [];
  for (const f of ['dataGeneralizations', 'informationWithheld'] as const)
    if (r[f]) for (const p of pages) withheld.push([r.gbifID, p, f, cell(r[f])].join('\t'));
  const why: Why | undefined = !isWild(r) ? 'not wild' : !isOpenRecord(r.license) ? 'not CC0 or CC BY' : !NOTE_FIELDS.some((f) => r[f]) ? 'no note' : undefined;
  if (why) return { notes: [], withheld, why };
  const notes = pages.map((p) => [r.gbifID, p, r.license, r.basisOfRecord, ...NOTE_FIELDS.map((f) => cell(r[f])), cell(r.recordedBy), cell(r.recordNumber), cell(r.eventDate), cell(r.institutionCode), cell(r.catalogNumber), r.decimalLatitude, r.decimalLongitude, recordLink(r.gbifID), r.datasetKey, r.countryCode, cell(r.stateProvince), r.coordinateUncertaintyInMeters].join('\t'));
  return { notes, withheld };
}

/** A notes file's row, read back. */
export type NoteRow = Record<(typeof NOTES_HEADER)[number], string>;
export function noteRow(line: string): NoteRow {
  const c = line.split('\t');
  return Object.fromEntries(NOTES_HEADER.map((h, i) => [h, c[i] ?? ''])) as NoteRow;
}

const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/**
 * One collection: the same collector, collector's number and day, across herbaria (and within one). The collector's
 * names are folded (accents, case, punctuation) and their words sorted, so "Pinkava, D.J." and "D. J. Pinkava" are one;
 * the number keeps its letters and digits; the day is the date's first ten characters. A record missing any of the three
 * is a collection of its own, by its id: a guess is never made that two such records are one.
 */
export function collectionKey(r: Pick<NoteRow, 'gbifID' | 'recordedBy' | 'recordNumber' | 'eventDate'>): string {
  const who = fold(r.recordedBy).match(/[\p{L}\p{N}]+/gu)?.sort().join(' ') ?? '';
  const no = fold(r.recordNumber).replace(/[^\p{L}\p{N}]+/gu, '');
  const day = /^\d{4}-\d{2}-\d{2}/.exec(r.eventDate)?.[0] ?? '';
  return who && no && day ? `c:${who}|${no}|${day}` : `r:${r.gbifID}`;
}

/** The rows of one page as collections, each counted once: its records in id order (the first is the one quoted first). */
export function collections<T extends Pick<NoteRow, 'gbifID' | 'recordedBy' | 'recordNumber' | 'eventDate'>>(rows: Iterable<T>): T[][] {
  const by = new Map<string, T[]>();
  for (const r of rows) { const k = collectionKey(r); by.set(k, [...(by.get(k) ?? []), r]); }
  const num = (r: T) => Number(r.gbifID) || 0;
  return [...by.values()].map((g) => g.sort((a, b) => num(a) - num(b))).sort((a, b) => num(a[0]) - num(b[0]));
}
