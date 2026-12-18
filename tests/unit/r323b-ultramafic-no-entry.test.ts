/**
 * Round 323 (the reviewer's reply 38, part 4, wording A; the owner's yes of 18 December 2026): the ultramafic map's "no
 * entry" in three lines, each on a page of its own, by what the page's records inside the map's cover hold:
 *
 * - no record on mapped ultramafic rock: "no entry: mapped ultramafic rock under none of its records with exact
 *   coordinates" (51);
 * - one or more, under a tenth: "no entry: mapped ultramafic rock under fewer than a tenth of its records" (no code: the
 *   card's own words, as before);
 * - one, a tenth or more, under the floor's two: "no entry: mapped ultramafic rock under one of its records only" (52).
 *
 * At the floor (two records and a tenth) the page is taken, as before. The three are counted apart and add up to the
 * card's no entries (list-build prints each).
 */
import { describe, expect, it } from 'vitest';
import { groundEntries, GROUND_FLOOR, type GroundLine } from '../../src/lib/dossier/ground';
import { askedLines, listState, LIST_SECTIONS_ALL, LIST_WHY, NO_ENTRY, type ListEntry } from '../../src/lib/dossier/lists';
import { GROUND_CARDS } from '../../src/lib/dossier/list-cards-ux4';
import { groundLoaded, GROUND_LIST_READERS } from '../../scripts/ground/shards';
import type { PageEntry } from '../../scripts/lists/loader';

const card = GROUND_CARDS.find((c) => c.id === 'rock-ultramafic')!;
const asked = (e: ListEntry | undefined) => askedLines({ cards: [card], now: { v: 1, set: 'open', read: 'r323b-test', day: '2026-12-18', shards: 256, sources: [{ id: card.id, version: card.version }] }, entries: e === undefined ? {} : { [card.id]: e } }, LIST_SECTIONS_ALL).find((l) => l.id === card.id)!;
const line = (key: string, records: number, hits: number, outside = 0): GroundLine => ({ key, hit: { 'rock-ultramafic': { records, hits, rounded: 0, ...(outside ? { outside } : {}) } } });
const entry = (l: GroundLine) => groundEntries(l, {})['rock-ultramafic'];

const NONE = 'no entry: mapped ultramafic rock under none of its records with exact coordinates';
const TENTH = 'no entry: mapped ultramafic rock under fewer than a tenth of its records';
const ONE = 'no entry: mapped ultramafic rock under one of its records only';

describe('r323b: the ultramafic map\'s no entry, three lines', () => {
  it('the floor is two records and a tenth, as round 277\'s', () => expect(GROUND_FLOOR).toMatchObject({ places: 2, share: 0.1 }));

  it('1. no record on the map: "under none of its records with exact coordinates" (51), outside records or not', () => {
    for (const l of [line('a', 10, 0), line('b', 3, 0, 7)]) {
      expect(entry(l)).toBe(NO_ENTRY.noHit);
      expect(asked(entry(l))).toMatchObject({ state: 'none', says: NONE });
    }
  });

  it('2. one or more under a tenth: "fewer than a tenth" (no code), as before', () => {
    for (const l of [line('c', 40, 3), line('d', 141, 2, 12), line('e', 20, 1), line('f', 11, 1)]) {
      expect(entry(l)).toBeUndefined();
      expect(asked(entry(l))).toMatchObject({ state: 'none', says: TENTH });
    }
  });

  it('3. one record that is a tenth or more: "under one of its records only" (52)', () => {
    for (const l of [line('g', 5, 1), line('h', 10, 1), line('i', 1, 1), line('j', 2, 1, 4)]) {
      expect(entry(l)).toBe(NO_ENTRY.oneHit);
      expect(asked(entry(l))).toMatchObject({ state: 'none', says: ONE });
    }
  });

  it('at the floor the page is taken, as before; outside the cover entirely it is not asked', () => {
    expect(asked(entry(line('k', 10, 2)))).toMatchObject({ state: 'taken' });
    expect(asked(entry(line('l', 20, 2)))).toMatchObject({ state: 'taken' });
    expect(asked(entry(line('m', 0, 0, 9)))).toMatchObject({ state: 'not-asked' });
  });

  it('the codes are no entry, with the reviewer\'s words, and the card keeps "fewer than a tenth" for none uncoded', () => {
    expect(listState({ x: 51 }, 'x')).toEqual({ state: 'none', why: 51 });
    expect(listState({ x: 52 }, 'x')).toEqual({ state: 'none', why: 52 });
    expect(`no entry: ${LIST_WHY[51]}`).toBe(NONE);
    expect(`no entry: ${LIST_WHY[52]}`).toBe(ONE);
    expect(`no entry: ${card.asked?.none}`).toBe(TENTH);
  });

  it('the three are counted apart and add up to the card\'s no entries', () => {
    const lines = [line('a', 10, 0), line('b', 3, 0, 7), line('c', 40, 3), line('e', 20, 1), line('g', 5, 1), line('h', 10, 1), line('i', 1, 1), line('k', 10, 2)];
    const ds = [{ card, reader: GROUND_LIST_READERS.find((r) => r.id === card.id)! }] as never;
    const byWhy = {} as Record<string, Record<number, number>>;
    const [u] = groundLoaded(ds, lines, {}, lines.map((l) => ({ key: l.key }) as PageEntry), byWhy);
    expect(u.count).toMatchObject({ taken: 1, none: 7 });
    expect(byWhy[card.id]).toEqual({ 51: 2, 52: 3 });
    expect(u.count.none - 2 - 3).toBe(2); // fewer than a tenth: c, e
  });
});
