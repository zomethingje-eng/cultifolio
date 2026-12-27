/**
 * Round 297's interface for the list sources' spots on the species page (src/lib/dossier/lists.ts), landed before the
 * rows so that the round that adds the spots to the page and the round that fills them build on one thing. What each
 * part proves:
 *
 * 1. A shard's numbers that this round names (2; 10 to 21) draw no row. The first test passed on main before the
 *    numbers were named (27396b7d: an entry of a shape the code did not know was read as nothing drawn), so a build
 *    that writes them is safe beside the code main serves; the rest say what each is read as now.
 * 2. The spots: the two the page draws and the six it does not yet. A card shown in a spot not drawn is not sound, so
 *    it is drawn nowhere and listed on no About page; the round that adds a spot changes one word.
 * 3. `listSpots` returns today's two strings and nothing elsewhere; `listsHtml` is what it was.
 * 4. The UX-4 hand-off's cards and readers have a file of their own, empty, joined by one line each.
 *
 * On 27396b7d (main before this commit): 1's first test PASSED, as it must; the others cannot pass (they import what
 * the commit adds).
 *
 * Round 297 fills the spots: 3's last test and 4 say what holds from then (the switch opens a section of no lines; the
 * seven sources' cards, none shown).
 */
import { describe, it, expect } from 'vitest';
import * as lists from '$dossier/lists';
import { cardFaults, cardsShown, listRows, listsHtml, listState, listTable, type ListCard, type ListEntry, type ListNow, type ListShown } from '$dossier/lists';
import { LIST_CARDS } from '$dossier/list-cards';
import { LIST_CARDS_UX4 } from '$dossier/list-cards-ux4';
import { LIST_READERS } from '../../scripts/lists/descriptions';
import { LIST_READERS_UX4 } from '../../scripts/lists/descriptions-ux4';

const card = (o: Partial<ListCard> = {}): ListCard => ({
  id: 'test-class', shown: true, set: 'open', section: 'what', label: 'Class', name: 'Testus et al. 2020', part: 'The class', source: 'Testus et al. 2020, a made-up source', credit: 'Testus et al. 2020',
  version: 'version 2', licence: 'CC BY 4.0', licenceRead: '2026-12-16', files: [{ file: 'testus.csv', bytes: 1, sha256: '0'.repeat(64) }], ...o
});
const nowOf = (cards: readonly ListCard[]): ListNow => ({ v: 1, set: 'open', read: '2026-12-17-0badf00d', day: '2026-12-17', shards: 4, sources: cards.map((c) => ({ id: c.id, version: c.version })) });
const page = (cards: readonly ListCard[], entries: Record<string, ListEntry> | null): ListShown => ({ cards, now: nowOf(cards), entries });
/** The table as this interface landed (a92ef4f3): two spots drawn. Round 327 turned five of the other six and round 315 `cold`; a later spot is as these were. */
const BEFORE: lists.ListDrawn = { ...lists.LIST_SECTIONS_ALL, life: 'not yet drawn', traits: 'not yet drawn', cold: 'not yet drawn', names: 'not yet drawn', asked: 'not yet drawn', ground: 'not yet drawn' };
const CODES = [2, 10, 11, 20, 21, 30, 31, 36, 37, 40, 47];

