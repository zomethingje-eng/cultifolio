/**
 * Round 326 (the coordinator's word of 19 December 2026): the soil card never says a bare "no entry". A page takes no
 * soil entry only where `soilTally` gives none, fewer than three of its cells holding a value on the map, and the closed
 * list says so in the card's own words. Every card of the four that is shown says why it took no entry.
 */
import { describe, expect, it } from 'vitest';
import { soilTally, groundEntries } from '../../src/lib/dossier/ground';
import { askedLines, LIST_SECTIONS_ALL, type ListEntry } from '../../src/lib/dossier/lists';
import { GROUND_CARDS } from '../../src/lib/dossier/list-cards-ux4';

const SOIL_NONE = 'no entry: fewer than three of its places have a value on the map';

const says = (id: string, e: ListEntry | undefined) => {
  const card = GROUND_CARDS.find((c) => c.id === id)!;
  return askedLines({ cards: [card], now: { v: 1, set: 'open', read: 'r326b-test', day: '2026-12-19', shards: 256, sources: [{ id, version: card.version }] }, entries: e === undefined ? {} : { [id]: e } }, LIST_SECTIONS_ALL).find((l) => l.id === id)!.says;
};

describe('r326b: the soil card says why it took no entry', () => {
  it('a soil page with no entry says the card\'s words', () => {
    expect(GROUND_CARDS.find((c) => c.id === 'soil-temperature')!.shown).toBe(true);
    expect(says('soil-temperature', undefined)).toBe(SOIL_NONE);
  });
  it('the words are the fill\'s rule: two cells with a value give no entry, three give a line', () => {
    const layer = (vals: Array<number | null>) => ({ at: (_r: number, c: number) => vals[c] ?? null });
    const cells = ['0:0', '0:1', '0:2'];
    const two = soilTally(cells, layer([1, 2, null]));
    expect(two).toBeNull();
    expect(groundEntries({ soil: two, rock: {}, hit: {} } as unknown as Parameters<typeof groundEntries>[0], {})['soil-temperature']).toBeUndefined();
    expect(soilTally(cells, layer([1, 2, 3]))).not.toBeNull();
  });
  it('no card of the four that is shown says a bare "no entry"', () => {
    for (const c of GROUND_CARDS.filter((x) => x.shown)) {
      expect(c.asked?.none, c.id).toBeTruthy();
      expect(says(c.id, undefined), c.id).not.toBe('no entry');
    }
  });
});
