/**
 * Round 335 (the reviewer's reply 48, part 4): a GBIF download's request names every key a page of the list reads, not
 * only the page's own (scripts/read-keys.ts, read by scripts/bulk-fetch.ts's keysFor). No request is made here.
 *
 * 1. The rule on made-up lines: a keyed page's second key is asked, a keyless page's keys are asked, a line of a page not
 *    on the list is not, and keys.json records each by its page.
 * 1b. keysFor's request (listRequest) on a list of two pages holds Pinus sabiniana's second key, 7564817, beside its own,
 *    and does not without the line that gives it: the assertion that holds the reviewer's reply 48, part 4.
 * 2. The lines are the build's: its three key files (the infra file's lines with a holder and a page, as the build
 *    reads them), the merges' keys and the hand list's.
 * 3. On the site's own files: every key a line gives a page of scripts/species-list.txt or species-added.txt is in what
 *    the request asks for,
 *    Pinus sabiniana's second key 7564817 among them (the page the reviewer met, left out of the 17 December fill).
 * 4. The names the request reads are scripts/key-files.ts's, which the build's defaults are too, and each is a file.
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { readKeyLines, requestReadKeys, listRequest } from '../../scripts/read-keys';
import { READ_KEY_FILES, MERGES_FILE, EXTRA_KEYS_FILE, KEW_EXTRA_KEYS_FILE, INFRA_KEYS_FILE } from '../../scripts/key-files';
import { downloadKeysOf, parseSpeciesList, LIST_MAGIC, type ListEntry } from '../../scripts/select-species-lib';
import type { ExtraKey } from '../../src/lib/dossier/extra-keys';

const entry = (pageId: string, name: string, gbifKey: number | null): ListEntry => ({ kewId: pageId.slice(1), pageId: pageId as ListEntry['pageId'], name, author: '', family: '', reason: '', gbifKey });
const line = (page: number | string, key: number, label: string): ExtraKey => ({ page: typeof page === 'number' ? page : 0, ...(typeof page === 'string' ? { pageId: page } : {}), key, label, status: 'DOUBTFUL', kew: '-', kewLabel: '-', how: 'entry' });
const row = (page: number | string, key: number, label: string, tail = '') => `${page}\t${key}\t${label}\tDOUBTFUL\t1\t${label} (accepted)\tentry\t-\t-${tail}`;

describe('r335a 1: the request asks every key a page of the list reads', () => {
  const list = [entry('k380011', 'Pinus sabiniana', 5285255), entry('k2', 'Keyless kewensis', null)];
  it('a keyed page\'s second key, a keyless page\'s keys; not a page off the list', () => {
    const r = requestReadKeys(list, [line(5285255, 7564817, 'Pinus sabiniana Douglas'), line('k2', 111, 'Keyless kewensis L.'), line(999, 222, 'Off listus'), line('k9', 333, 'Off kewensis')]);
    expect(r.keys.sort()).toEqual([111, 7564817]);
    expect(r.pages).toBe(2);
    expect(r.byName).toEqual({ '5285255 reads Pinus sabiniana Douglas': 7564817, 'k2 reads Keyless kewensis L.': 111 });
    // Without the line, the second key is not asked: the list's own key is all.
    expect(requestReadKeys(list, []).keys).toEqual([]);
    expect(downloadKeysOf(list).keys).toEqual([5285255]);
  });
});

describe('r335a 1b: the request keysFor makes, on a list of two pages (the reviewer\'s reply 48, part 4)', () => {
  // keysFor (scripts/bulk-fetch.ts) asks for listRequest's `all`; bulk-fetch.ts runs when imported, so its list branch is
  // listRequest, tried here on a list and key files given, with nothing written and nothing asked.
  const list = [LIST_MAGIC, ['380011', 'Pinus sabiniana', 'Douglas', 'Pinaceae', 'inat 239 + gbif 24', '5285255'].join('\t'), ['2', 'Keyless kewensis', 'L.', 'Testaceae', 'inat 1 + gbif 0', '-'].join('\t'), ''].join('\n');
  const files: Record<string, string> = { 'scripts/extra-keys.txt': row(5285255, 7564817, 'Pinus sabiniana Douglas'), 'scripts/extra-keys-kew.txt': row('k2', 111, 'Keyless kewensis L.') };
  it('holds Pinus sabiniana\'s second key, 7564817, beside its own; without the line, it does not', () => {
    const r = listRequest(list, readKeyLines((p) => files[p] ?? null, () => []));
    expect(r.all).toContain(5285255);
    expect(r.all).toContain(7564817);
    expect(r.all.sort((a, b) => a - b)).toEqual([111, 5285255, 7564817]);
    expect(r.byName['5285255 reads Pinus sabiniana Douglas']).toBe(7564817);
    const without = listRequest(list, readKeyLines((p) => (p === 'scripts/extra-keys.txt' ? null : files[p] ?? null), () => []));
    expect(without.all).not.toContain(7564817);
  });
});

describe('r335a 2: the lines are the build\'s', () => {
  it('the three files, the infra file as the build reads it, the merges\' keys and the hand list\'s', () => {
    const files: Record<string, string> = {
      'scripts/extra-keys.txt': row(5285255, 7564817, 'Pinus sabiniana Douglas'),
      'scripts/extra-keys-kew.txt': row('k2', 111, 'Keyless kewensis L.'),
      // The build reads an infra line only with its holder (`from`) and a page id.
      'scripts/extra-keys-infra.txt': [row('k2', 444, 'Keyless var. a', '\t5285255\t-'), row(5285255, 555, 'No holder')].join('\n'),
      'scripts/merged-pages.txt': '666\t5285255\tPinus leavingii'
    };
    const ks = readKeyLines((p) => files[p] ?? null, () => [line('k2', 777, 'Hand keyed')]);
    expect(ks.map((k) => k.key).sort((a, b) => a - b)).toEqual([111, 444, 666, 777, 7564817]);
    expect(ks.find((k) => k.key === 666)).toMatchObject({ page: 5285255, how: 'merged' });
  });
});

describe('r335a 4: one name for each key file, for the build and the request', () => {
  it('the request reads scripts/key-files.ts\'s names, and every one of them is a file of the site', () => {
    expect([...READ_KEY_FILES]).toEqual([EXTRA_KEYS_FILE, KEW_EXTRA_KEYS_FILE, INFRA_KEYS_FILE]);
    const read: string[] = [];
    readKeyLines((p) => { read.push(p); return null; }, () => []);
    expect(read).toEqual([...READ_KEY_FILES, MERGES_FILE]);
    for (const f of read) expect(existsSync(f), f).toBe(true);
  });
});

describe('r335a 3: on the site\'s own files, no page\'s second key is left out', () => {
  it('every key a line gives a page of the list is asked, Pinus sabiniana\'s 7564817 among them', () => {
    // The list and the days' growth since (scripts/species-added.txt, round 110): the pages a new download is for.
    const list = ['scripts/species-list.txt', 'scripts/species-added.txt'].flatMap((f) => parseSpeciesList(readFileSync(f, 'utf8')));
    const lines = readKeyLines();
    const asked = new Set(['scripts/species-list.txt', 'scripts/species-added.txt'].flatMap((f) => listRequest(readFileSync(f, 'utf8'), lines).all));
    const keyed = new Set(list.flatMap((e) => (e.gbifKey != null ? [e.gbifKey] : [])));
    const ids = new Set(list.map((e) => e.pageId as string));
    const left = lines.filter((k) => (k.pageId ? ids.has(k.pageId) : keyed.has(k.page)) && !asked.has(k.key));
    expect(left.map((k) => `${k.pageId ?? k.page} ${k.key}`)).toEqual([]);
    expect(lines.some((k) => k.page === 5285255 && k.key === 7564817)).toBe(true);
    expect(asked.has(7564817)).toBe(true);
  });
});