describe('r297d 1: a shard\'s numbers draw no row', () => {
  it('2 and 10 to 47 draw nothing in either spot (so on main before they were named)', () => {
    for (const code of CODES) {
      const entries = { 'test-class': code } as unknown as Record<string, ListEntry>;
      expect(listRows(page([card()], entries)), String(code)).toEqual([]);
      expect(listsHtml([page([card()], entries), page([card({ section: 'wild' })], entries)]), String(code)).toEqual({ what: '', wild: '' });
    }
    // A fact beside them is drawn as it was.
    expect(listRows(page([card(), card({ id: 'other' })], { 'test-class': 'A', other: 37 } as unknown as Record<string, ListEntry>)).map((r) => [r.id, r.text])).toEqual([['test-class', 'A']]);
  });
  it('what each is read as: 2 and 30 to 49 not shown; 10 to 19 not matched and 20 to 29 not asked, with why', () => {
    expect(listState({ a: 2 }, 'a')).toEqual({ state: 'not-shown' });
    expect(lists.NOT_MATCHED).toEqual({ twoSpecies: 10, synonym: 11 });
    // Reply 12, 1d: a term with no words and two entries that differ are not about a name: not shown, with the card's own reasons.
    expect(lists.NOT_SHOWN).toEqual({ own: 30, twoEntries: 36, notWorded: 37, roundedOnly: 38 }); // 38: round 301b's
    for (const why of Object.values(lists.NOT_SHOWN)) expect(listState({ a: why }, 'a')).toEqual({ state: 'not-shown', why });
    // Round 297 adds two for the UX-4 cards' places (22, 23), in this one table.
    expect(lists.NOT_ASKED).toEqual({ outside: 20, noKewName: 21, placesNotRead: 22, notDerived: 24, noClimate: 25, ofAreas: 26 }); // round 301b's
    for (const why of Object.values(lists.NOT_MATCHED)) expect(listState({ a: why }, 'a')).toEqual({ state: 'not-matched', why });
    for (const why of Object.values(lists.NOT_ASKED)) expect(listState({ a: why }, 'a')).toEqual({ state: 'not-asked', why });
    expect(listState({ a: 0 }, 'a')).toEqual({ state: 'not-matched' });
    expect(listState({ a: 1 }, 'a')).toEqual({ state: 'not-asked' });
  });
  it('a number outside them is never a fact and never none', () => {
    // 50 to 59 are no entry, and why (round 301b): 60 is outside every code.
    for (const odd of [3, 9, 60, 10.5, -1]) expect(listState({ a: odd }, 'a'), String(odd)).toEqual({ state: 'not-asked' });
  });
  it('2 draws nothing also where the card says what none reads as: held is not none, not matched or not asked', () => {
    const none = 'not in the list of Testus et al. 2020';
    expect(listRows(page([card({ none })], { 'test-class': 2 }))).toEqual([]);
    expect(listRows(page([card({ none })], {})).map((r) => r.state)).toEqual(['none']);
    expect(listRows(page([card({ none })], { 'test-class': 11 })).map((r) => r.state)).toEqual(['not-matched']);
    expect(listRows(page([card({ none })], { 'test-class': 20 })).map((r) => r.state)).toEqual(['not-asked']);
  });
});

describe('r297d 2: the spots of the page', () => {
  it('the page draws all ten (round 425: `brief`; round 418 added `flower`; round 327 turned five, in the push that carried each spot\'s filled proof; round 315 turned `cold`)', () => {
    expect(lists.LIST_SECTIONS).toEqual({ what: 'drawn', wild: 'drawn', flower: 'drawn', brief: 'drawn', life: 'drawn', traits: 'drawn', cold: 'drawn', names: 'drawn', asked: 'drawn', ground: 'drawn' });
    expect(lists.sectionsSound(lists.LIST_SECTIONS)).toBe(true);
    expect(Object.keys(lists.LIST_SECTIONS_ALL)).toEqual(Object.keys(lists.LIST_SECTIONS));
    expect(new Set(Object.values(lists.LIST_SECTIONS_ALL))).toEqual(new Set(['drawn']));
  });
  it('a card shown in a spot not drawn is not sound: on no page and no About page; unshown, or once the spot is drawn, it is', () => {
    for (const section of ['life', 'traits', 'cold', 'names', 'ground'] as const) {
      // Round 297: the inside of the page's own Life form row takes a row of the form "under" and no other.
      const c = section === 'life' ? card({ section, rows: [{ section, label: 'Class', form: 'under' }] }) : card({ section });
      expect(cardFaults(c, BEFORE), section).toEqual([`shown in "${section}", which the page does not draw yet`]);
      expect(cardFaults({ ...c, shown: false }, BEFORE), section).toEqual([]);
      expect(cardsShown([c], nowOf([c]), BEFORE), section).toEqual([]);
      expect(listRows(page([c], { 'test-class': 'A' }), BEFORE), section).toEqual([]);
      expect(listTable([{ cards: [c], now: nowOf([c]) }]).map((r) => r.id), section).toEqual(['test-class']); // drawn today, so on the About page (`cold` since round 315)
      const then = { ...BEFORE, [section]: 'drawn' as const };
      expect(cardFaults(c, then), section).toEqual([]);
      expect(cardsShown([c], nowOf([c]), then).map((x) => x.id), section).toEqual(['test-class']);
    }
  });
  it('no row is drawn in "asked", and a section that is no spot is refused by name', () => {
    expect(cardFaults(card({ section: 'asked' }), lists.LIST_SECTIONS_ALL)).toEqual(['section "asked" is not one a row is drawn in (what, wild, life, traits, cold, names, ground, flower, brief)']);
    expect(cardFaults(card({ section: 'attic' as never }))[0]).toMatch(/^section "attic" is not one a row is drawn in/);
  });
});

