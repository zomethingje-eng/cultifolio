/**
 * Round 435 (the reviewer's reply 136, docs/REVIEW-ROUND-435.md): a plant whose food GRIN records under a subspecies or variety alone.
 * Proves:
 *
 * 1. The reader takes, from GRIN's own two tables, whether a subspecies or variety of the species has a use, a food, and a food beside
 *    a poison class of that same subspecies or variety; a form, a synonym and a class name are not taken.
 * 2. Such a page has the caution in the words agreed, and the ones that name no food where GRIN holds a poison class; the row of uses
 *    shows the species' own uses and nothing of the subspecies.
 * 3. "Lists asked for this page" says "recorded under a subspecies or variety, not the species", and "no entry" for a plant GRIN lacks.
 *
 * On 1fc6781a: 1, 2 and 3 FAILED (no row below the species was read; no note; "no entry").
 */
import { describe, expect, it } from 'vitest';
import * as F from '../../src/lib/dossier/food-note';
import { askedLines, listRows, NO_ENTRY, NOT_SHOWN, type ListEntry, type ListShown } from '../../src/lib/dossier/lists';
import { LIST_CARDS } from '../../src/lib/dossier/list-cards';
import { LIST_READERS, grinUseRows } from '../../scripts/lists/descriptions';

const uses = LIST_READERS.find((r) => r.id === 'grin-uses')!, card = LIST_CARDS.find((c) => c.id === 'grin-uses')!;
const name = (id: string, rank: string, n: string, status = '') => [id, 'g', '', rank, n, 'L.', status];
const names = [['h'], name('1', 'species', 'Olea europaea'), name('2', 'subspecies', 'Olea europaea subsp. europaea'), name('3', 'species', 'Zea mays'), name('4', 'variety', 'Zea mays var. mays'), name('5', 'f.', 'Zea mays f. x'), name('6', 'subspecies', 'Zea mays subsp. old', 'synonym')];
const use = (id: string, cls: string, kind = '') => [id, `Economic Use - ${cls}`, kind];
const facts = (n: string, rows: string[][]) => [...new Set(grinUseRows(names, [['h'], ...rows]).filter((r) => r.name === n).map((r) => r.fact))] as string[];
/** The entry the loader writes for a page matched by a name of its own (scripts/lists/loader.ts). */
const entry = (f: string[]): ListEntry => { const q = uses.quiet!(f); if (q !== false) return NOT_SHOWN.own + (q === true ? 0 : Number(q)); const w = uses.word(f)!; return Array.isArray(w) ? w.join('\n') : (w as ListEntry); };
const page = (e: ListEntry | null): ListShown => ({ cards: [card], now: { v: 1, set: card.set, read: 'x', day: '2026-12-28', shards: 256, sources: [{ id: card.id, version: card.version }] }, entries: e === null ? {} : { 'grin-uses': e } });
const note = (e: ListEntry) => F.foodNote(true, [page(e)]);
const says = (e: ListEntry | null) => askedLines(page(e)).map((l) => l.says);
const BELOW = 'recorded under a subspecies or variety, not the species';

const olive = facts('Olea europaea', [use('1', 'Medicines', 'folklore'), use('2', 'Human food', 'fruit')]);
const maize = facts('Zea mays', [use('4', 'Human food', 'cereal')]);
const kept = facts('Zea mays', [use('4', 'Human food', 'cereal'), use('4', 'Vertebrate poisons', 'mammals')]);
const other = facts('Zea mays', [use('4', 'Environmental', 'ornamental')]);

describe('r435a', () => {
  it('1: what GRIN holds below the species, and no use of it by name', () => {
    expect(olive).toHaveLength(2); expect(maize).toHaveLength(1); expect(new Set([maize[0], kept[0], other[0]]).size).toBe(3);
    expect([...olive.slice(1), ...maize, ...kept, ...other].join()).not.toMatch(/fruit|cereal|mammals|ornamental/);
    expect(facts('Zea mays', [use('5', 'Human food', 'cereal'), use('6', 'Human food', 'cereal')])).toEqual([]);
  });
  it('2: the caution, in the agreed words, and the species\' own row', () => {
    const food = 'GRIN Taxonomy records a subspecies or variety of this plant as a food. Where it is grown, some records here may be of planted or escaped ones.';
    const used = 'GRIN Taxonomy records people using a subspecies or variety of this plant. Where it is grown, some records here may be of planted or escaped ones.';
    expect(note(entry(olive))).toBe(food);
    expect(listRows(page(entry(olive))).map((r) => r.text)).toEqual(['medicines (folklore)']);
    expect(note(entry(maize))).toBe(food);
    expect(note(entry(kept))).toBe(used);
    expect(note(entry(other))).toBeNull();
    // A poison class of the plant itself; uses not shown for another reason; and each matched by its accepted name.
    const own = (o: string) => entry([o, ...maize]);
    expect(note(own('Vertebrate poisons: mammals'))).toBe(used);
    expect(note(own('Weed: '))).toBe(food);
    for (const o of ['Vertebrate poisons: mammals', 'Weed: ']) { const e = own(o) as number; expect(note(e + 10)).toBe(note(e)); expect(says(e)).toEqual(says(NOT_SHOWN.own)); }
    expect(note(`\t${String(entry(olive))}`)).toBe(food);
    // The species' own food speaks first, as before.
    expect(note(entry(['Human food: fruit', ...kept]))).toBe(F.FOOD_NOTE);
    expect(note(entry(['Human food: fruit', 'Vertebrate poisons: mammals', ...maize]))).toBe(F.USED_NOTE);
    expect(F.foodNote(false, [page(entry(maize))])).toBeNull();
  });
  it('3: the record says where GRIN holds it', () => {
    for (const f of [maize, kept, other]) expect(says(entry(f))).toEqual([BELOW]);
    expect([entry(other), entry(maize), entry(kept)]).toEqual([NO_ENTRY.below, NO_ENTRY.belowFood, NO_ENTRY.belowFoodKept]);
    expect(says(entry(olive))).toEqual(['taken']);
    expect(says(null)).toEqual(['no entry']);
  });
});
