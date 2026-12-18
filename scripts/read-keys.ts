/**
 * Round 335 (the reviewer's reply 48, part 4): a GBIF download's request names every key a page of the list reads, not
 * only the page's own. The build reads a page's records under its own key and under the other keys its key files give it
 * (`scripts/build-dossiers.ts`: extra-keys.txt, extra-keys-kew.txt, extra-keys-infra.txt, the merges of
 * merged-pages.txt and the hand list's keys). Until this round the request took only the list's keys and, for the pages
 * with no GBIF key, extra-keys-kew.txt; so a page held in the download whose second key was not (Pinus sabiniana: 5285255
 * in the download of 21 October 2026, 7564817 read from GBIF's search) had a record offline runs could not read, and an
 * offline fill left the page out whole. These are the same files by the same names, which scripts/key-files.ts gives both.
 */
import { existsSync, readFileSync } from 'node:fs';
import { parseExtraKeys, parseMerges, mergeKeys, withMergeExcept, type ExtraKey } from '../src/lib/dossier/extra-keys';
import { handExtraKeys } from '../src/lib/core/hand-list';
import { slugify } from '../src/lib/core/names';
import { downloadKeysOf, parseSpeciesList, type ListEntry } from './select-species-lib';

// The key files the build reads, by the names it reads them under: one constant for both (scripts/key-files.ts).
import { READ_KEY_FILES, MERGES_FILE } from './key-files';
export { READ_KEY_FILES, MERGES_FILE };

type Read = (path: string) => string | null;
const fromDisk: Read = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : null);

/** Every line of the key files, the merges' keys and the hand list's keys: what the build gives its pages to read. */
export function readKeyLines(read: Read = fromDisk, hand: () => ExtraKey[] = () => handExtraKeys() as ExtraKey[]): ExtraKey[] {
  const lines: ExtraKey[] = [];
  for (const f of READ_KEY_FILES) {
    const t = read(f);
    if (t == null) continue;
    const ks = parseExtraKeys(t);
    // The build reads extra-keys-infra.txt's lines that name the holder and the page (`infraKeys`).
    lines.push(...(f.endsWith('-infra.txt') ? ks.filter((k) => k.from !== undefined && k.pageId) : ks));
  }
  const m = read(MERGES_FILE);
  const merges = m == null ? [] : parseMerges(m);
  return [...withMergeExcept(lines, merges), ...mergeKeys(merges, lines, slugify), ...hand()];
}

/**
 * The keys a request asks for the list's pages beyond their own: every key a line gives a page on the list, by the page's
 * GBIF key or, for a page without one, its id. `byName` is what bulk/keys.json records of them ("<page> reads <name>"),
 * so a build knows the download holds them.
 */
export function requestReadKeys(list: readonly ListEntry[], lines: readonly ExtraKey[]): { byName: Record<string, number>; keys: number[]; pages: number } {
  const keyed = new Set(list.flatMap((e) => (e.gbifKey != null ? [e.gbifKey] : [])));
  const ids = new Set(list.map((e) => e.pageId as string));
  const taken = lines.filter((k) => (k.pageId ? ids.has(k.pageId) : keyed.has(k.page)));
  const byName: Record<string, number> = {};
  for (const k of taken) byName[`${k.pageId ?? k.page} reads ${k.label}`] = k.key;
  return { byName, keys: [...new Set(taken.map((k) => k.key))], pages: new Set(taken.map((k) => k.pageId ?? k.page)).size };
}

/**
 * A species list's request, as bulk-fetch.ts's keysFor makes it (keysFor writes `byName` into bulk/keys.json and `none`
 * into bulk/unresolved.txt, then asks for `all`): the list's own keys and every key its pages read beside them. Here so it
 * can be tried on a list and key lines given, with nothing written and nothing asked.
 */
export function listRequest(text: string, lines: readonly ExtraKey[] = readKeyLines()): { all: number[]; own: number; read: { keys: number[]; pages: number }; keyless: number; none: string[]; byName: Record<string, number> } {
  const listed = parseSpeciesList(text);
  const { byName, keys, none } = downloadKeysOf(listed);
  const read = requestReadKeys(listed, lines);
  const kewOnly = new Set(listed.filter((e) => e.gbifKey == null).map((e) => e.pageId as string));
  const keyless = new Set(lines.filter((k) => k.pageId && kewOnly.has(k.pageId)).map((k) => k.pageId as string)).size;
  return { all: [...new Set([...keys, ...read.keys])], own: keys.length, read: { keys: read.keys, pages: read.pages }, keyless, none, byName: { ...byName, ...read.byName } };
}