describe('r297d 3: what the page asks for', () => {
  const cards = [card({ id: 'a-row' }), card({ id: 'b-line', section: 'wild' })];
  const entries = { 'a-row': '1', 'b-line': '2' };
  it('listSpots: the two strings in what and wild, the empty string in a spot with no row, no ground, and what each list gave', () => {
    const s = lists.listSpots([page(cards, entries), null], { lifeform: 'tree', wildPhoto: true });
    expect(lists.listSpots([page(cards, entries), null], { lifeform: 'tree', wildPhoto: true }, BEFORE).asked).toBe('');
    expect(Object.keys(s).sort()).toEqual(['what', 'wild', 'flower', 'brief', 'life', 'traits', 'cold', 'names', 'asked', 'ground'].sort()); // round 418: `flower`
    expect(s.what).toContain('id="ls-a-row"');
    expect(s.wild).toContain('id="ls-b-line"');
    expect([s.life, s.traits, s.cold, s.names, s.ground]).toEqual(['', '', '', '', null]);
    expect(s.asked).toMatch(/^<table class="ls-asked"><tbody>(<tr data-ls="taken">.*?<\/tr>){2}<\/tbody><\/table>/);
    expect(lists.listSpots([], { lifeform: null, wildPhoto: false })).toEqual({ what: '', wild: '', flower: '', brief: '', life: '', traits: '', cold: '', names: '', asked: '', ground: null });
  });
  it('listsHtml is those two, as it was', () => {
    const s = lists.listSpots([page(cards, entries)], { lifeform: null, wildPhoto: false });
    expect(listsHtml([page(cards, entries)])).toEqual({ what: s.what, wild: s.wild });
  });
  it('a wild photograph alone opens no "What it grows on": the switch is off; on, it opens a section of no lines', () => {
    expect(lists.GROUND_PHOTO_ALONE).toBe(false);
    expect(lists.listSpots([page(cards, entries)], { lifeform: null, wildPhoto: true }, lists.LIST_SECTIONS_ALL).ground).toBeNull();
    expect(lists.listSpots([page(cards, entries)], { lifeform: null, wildPhoto: true }, lists.LIST_SECTIONS_ALL, true).ground).toEqual({ html: '', closed: '', index: '', foot: '' });
  });
});

describe('r297d 4: the UX-4 hand-off\'s file of its own', () => {
  // Round 301 fills it: the four maps' cards, none shown, and their readers (by place), joined after round 297's seven and round 298's one.
  it('joined to the cards and the readers after round 297\'s seven and round 298\'s one, once each', () => {
    const ux4 = ['soil-temperature', 'rock-usgs', 'rock-egdi', 'rock-ultramafic'];
    expect(LIST_CARDS_UX4.map((c) => c.id)).toEqual(ux4);
    expect(LIST_READERS_UX4.map((r) => r.id)).toEqual(ux4);
    expect(LIST_CARDS.map((c) => c.id)).toEqual(['growth-form', 'storage-organ', 'seed-dormancy', 'grin-uses', 'grin-names', 'brazil-flora', 'glonaf', 'eive', 'eflora-habitat', 'eflora-flowering', ...ux4]); // round 418: the e-Flora's two
    expect(LIST_READERS.map((r) => r.id).sort()).toEqual(LIST_CARDS.map((c) => c.id).sort());
    expect(LIST_CARDS.filter((c) => c.shown).map((c) => c.id)).toEqual(['growth-form', 'storage-organ', 'seed-dormancy', 'grin-uses', 'brazil-flora', 'glonaf', 'eive', 'eflora-habitat', 'eflora-flowering', 'soil-temperature', 'rock-usgs', 'rock-egdi', 'rock-ultramafic']); // rounds 323 to 326, 346
  });
});
