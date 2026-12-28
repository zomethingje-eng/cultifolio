/**
 * Round 354: the older-name keys (`scripts/kew-extra-keys.ts`) are read for every species the site has or has queued.
 *
 * 1. `everySpecies` is the list, the additions and what each queue still waits to add, once each, with Kew's id and key.
 * 2. No species without a GBIF key is left unread: each is in `extra-keys-kew.txt` or says why not in `extra-keys-kew-none.txt`.
 * 3. One GBIF request can ask for them all: `everyListText` reads back the same, and `listRequest` of it names every
 *    species' own key and every key the key files give its page.
 *
 * On 5a33184d the tool read the list of October alone: 1,293 live pages added since were in neither file, and said that
 * GBIF's records were not asked. All three FAILED.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { everySpecies, everyListText, parseSpeciesList, formatQueue, formatSecondQueue, LIST_MAGIC } from '../../scripts/select-species-lib';
import { listRequest, readKeyLines } from '../../scripts/read-keys';

const read = (f: string) => readFileSync(f, 'utf8');
const sp = (id: string, name: string, gbifKey: string | null) => ({ id, name, author: 'L.', family: 'Aizoaceae', gbifKey });

describe('r354a', () => {
  it('1. the list, the additions and both queues, once each', () => {
    const list = `${LIST_MAGIC}\n1\tAloe alpha\tL.\tAizoaceae\tinat 3 + gbif 0\t9001\n`, added = `${LIST_MAGIC}\n2\tAloe beta\tL.\tAizoaceae\tinat 1 + gbif 0; queued, added 2026-12-01\t-\n`;
    const first = formatQueue(['t'], [{ ...sp('2', 'Aloe beta', null), inat: 1, gbif: 0 }, { ...sp('3', 'Aloe gamma', '9003'), inat: 1, gbif: 0 }]);
    const second = formatSecondQueue(['t'], [{ ...sp('3', 'Aloe gamma', '9003'), open: 5, taxa: [{ id: 7, name: 'Aloe gamma' }] }, { ...sp('4', 'Aloe delta', null), open: 2, taxa: [{ id: 8, name: 'Aloe delta' }] }], { open: '2026-09-27', counts: '2026-11-22' });
    expect(everySpecies(list, added, first, second).map((e) => [e.pageId, e.name, e.author, e.family, e.gbifKey])).toEqual([
      ['k1', 'Aloe alpha', 'L.', 'Aizoaceae', 9001], ['k2', 'Aloe beta', 'L.', 'Aizoaceae', null], ['k3', 'Aloe gamma', 'L.', 'Aizoaceae', 9003], ['k4', 'Aloe delta', 'L.', 'Aizoaceae', null]
    ]);
    expect(everySpecies(list, null, null, null)).toHaveLength(1);
  });
  it('2. every species without a GBIF key is read, or says why it reads none', () => {
    const ids = (f: string) => read(f).split(/\r?\n/).filter((l) => l && !l.startsWith('#')).map((l) => l.split('\t')[0]);
    const said = new Set([...ids('scripts/extra-keys-kew.txt'), ...ids('scripts/extra-keys-kew-none.txt'), ...ids('scripts/extra-keys-infra.txt')]);
    const all = everySpecies(read('scripts/species-list.txt'), read('scripts/species-added.txt'), read('scripts/species-queue.txt'), read('scripts/species-queue-second.txt'), read('scripts/species-second-held.txt'));
    const left = all.filter((e) => e.gbifKey == null && e.kewId && !said.has(e.pageId));
    expect(left.map((e) => `${e.pageId} ${e.name}`).slice(0, 10)).toEqual([]);
  }, 30_000);
  it('3. one request names every key: the species\' own and those their pages read', () => {
    const all = everySpecies(read('scripts/species-list.txt'), read('scripts/species-added.txt'), read('scripts/species-queue.txt'), read('scripts/species-queue-second.txt'), read('scripts/species-second-held.txt'));
    const text = everyListText(all);
    expect(parseSpeciesList(text)).toEqual(all);
    const asked = new Set(listRequest(text).all);
    expect(all.filter((e) => e.gbifKey != null && !asked.has(e.gbifKey))).toEqual([]);
    const ids = new Set(all.map((e) => e.pageId as string)), own = new Set(all.map((e) => e.gbifKey));
    expect(readKeyLines().filter((k) => (k.pageId ? ids.has(k.pageId) : own.has(k.page)) && !asked.has(k.key))).toEqual([]);
  }, 30_000);
});
