/**
 * Round 300: the one pass over a records file (a DWCA's occurrence.txt or an SQL download's <key>.csv) that writes the
 * habitat notes file and the withheld file for every page (`habitat-records.ts` says what each holds). The pilot, the
 * later build and track C read those two files; nothing here touches a page.
 */
import { readFileSync, readdirSync, existsSync, createWriteStream, createReadStream, statSync, type WriteStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, basename } from 'node:path';
import { downloadDay } from '../../src/lib/dossier/bulk';
import { columnMap, pick, pagesOf, pageMap, rowsOf, NOTES_HEADER, WITHHELD_HEADER, type PageKeys, type PageMap, type Why } from '../../src/lib/dossier/habitat-records';
import { parseExtraKeys, withKeysUnder } from '../../src/lib/dossier/extra-keys';
import { lines } from './zip-member';
import type { ListEntry } from '../select-species-lib';
import type { ExtraKey } from '../../src/lib/dossier/extra-keys';
import type { Readable } from 'node:stream';

export interface PassCounts { lines: number; bytes: number; records: number; notes: number; withheld: number; kept: number; why: Record<Why, number> }

/** Pages and the keys each reads: the index's own key per page, and `occurrences.keys` from the page's file where it has one. */
export function readPages(dir: string): PageKeys[] {
  const index = JSON.parse(readFileSync(`${dir}/index.json`, 'utf8')) as Array<{ key: string; gbif?: number | null }>;
  const files = new Set(readdirSync(dir));
  return index.map((e) => {
    const f = `${e.key}.json`;
    if (!files.has(f)) return { page: e.key, gbif: e.gbif ?? null };
    const text = readFileSync(`${dir}/${f}`, 'utf8');
    if (!text.includes('"keys":')) return { page: e.key, gbif: e.gbif ?? null };
    const d = JSON.parse(text) as { ids?: { gbif?: number }; occurrences?: { keys?: PageKeys['keys'] } };
    return { page: e.key, gbif: d.ids?.gbif ?? e.gbif ?? null, keys: d.occurrences?.keys ?? [] };
  });
}

/**
 * The pages of every species the site has or has queued (round 357; `everySpecies`), with the keys the build's own key
 * files give each (`readKeyLines`): a pass over a download asked for them all reads the notes of a species still queued
 * too, and those of a key given to a page since it was built. Joined to `readPages`' in one map (`pageMap`), a page twice.
 */
export function queuedPages(list: readonly ListEntry[], keyLines: readonly ExtraKey[]): PageKeys[] {
  const byPage = new Map<string, ExtraKey[]>();
  for (const k of keyLines) { const at = k.pageId ?? String(k.page); byPage.set(at, [...(byPage.get(at) ?? []), k]); }
  return list.map((e) => ({
    page: e.pageId, gbif: e.gbifKey,
    keys: [...(byPage.get(e.pageId) ?? []), ...(e.gbifKey != null ? byPage.get(String(e.gbifKey)) ?? [] : [])].map((k) => ({ key: k.key, ...(k.except?.length ? { left: { keys: k.except } } : {}) }))
  }));
}

/** The keys that come with a key read from another page's species, as the build reads them (`withKeysUnder` of the infra list). */
export function readUnder(infraPath: string): Map<number, number[]> {
  return existsSync(infraPath) ? withKeysUnder(parseExtraKeys(readFileSync(infraPath, 'utf8')).filter((k) => k.from !== undefined && k.pageId)) : new Map();
}

export interface Sink { write(line: string): Promise<void> | void }
export function fileSink(path: string): Sink & { close(): Promise<void> } {
  const w: WriteStream = createWriteStream(path, { encoding: 'utf8' });
  return {
    write: (line) => (w.write(line + '\n') ? undefined : new Promise<void>((r) => w.once('drain', () => r()))),
    close: () => new Promise<void>((r) => w.end(() => r()))
  };
}

/**
 * Read the records and write the two files' rows. `limitBytes` stops after that many bytes unpacked (the first
 * gigabyte's measure); `progress` is called at each `every` bytes.
 */
export async function pass(stream: Readable, map: PageMap, under: ReadonlyMap<number, readonly number[]>, out: { notes: Sink; withheld: Sink; stamp: string }, o: { limitBytes?: number; every?: number; progress?: (c: PassCounts) => void } = {}): Promise<PassCounts> {
  const bytes = { n: 0 };
  const c: PassCounts = { lines: 0, bytes: 0, records: 0, notes: 0, withheld: 0, kept: 0, why: { 'no page': 0, 'not wild': 0, 'not CC0 or CC BY': 0, 'no note': 0 } };
  let m: ReturnType<typeof columnMap> | null = null;
  let next = o.every ?? Infinity;
  await out.notes.write(`# ${out.stamp}`); await out.notes.write(NOTES_HEADER.join('\t'));
  await out.withheld.write(`# ${out.stamp}`); await out.withheld.write(WITHHELD_HEADER.join('\t'));
  for await (const line of lines(stream, bytes)) {
    c.lines++;
    if (!m) { m = columnMap(line); continue; }
    if (!line) continue;
    c.records++;
    const r = pick(line, m);
    const rows = rowsOf(r, pagesOf(r, map, under));
    if (rows.why) c.why[rows.why]++; else c.kept++;
    for (const l of rows.notes) { c.notes++; const p = out.notes.write(l); if (p) await p; }
    for (const l of rows.withheld) { c.withheld++; const p = out.withheld.write(l); if (p) await p; }
    c.bytes = bytes.n;
    if (c.bytes >= next) { o.progress?.(c); next += o.every!; }
    if (o.limitBytes && c.bytes >= o.limitBytes) break;
  }
  c.bytes = bytes.n;
  return c;
}
export { pageMap };

/**
 * What a records zip is: the archive's own day and key from the download.json beside it (as the build reads it), else
 * GBIF's download key from the zip's name (an SQL download is fetched under GBIF's own name, <key>.zip).
 */
export function sourceOf(zip: string, read: (p: string) => string | null = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : null)): { key?: string; day?: string; doi?: string; words: string } {
  const text = read(`${dirname(zip)}/download.json`);
  const meta = text ? (JSON.parse(text) as { key?: string; doi?: string; created?: string; fetched?: string }) : null;
  const key = meta?.key ?? /\d{7}-\d{15}/.exec(basename(zip))?.[0];
  const day = meta ? downloadDay(meta) : undefined;
  return { key, day, doi: meta?.doi, words: `GBIF download ${key ?? '(key not known)'}${day ? ` of ${day}` : ''}${meta?.doi ? `, doi:${meta.doi}` : ''}` };
}

/** A file's SHA-256 and size, read as a stream. */
export async function fileDigest(path: string): Promise<{ sha256: string; bytes: number }> {
  const h = createHash('sha256');
  for await (const chunk of createReadStream(path)) h.update(chunk as Buffer);
  return { sha256: h.digest('hex'), bytes: statSync(path).size };
}

/** The .done line: rows read, rows kept, and each file's SHA-256, so a reader can check it holds a whole file. */
export function doneLine(c: PassCounts, files: Record<string, { sha256: string; bytes: number }>): string {
  return `done: ${c.records} rows read, ${c.kept} records kept (${c.notes} note rows, ${c.withheld} withheld rows); ${Object.entries(files).map(([f, d]) => `${f} sha256 ${d.sha256} ${d.bytes} B`).join('; ')}`;
}
