/**
 * Rounds 324 and 325 (the owner's D108; wording B as ruled): the two rock maps' cards, shown. A page with places inside the
 * map's cover but fewer than three of them on a mapped unit takes no entry (rockWords gives no line under three), and the
 * closed list says why in the card's own words: "no entry: fewer than three of its places lie on a mapped unit". None of
 * its places on a mapped unit keeps code 50's words. The ultramafic map's own line (round 323) is untouched.
 */
import { describe, expect, it } from 'vitest';
import { rockWords, type RockTally } from '../../src/lib/dossier/ground';
import { askedLines, LIST_SECTIONS_ALL, NO_ENTRY, type ListEntry } from '../../src/lib/dossier/lists';
import { GROUND_CARDS } from '../../src/lib/dossier/list-cards-ux4';

/** The rock maps shown, one a round. */
const ROCK = ['rock-usgs', 'rock-egdi'];
const WORDING_B = 'no entry: fewer than three of its places lie on a mapped unit';

const says = (id: string, e: ListEntry | undefined) => {
  const card = GROUND_CARDS.find((c) => c.id === id)!;
  return askedLines({ cards: [card], now: { v: 1, set: 'open', read: 'r324a-test', day: '2026-12-18', shards: 256, sources: [{ id, version: card.version }] }, entries: e === undefined ? {} : { [id]: e } }, LIST_SECTIONS_ALL).find((l) => l.id === id)!.says;
};
const tally = (on: number[], notMapped = 0): RockTally => ({ places: on.reduce((a, b) => a + b, 0) + notMapped, rounded: 0, by: on.map((k, i) => [i + 1, k] as [number, number]), notMapped, offMap: 0 });

describe('r324a: the rock maps\' "no entry"', () => {
  it('each rock map shown says wording B where it took no entry with no code', () => {
    for (const id of ROCK) {
      expect(GROUND_CARDS.find((c) => c.id === id)!.shown, id).toBe(true);
      expect(says(id, undefined), id).toBe(WORDING_B);
    }
  });
  it('none of its places on a mapped unit keeps code 50\'s words', () => {
    for (const id of ROCK) expect(says(id, NO_ENTRY.noUnit), id).toBe('no entry: none of its places lies on a mapped unit');
  });
  it('fewer than three places on a unit is no line, three is a line: the edge wording B names', () => {
    const map = { name: (c: number) => `Rock ${c}` } as unknown as Parameters<typeof rockWords>[1];
    expect(rockWords(tally([2], 5), map)).toBeNull();
    expect(rockWords(tally([1, 1], 0), map)).toBeNull();
    expect(rockWords(tally([3], 0), map)).not.toBeNull();
  });
  it('the ultramafic map keeps its own line', () => {
    expect(says('rock-ultramafic', undefined)).toBe('no entry: mapped ultramafic rock under fewer than a tenth of its records');
  });
});
