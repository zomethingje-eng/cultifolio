/**
 * Round 429 (the reviewer's reply 134): the caution over a climate on a plant GRIN records as a human food whose uses the page does
 * not list, and "wild spots" in the last two places.
 *
 * On 14c89246: 1 FAILED (no reason of its own, so no note: the olive), 2 FAILED (the food cut off the line), 3 FAILED ("open records").
 */
import { describe, expect, it } from 'vitest';
import { FOOD_NOTE, USED_NOTE, foodNote } from '../../src/lib/dossier/food-note';
import { NOT_SHOWN, askedLines, listRows, type ListShown } from '../../src/lib/dossier/lists';
import { LIST_CARDS } from '../../src/lib/dossier/list-cards';
import { LIST_READERS } from '../../scripts/lists/descriptions';
import { noClimateDescription } from '../../src/lib/ui/ref/head';

const uses = LIST_READERS.find((r) => r.id === 'grin-uses')!;
const shown = (g: string | number) => [{ cards: [], now: {}, entries: { 'grin-uses': g } } as unknown as ListShown];

describe('r429a 1: a food whose uses are kept back', () => {
  it('the reader tells it from a plant kept back with no food', () => {
    expect(uses.quiet!(['Human food: fruit', 'Vertebrate poisons: mammals'])).toBe(1);
    expect(uses.quiet!(['Medicines: folklore', 'Vertebrate poisons: mammals'])).toBe(true);
    expect(uses.quiet!(['Animal food: fodder', 'Non-vertebrate poisons: insects'])).toBe(true);
    expect(uses.quiet!(['Human food: fruit'])).toBe(false);
  });
  it('the note names no food and no poison; the first reason, and a read made before, give none', () => {
    expect(USED_NOTE).toBe('GRIN Taxonomy records people using this plant. Where it is grown, some records here may be of planted or escaped ones.');
    expect(USED_NOTE).not.toMatch(/food|eat|poison|toxic/i);
    for (const e of [NOT_SHOWN.own + 1, NOT_SHOWN.own + 11]) { expect(foodNote(true, shown(e))).toBe(USED_NOTE); expect(foodNote(false, shown(e))).toBeNull(); }
    for (const e of [NOT_SHOWN.own, NOT_SHOWN.own + 10, NOT_SHOWN.twoEntries, 1, 0]) expect(foodNote(true, shown(e))).toBeNull();
  });
  it('both reasons read the same in "Lists asked for this page", and neither draws a row', () => {
    const card = LIST_CARDS.find((c) => c.id === 'grin-uses')!;
    const of = (e: number): ListShown => ({ cards: [card], now: { v: 1, set: card.set, read: 'x', day: '2026-12-28', shards: 256, sources: [{ id: card.id, version: card.version }] }, entries: { 'grin-uses': e } });
    const said = (e: number) => askedLines(of(e)).map((l) => l.says);
    expect(said(NOT_SHOWN.own)).toEqual(['not shown: its uses in the list are not ones the site shows']);
    expect(said(NOT_SHOWN.own + 1)).toEqual(said(NOT_SHOWN.own));
    expect(listRows(of(NOT_SHOWN.own + 1))).toEqual([]);
  });
});

describe('r429a 2: a food past the line', () => {
  it('is named in the last place shown', () => {
    const w = uses.word(['Materials: wood', 'Fuels: charcoal', 'Environmental: ornamental', 'Medicines: folklore', 'Bee plants: honey production', 'Human food: seeds'])!;
    expect(w).toBe('materials (wood); fuels (charcoal); environmental (ornamental); human food (seeds) and 2 more classes');
    expect(foodNote(true, shown(String(w)))).toBe(FOOD_NOTE);
  });
  it('a line that names it already is as it was', () => {
    expect(uses.word(['Human food: seeds', 'Materials: wood'])).toBe('human food (seeds); materials (wood)');
  });
});

describe('r429a 3: wild spots', () => {
  const base = (x: object) => ({ name: { scientific: 'Tillandsia tectorum', family: 'Bromeliaceae' }, climate: { status: 'none' }, native: 1, photos: 0, summary: false, kew: null, nativeNames: ['Peru'], synonyms: [], ...x }) as unknown as Parameters<typeof noClimateDescription>[0];
  it('in the description of a page with no climate; a cultigen has spots', () => {
    expect(noClimateDescription(base({ records: 1 }))).toContain('; 1 wild spot in its range (GBIF).');
    expect(noClimateDescription(base({ records: 12, cultigen: true }))).toContain('; 12 spots in its range (GBIF).');
  });
});
