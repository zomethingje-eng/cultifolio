/**
 * Round 297 (docs/REVIEW-ROUND-297.md): what the round adds to the list sources' model (src/lib/dossier/lists.ts), as
 * the reviewer's reply 11 (17 December 2026) draws a row. What each part proves:
 *
 * 1. Where a row is drawn is data: its section and order. The rows of a spot follow `order`, lowest first, whatever
 *    the cards' own order; a row with no order follows the numbered ones; moving a row to another spot or position is
 *    a change of those two fields and of no code.
 * 2. A page the source holds and states nothing drawn of (not shown: 2, or 30 to 49 in a shard, with the card's
 *    reason) draws no row, also where the card says what none reads as: it is never said as none, as not matched or
 *    as not asked. A page matched by its accepted name, where the words are also an older name of another species,
 *    carries a mark the row does not draw and the closed list says (the owner's ruling of 17 December 2026).
 * 3. A card of the open set under a licence the open set does not take is not sound: no build takes it and no page
 *    draws it (the owner's decision of 15 December 2026, D19, point 2).
 * 4. /about/data's rows carry each source's fixed tables of terms and its notes, from the same cards; a table that is
 *    not a title, two headings and rows of two words is a fault.
 * 5. The fixture's made-up cards hold each of these for the browser's test (r297c).
 * 6. The spots of the page: a card shown in a spot the page does not draw yet is not sound, so it is drawn nowhere and
 *    named on no About page; the round that adds the spot changes one word, and the rows are there.
 * 7. A source's rows are its card's: two rows from the two parts of one entry, each with its key, label and credit; a
 *    part the page has none of draws no row.
 * 8. The credit: the card's words with their linked words, to the source or to a page of the site, every word
 *    escaped; a credit of unbalanced braces is a fault; with none, round 291's full credit.
 * 9. The forms: figures (a name, the figure, what a higher one means); under (inside the page's own Life form row:
 *    Kew's words first, the source's under them, and not said twice where each is a whole word of Kew's phrase).
 * 10. "Lists asked for this page": one line a source in the cards' order, each of the five states in its own words
 *    (taken, no entry, name not matched, not shown, not asked) and the reason where the shard holds one, as the
 *    reviewer's reply 12 words them; none is ever said as another; nothing where no list is shown.
 * 11. "What it grows on": nothing at all where the page has no kind; a wild photograph alone opens it only by the
 *    switch.
 * 12. The reviewer's budget, on the seven sources' own cards with the longest entries their readers write: no row
 *    over 600 bytes. (The page's 3,000 is held on real pages, by the read-back of a build.)
 * 13. A temperature in both units, and what the second unit costs of the row's budget.
 * 14. No label is followed by a colon: a label and its value are two elements (reply 12, 1c).
 * 15. No row without "Lists asked for this page": on every fixture page and for every real card a drawn row means
 *    the closed list is drawn, and a table of spots is sound only so (the owner's ruling on the short credits).
 * 16. A row of the page's fact list is one element, so the page's two columns never split a row (reply 16, part 4).
 * 17. Round 315 (the reviewer's reply 22), written in round 327: a fact whose section the page does not draw is
 *    drawn nowhere and the closed list says "not shown: this page has no "How cold it gets" section, where it would
 *    stand", never "taken"; a page that says nothing of its sections is as before; five states stay five.
 *
 * Round 327 turned every spot's word but `cold` (5 and 6): the closed list and five spots are drawn, and a card shown
 * in `cold` is still not sound.
 *
 * On 27396b7d (main before this round) it cannot pass: no order, no entry 2, no licence guard, no terms, none of 6 to
 * 12. Checked to fail one change at a time on this round's code: see the round's record.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  askedHtml, askedLines, cardFaults, cardsShown, listPlain, listRowHtml, listRows, listSpots, listsHtml, listState, listTable, listTemp, noHomeWords, rowSpecs, sectionsSound,
  GROUND_PHOTO_ALONE, LIST_BUDGET, LIST_NO_HOME, LIST_SECTIONS, LIST_ACCEPTED_SHIFT, LIST_ACCEPTED_WORDS, LIST_BY_ACCEPTED, LIST_SECTIONS_ALL, LIST_WHY, NOT_ASKED, NOT_MATCHED, NOT_SHOWN, OPEN_LICENCES,
  type ListCard, type ListDrawn, type ListEntry, type ListNow, type ListShown
} from '$dossier/lists';
import { LIST_CARDS } from '$dossier/list-cards';

const card = (o: Partial<ListCard> = {}): ListCard => ({
  id: 'test-class', shown: true, set: 'open', section: 'what', label: 'Class', name: 'Testus et al. 2020', part: 'The class', source: 'Testus et al. 2020, a made-up source', credit: 'Testus et al. 2020',
  version: 'version 2', licence: 'CC BY 4.0', licenceRead: '2026-12-16', files: [{ file: 'testus.csv', bytes: 1, sha256: '0'.repeat(64) }], ...o
});
const nowOf = (cards: readonly ListCard[]): ListNow => ({ v: 1, set: 'open', read: '2026-12-17-0badf00d', day: '2026-12-17', shards: 4, sources: cards.map((c) => ({ id: c.id, version: c.version })) });
const page = (cards: readonly ListCard[], entries: Record<string, ListEntry> | null): ListShown => ({ cards, now: nowOf(cards), entries });
const ids = (html: string) => (html.match(/id="ls-[a-z-]+"/g) ?? []).map((x) => x.slice(7, -1));
const NO_PAGE = { lifeform: null, wildPhoto: false };
/** The page as main drew it before round 327 turned five of the six words: for what a spot not yet drawn must do, which `cold` did until round 315 and a later spot will need again. */
const BEFORE: ListDrawn = { ...LIST_SECTIONS_ALL, life: 'not yet drawn', traits: 'not yet drawn', cold: 'not yet drawn', names: 'not yet drawn', asked: 'not yet drawn', ground: 'not yet drawn' };
const bytes = (s: string) => Buffer.byteLength(s, 'utf8');
/** The soil's line at its longest, and what the second unit adds to it (r297b 13). */
const SOIL_BYTES = 462, SOIL_UNIT_BYTES = 132;

describe('r297b 1: a row\'s section and order are data', () => {
  const cards = [card({ id: 'c-row', order: 30 }), card({ id: 'a-row', order: 10 }), card({ id: 'z-line', section: 'wild', order: 20 }), card({ id: 'b-row', order: 20 }), card({ id: 'y-line', section: 'wild', order: 10 })];
  const all = Object.fromEntries(cards.map((c) => [c.id, c.id.toUpperCase()]));
  it('the rows of a section follow order, lowest first, whatever the cards\' own order', () => {
    const html = listsHtml([page(cards, all)]);
    expect(ids(html.what)).toEqual(['a-row', 'b-row', 'c-row']);
    expect(ids(html.wild)).toEqual(['y-line', 'z-line']);
  });
  it('a row moves to another position, or to the other section, by its card\'s two fields alone', () => {
    const moved = cards.map((c) => (c.id === 'c-row' ? { ...c, order: 5 } : c.id === 'y-line' ? { ...c, section: 'what' as const, order: 15 } : c));
    const html = listsHtml([page(moved, all)]);
    expect(ids(html.what)).toEqual(['c-row', 'a-row', 'y-line', 'b-row']);
    expect(ids(html.wild)).toEqual(['z-line']);
    // In the fact list a row is a row of the list (a dt and a dd); the same card in the other section is a label and a value.
    expect(html.what).toMatch(/^<div id="ls-c-row" data-ls="taken"><dt>Class<\/dt><dd>C-ROW<span class="ls-cr">/);
    // The same row in "Where it grows wild" is an item of the page's list there: no description list, nothing around it.
    expect(listsHtml([page(cards, all)]).wild).toMatch(/^<div id="ls-y-line" class="ls-w" data-ls="taken"><b>Class<\/b>Y-LINE<span class="ls-cr">.*<\/span><\/div><div id="ls-z-line" class="ls-w" data-ls="taken"><b>Class<\/b>Z-LINE<span class="ls-cr">.*<\/span><\/div>$/);
  });
  it('rows of one order, or of none, keep the cards\' order; a row with no order follows the numbered ones', () => {
    const some = [card({ id: 'no-order-one' }), card({ id: 'ten', order: 10 }), card({ id: 'no-order-two' }), card({ id: 'ten-too', order: 10 }), card({ id: 'minus', order: -1 })];
    expect(listRows(page(some, Object.fromEntries(some.map((c) => [c.id, 'x'])))).map((r) => r.id)).toEqual(['minus', 'ten', 'ten-too', 'no-order-one', 'no-order-two']);
  });
  it('an order that is no number is a fault, and the card draws nothing', () => {
    const bad = card({ order: Number.NaN });
    expect(cardFaults(bad)).toEqual(['order "NaN" is not a number']);
    expect(listRows(page([bad], { 'test-class': 'A' }))).toEqual([]);
  });
});

describe('r297b 2: a page the source holds and says nothing drawn of', () => {
  it('2 in a shard is its own state', () => {
    expect(listState({ a: 2 }, 'a')).toEqual({ state: 'not-shown' });
  });
  it('draws no row, whether or not the card says what none reads as', () => {
    expect(listRows(page([card()], { 'test-class': 2 }))).toEqual([]);
    const none = 'not in the list of Testus et al. 2020';
    expect(listRows(page([card({ none })], { 'test-class': 2 }))).toEqual([]);
    // The same card does say none, not matched and not asked, each in its own words: 2 is none of them.
    expect(listRows(page([card({ none })], {})).map((r) => r.state)).toEqual(['none']);
    expect(listRows(page([card({ none })], { 'test-class': 0 })).map((r) => r.state)).toEqual(['not-matched']);
    expect(listRows(page([card({ none })], { 'test-class': 1 })).map((r) => r.state)).toEqual(['not-asked']);
    expect(listsHtml([page([card({ none })], { 'test-class': 2 })])).toEqual({ what: '', wild: '' });
  });
  it('an entry that says why is the same state as round 291\'s 0 and 1, and a number outside the codes is never a fact or none', () => {
    expect(listState({ a: NOT_MATCHED.twoSpecies }, 'a')).toEqual({ state: 'not-matched', why: 10 });
    expect(listState({ a: NOT_ASKED.outside }, 'a')).toEqual({ state: 'not-asked', why: 20 });
    expect(listState({ a: NOT_ASKED.noKewName }, 'a')).toEqual({ state: 'not-asked', why: 21 });
    // 50 to 59 are no entry, and why (round 301b): 60 is outside every code.
    for (const odd of [3, 9, 60, 10.5, -1]) expect(listState({ a: odd }, 'a'), String(odd)).toEqual({ state: 'not-asked' });
    for (const why of [...Object.values(NOT_MATCHED), NOT_ASKED.noKewName, NOT_SHOWN.twoEntries, NOT_SHOWN.notWorded]) expect(LIST_WHY[why], String(why)).toBeTruthy();
  });
  it('not shown is a state of its own with its reason (reply 12, 1d): the card\'s own, or one of the two any source has', () => {
    expect(NOT_SHOWN).toEqual({ own: 30, twoEntries: 36, notWorded: 37, roundedOnly: 38 }); // 38: round 301b's
    expect(listState({ a: NOT_SHOWN.own }, 'a')).toEqual({ state: 'not-shown', why: 30 });
    expect(listState({ a: NOT_SHOWN.own + 2 }, 'a')).toEqual({ state: 'not-shown', why: 32 });
    expect(listState({ a: NOT_SHOWN.twoEntries }, 'a')).toEqual({ state: 'not-shown', why: 36 });
    expect(listState({ a: NOT_SHOWN.notWorded }, 'a')).toEqual({ state: 'not-shown', why: 37 });
    // Neither is a name not matched: the name was taken.
    expect(LIST_WHY[12]).toBeUndefined();
    expect(LIST_WHY[13]).toBeUndefined();
    for (const e of [2, 30, 31, 36, 37, 40, 47]) expect(listRows(page([card({ none: 'not in the list' })], { 'test-class': e })), String(e)).toEqual([]);
  });
  it('a page matched by its accepted name (the owner\'s ruling of 17 December 2026) keeps its state, and the entry is marked', () => {
    expect(LIST_BY_ACCEPTED).toBe('\t');
    expect(listState({ a: `${LIST_BY_ACCEPTED}climber` }, 'a')).toEqual({ state: 'taken', fact: 'climber', accepted: true });
    expect(listState({ a: 'climber' }, 'a')).toEqual({ state: 'taken', fact: 'climber' });
    expect(listState({ a: NOT_SHOWN.own + LIST_ACCEPTED_SHIFT }, 'a')).toEqual({ state: 'not-shown', why: 30, accepted: true });
    expect(listState({ a: NOT_SHOWN.notWorded + LIST_ACCEPTED_SHIFT }, 'a')).toEqual({ state: 'not-shown', why: 37, accepted: true });
    // The mark alone is no fact.
    expect(listState({ a: LIST_BY_ACCEPTED }, 'a')).toEqual({ state: 'not-asked' });
    // The row is drawn as any taken row is: the mark is in no markup.
    const marked = listRows(page([card()], { 'test-class': `${LIST_BY_ACCEPTED}A` })), plain = listRows(page([card()], { 'test-class': 'A' }));
    expect(marked.map((r) => [r.text, r.fact, r.state])).toEqual([['A', 'A', 'taken']]);
    expect(marked.map((r) => listRowHtml(r))).toEqual(plain.map((r) => listRowHtml(r)));
    expect(listRowHtml(marked[0])).not.toContain('\t');
  });
});

describe('r297b 3: the open set takes open licences only', () => {
  it('the licences the open set takes', () => {
    expect([...OPEN_LICENCES]).toEqual(['CC0 1.0', 'CC BY 4.0', 'public domain', 'no restrictions beyond citation']);
    for (const licence of ['CC0 1.0', 'CC BY 4.0', 'public domain', 'no restrictions beyond citation of the data paper', "CC0 1.0 by GBIF's record of the dataset"]) expect(cardFaults(card({ licence })), licence).toEqual([]);
  });
  it('a card of the open set shown by permission, or under a non-commercial licence, is not sound and draws nothing', () => {
    for (const licence of ["Shown with IUCN's written permission of 14 December 2026", 'CC BY-NC 4.0', 'by permission; CC BY 4.0 for the rest', 'terms not stated']) {
      const c = card({ licence });
      expect(cardFaults(c).join(' '), licence).toMatch(/is not one the open set takes .* a source shown by permission is of the held set/);
      expect(cardsShown([c], nowOf([c])), licence).toEqual([]);
      expect(listRows(page([c], { 'test-class': 'A' })), licence).toEqual([]);
      expect(listTable([{ cards: [c], now: nowOf([c]) }]), licence).toEqual([]);
      expect(askedLines(page([c], { 'test-class': 'A' }), LIST_SECTIONS_ALL), licence).toEqual([]);
    }
  });
  it('the same words on a card of the held set are no fault of the licence', () => {
    expect(cardFaults(card({ set: 'held', licence: "Shown with IUCN's written permission of 14 December 2026" }))).toEqual([]);
  });
});

describe('r297b 4: /about/data\'s rows carry the sources\' fixed tables and notes', () => {
  const terms = [{ title: 'The codes of Testus et al. 2020', head: ['The file\'s code', 'What the row says'] as const, rows: [['PD', 'physiological'], ['ND', 'non-dormant']] as const }];
  it('the tables and the notes of each source the read shows, from its card; none where a card has none', () => {
    const cards = [card({ terms, notes: ['A note.'] }), card({ id: 'plain' }), card({ id: 'hidden', shown: false, terms })];
    const rows = listTable([{ cards, now: nowOf(cards) }]);
    expect(rows.map((r) => [r.id, r.terms, r.notes])).toEqual([['test-class', terms, ['A note.']], ['plain', [], []]]);
    expect(rows[0].name).toBe('Testus et al. 2020');
  });
  it('a table that is not a title, two headings and rows of two words is a fault', () => {
    expect(cardFaults(card({ terms }))).toEqual([]);
    for (const bad of [{ ...terms[0], title: ' ' }, { ...terms[0], rows: [] }, { ...terms[0], rows: [['PD', '']] }, { ...terms[0], head: ['one'] }]) expect(cardFaults(card({ terms: [bad as never] })).length, JSON.stringify(bad)).toBe(1);
  });
});

describe('r297b 5: the fixture holds each for the browser', () => {
  const f = JSON.parse(readFileSync('fixtures/lists.json', 'utf8')) as { cards: ListCard[]; now: ListNow; pages: Record<string, Record<string, ListEntry>> };
  it('a later card earlier on the page; figures; two rows of one source; a table of terms; a page held and not drawn', () => {
    expect(f.cards.map((c) => c.id)).toEqual(['test-dormancy', 'test-naturalised', 'test-form', 'test-values', 'test-range', 'test-lifeform', 'test-storage', 'test-soilcold', 'test-grin-names', 'test-substrate', 'test-flora', 'test-unread']);
    const html = listsHtml([{ cards: f.cards, now: f.now, entries: f.pages.k457911 }]);
    expect(ids(html.what)).toEqual(['test-form', 'test-dormancy']);
    expect(ids(html.wild)).toEqual(['test-values', 'test-range-naturalised', 'test-range-invasive', 'test-naturalised']);
    expect((html.wild.match(/<li>/g) ?? []).length).toBe(5);
    expect(listTable([{ cards: f.cards, now: f.now }]).find((r) => r.id === 'test-dormancy')!.terms[0].rows).toEqual([['PD', 'physiological'], ['ND', 'non-dormant']]);
    expect(listState(f.pages.k2735933, 'test-form').state).toBe('not-shown');
    expect(listsHtml([{ cards: f.cards, now: f.now, entries: f.pages.k2735933 }])).toEqual({ what: '', wild: '' });
    expect(listsHtml([{ cards: f.cards, now: f.now, entries: f.pages.k2735990 }])).toEqual({ what: '', wild: '' });
  });
  it('every card stands in a spot the page draws: sound, on the page and on the About page; with five spots not drawn, five would be on neither', () => {
    // Round 315: `cold` is drawn too (round 327 left it the one spot not drawn), so the fixture's cold card is sound, on the page and on the About page.
    expect(f.cards.filter((c) => cardFaults(c).length).map((c) => [c.id, cardFaults(c)])).toEqual([]);
    expect(listTable([{ cards: f.cards, now: f.now }]).map((r) => r.id)).toEqual(f.cards.map((c) => c.id));
    expect(f.cards.filter((c) => cardFaults(c, LIST_SECTIONS_ALL).length)).toEqual([]);
    const faulty = f.cards.filter((c) => cardFaults(c, BEFORE).length).map((c) => [c.id, cardFaults(c, BEFORE)]);
    expect(faulty).toEqual([['test-lifeform', ['shown in "life", which the page does not draw yet']], ['test-storage', ['shown in "traits", which the page does not draw yet']], ['test-soilcold', ['shown in "cold", which the page does not draw yet']],
      ['test-grin-names', ['shown in "names", which the page does not draw yet']], ['test-substrate', ['shown in "ground", which the page does not draw yet']]]);
    expect(cardsShown(f.cards, f.now, BEFORE).map((c) => c.id)).toEqual(['test-dormancy', 'test-naturalised', 'test-form', 'test-values', 'test-range', 'test-flora']);
    const spots = listSpots([{ cards: f.cards, now: f.now, entries: f.pages.k457911 }], { lifeform: 'tree', wildPhoto: true }, BEFORE);
    expect([spots.life, spots.traits, spots.cold, spots.names, spots.asked, spots.ground]).toEqual(['', '', '', '', '', null]);
  });
  it('the fixture fills every spot the page draws, and says what each list gave the page; the cold line only where the page draws its section', () => {
    const spots = listSpots([{ cards: f.cards, now: f.now, entries: f.pages.k457911 }], { lifeform: 'tree', wildPhoto: true });
    const all = listSpots([{ cards: f.cards, now: f.now, entries: f.pages.k457911 }], { lifeform: 'tree', wildPhoto: true }, LIST_SECTIONS_ALL);
    // Kew's phrase holds the list's one word, so it is not said twice: the credit alone, after Kew's.
    expect(spots.life).toBe('<span id="ls-test-lifeform" class="ls-cr"> · also <a href="https://example.org/testus-2020" rel="noopener">Testus et al. 2020</a></span>');
    expect(listSpots([{ cards: f.cards, now: f.now, entries: f.pages.k457911 }], { lifeform: 'shrub', wildPhoto: true }).life)
      .toBe('<br><span id="ls-test-lifeform">tree<span class="ls-cr"> · <a href="https://example.org/testus-2020" rel="noopener">Testus et al. 2020</a></span></span>');
    expect(spots.traits).toBe('<div id="ls-test-storage" data-ls="taken"><dt>Storage organ</dt><dd>none<span class="ls-cr"> · Testus et al. 2020, version 2, CC BY 4.0; read 17 December 2026</span></dd></div>');
    // The line under the four figures: one paragraph, the temperature in both units as the build wrote them (r297b 13 holds a pair below zero).
    expect(spots.cold).toBe(all.cold);
    expect(all.cold).toBe('<p id="ls-test-soilcold" data-ls="taken"><b>Soil, coldest month</b> median <span class="ls-c">4.9\u00a0°C</span><span class="ls-f">40.8\u00a0°F</span> across its 83 places<span class="ls-cr"> · Testus et al. 2020, version 2, CC BY 4.0; read 17 December 2026</span></p>');
    expect(spots.names).toBe('<p id="ls-test-grin-names" class="ls-n" data-ls="taken"><b>Common names in a test list</b> Mexican cypress; cedar of Goa<span class="ls-cr"> · Testus et al. 2020, version 2, CC BY 4.0; read 17 December 2026</span></p>');
    // "What it grows on": the row's words are the entry's first part; the closed line and the index say its second.
    expect(spots.ground).toEqual({
      html: '<dl class="ls"><div id="ls-test-substrate" data-ls="taken"><dt>Substrate</dt><dd>volcanic soils under 9 of its 12 places, limestone under 3<span class="ls-cr"> · <a href="https://example.org/testus-2020" rel="noopener">Testus et al. 2020</a></span></dd></div></dl>',
      closed: 'volcanic soils', index: 'volcanic soils', foot: ''
    });
    // Ten lines, all taken, on a page that draws "How cold it gets" (a page that says nothing of its sections draws them all).
    expect(spots.asked).toMatch(/^<table class="ls-asked"><tbody>(<tr data-ls="taken">.*?<\/tr>){10}<\/tbody><\/table>/);
    expect(all.asked).toBe(spots.asked);
    // This fixture page (Hesperocyparis lusitanica) has no habitat climate, so as served it draws no such section: no
    // cold line anywhere in its spots, nine lines taken and the soil's "not shown", with the reason (reply 22).
    const served = listSpots([{ cards: f.cards, now: f.now, entries: f.pages.k457911 }], { lifeform: 'tree', wildPhoto: true, homes: { cold: false } });
    expect(served.cold).toBe('');
    expect({ ...served, asked: '' }).toEqual({ ...spots, cold: '', asked: '' });
    expect((served.asked.match(/<tr data-ls="taken">/g) ?? []).length).toBe(9);
    expect((served.asked.match(/<tr data-ls="not-shown">/g) ?? []).length).toBe(1);
    expect(served.asked).toContain('not shown: this page has no &quot;How cold it gets&quot; section, where it would stand');
    expect(JSON.stringify({ ...served, asked: '' })).not.toMatch(/soilcold/);
    // A page that draws the section and holds the list's figure (Astrophytum asterias, served so by r297s 3).
    expect(listSpots([{ cards: f.cards, now: f.now, entries: f.pages.k2664164 }], { lifeform: null, wildPhoto: false, homes: { cold: true } }).cold)
      .toBe('<p id="ls-test-soilcold" data-ls="taken"><b>Soil, coldest month</b> median <span class="ls-c">9.6\u00a0°C</span><span class="ls-f">49.3\u00a0°F</span> across its 31 places<span class="ls-cr"> · Testus et al. 2020, version 2, CC BY 4.0; read 17 December 2026</span></p>');
    const said = (key: string) => askedLines({ cards: f.cards, now: f.now, entries: f.pages[key] ?? null }).map((l) => `${l.name}: ${l.says}`);
    expect(said('k2735990')).toEqual([
      'Seed dormancy · Testus et al. 2020: name not matched: it fits two species in Kew’s list', 'Naturalised · Testus et al. 2020: no entry', 'Growth form · Testus et al. 2020: no entry', 'Indicator values for Testland · Testus et al. 2020: no entry',
      'Naturalised range · Testus 2.0: not shown: the list gives it as free-standing', 'Growth form · Testus et al. 2020: no entry', 'Storage organ · Testus et al. 2020: no entry',
      'Soil, coldest month · Testus et al. 2020: no entry', 'Common names in a test list · Testus et al. 2020: no entry', 'Substrate · Testus et al. 2020: no entry', 'In Testland · Testus et al. 2020: no text shown: none is given, or it is left out by our rules'
    ]);
    expect(said('k2735933')[6]).toBe('Storage organ · Testus et al. 2020: not asked: the list covers monocots only');
    expect(said('k339841')[0]).toBe('Seed dormancy · Testus et al. 2020: not asked: the page joined after the lists were read');
  });
});

describe('r297b 6: a spot the page does not draw yet', () => {
  it('the page draws all ten (round 425: `brief`; round 418: `flower`), each word turned in the push that carried its spot\'s filled proof (r297s); `cold` with round 315, which gave the page one rule for its section; the table keeps the short credits\' condition', () => {
    expect(LIST_SECTIONS).toEqual({ what: 'drawn', wild: 'drawn', flower: 'drawn', brief: 'drawn', life: 'drawn', traits: 'drawn', cold: 'drawn', names: 'drawn', asked: 'drawn', ground: 'drawn' });
    expect(LIST_SECTIONS).toEqual(LIST_SECTIONS_ALL);
    // The spot whose section a page may lack is `cold` alone: the one the page tells the lists of (`ListPage.homes`).
    expect(Object.keys(LIST_NO_HOME)).toEqual(['cold']);
    // No row without "Lists asked for this page" (reply 12, point 12; the owner's ruling of 17 December 2026): held on the table the page ships with.
    expect(sectionsSound(LIST_SECTIONS)).toBe(true);
    expect(sectionsSound(BEFORE)).toBe(false);
    for (const s of ['what', 'wild', 'life', 'traits', 'cold', 'names', 'ground'] as const) expect(sectionsSound({ ...LIST_SECTIONS, asked: 'not yet drawn', [s]: 'drawn' }), s).toBe(false);
    expect(Object.keys(LIST_SECTIONS_ALL)).toEqual(Object.keys(LIST_SECTIONS));
    expect(new Set(Object.values(LIST_SECTIONS_ALL))).toEqual(new Set(['drawn']));
  });
  it('a card shown there is not sound, so its source is named nowhere while its fact is seen nowhere; unshown it is sound', () => {
    for (const section of ['life', 'traits', 'cold', 'names', 'ground'] as const) {
      const c = card({ section, rows: [{ section, label: 'Class', form: section === 'life' ? 'under' : undefined }] });
      expect(cardFaults(c, BEFORE), section).toEqual([`shown in "${section}", which the page does not draw yet`]);
      expect(cardFaults({ ...c, shown: false }, BEFORE), section).toEqual([]);
      // Today: every one of them drawn (`cold` since round 315), so the card is sound.
      expect(cardFaults(c), section).toEqual([]);
      expect(listRows(page([c], { 'test-class': 'A' }), BEFORE), section).toEqual([]);
      expect(cardsShown([c], nowOf([c]), BEFORE), section).toEqual([]);
      // The round that adds the spot changes the spot's word, and the row is there: as it is on the page today.
      expect(listRows(page([c], { 'test-class': 'A' }), { ...BEFORE, [section]: 'drawn' }).map((r) => r.section), section).toEqual([section]);
      expect(listRows(page([c], { 'test-class': 'A' })).map((r) => r.section), section).toEqual([section]);
      expect(listTable([{ cards: [c], now: nowOf([c]) }]).map((r) => r.id), section).toEqual(['test-class']);
      // A card not sound is in no line of the closed list either: no page says "taken" of a fact it cannot draw.
      expect(askedLines(page([c], { 'test-class': 'A' }), BEFORE).map((l) => l.says), section).toEqual([]);
      expect(askedLines(page([c], { 'test-class': 'A' })).map((l) => l.says), section).toEqual(['taken']);
    }
  });
  it('no row is drawn in "asked", and a section that is no spot is refused by name', () => {
    expect(cardFaults(card({ section: 'asked' }), LIST_SECTIONS_ALL)).toEqual(['section "asked" is not one a row is drawn in (what, wild, life, traits, cold, names, ground, flower, brief)']);
    expect(cardFaults(card({ section: 'attic' as never }))[0]).toMatch(/^section "attic" is not one a row is drawn in/);
  });
  it('the seven sources\' own cards are sound with every spot drawn, as they will be shown', () => {
    for (const c of LIST_CARDS) expect(cardFaults({ ...c, shown: true }, LIST_SECTIONS_ALL), c.id).toEqual([]);
    // Before the six words were turned three of the seven would not have been: their spots (life, traits) were not on the page.
    const seven = ['growth-form', 'storage-organ', 'seed-dormancy', 'grin-uses', 'brazil-flora', 'glonaf', 'eive'];
    expect(LIST_CARDS.filter((c) => seven.includes(c.id) && cardFaults({ ...c, shown: true }, BEFORE).length).map((c) => c.id)).toEqual(['growth-form', 'storage-organ', 'seed-dormancy']);
    expect(LIST_CARDS.filter((c) => seven.includes(c.id) && cardFaults({ ...c, shown: true }).length)).toEqual([]);
  });
});

describe('r297b 7: a source\'s rows are its card\'s', () => {
  const two = card({ id: 'range', section: 'wild', label: 'Naturalised', rows: [
    { key: 'naturalised', section: 'wild', order: 10, label: 'Naturalised', parts: [0], credit: '{Testus 2.0}, by Kew’s areas' },
    { key: 'invasive', section: 'wild', order: 20, label: 'Reported as invasive', parts: [1], credit: '{Testus 2.0}' }
  ] });
  it('two rows from the two parts of one entry, each with its key, label and credit', () => {
    const rows = listRows(page([two], { range: 'California, Hawaii\nHawaii' }));
    expect(rows.map((r) => [r.id, r.label, r.text, r.credit])).toEqual([['range-naturalised', 'Naturalised', 'California, Hawaii', '{Testus 2.0}, by Kew’s areas'], ['range-invasive', 'Reported as invasive', 'Hawaii', '{Testus 2.0}']]);
  });
  it('a part the page has none of draws no row: "reported as invasive" is not said of a plant that is not', () => {
    expect(listRows(page([two], { range: 'California\n' })).map((r) => r.id)).toEqual(['range-naturalised']);
    expect(listRows(page([two], { range: 'California' })).map((r) => r.id)).toEqual(['range-naturalised']);
  });
  it('a row of several parts joins them; a row with no parts takes the whole entry', () => {
    const both = card({ rows: [{ section: 'wild', label: 'In Testland', parts: [0, 1] }] });
    expect(listRows(page([both], { 'test-class': 'Substrate: on rock.\nVegetation: Caatinga.' }))[0].text).toBe('Substrate: on rock. Vegetation: Caatinga.');
    expect(listRows(page([both], { 'test-class': '\nVegetation: Caatinga.' }))[0].text).toBe('Vegetation: Caatinga.');
    expect(listRows(page([card()], { 'test-class': 'one\ntwo' }))[0].text).toBe('one two');
  });
  it('the rows may stand in different spots and each follows its own order there', () => {
    const split = card({ rows: [{ key: 'a', section: 'wild', order: 30, label: 'A', parts: [0] }, { key: 'b', section: 'what', order: 5, label: 'B', parts: [1] }] });
    const html = listsHtml([page([card({ id: 'other', order: 10 }), split], { other: 'x', 'test-class': 'one\ntwo' })]);
    expect(ids(html.what)).toEqual(['test-class-b', 'other']);
    expect(ids(html.wild)).toEqual(['test-class-a']);
  });
  it('the form "under" and the spot "life" go together: the inside of the page\'s own row holds nothing else', () => {
    expect(cardFaults(card({ section: 'life' }), LIST_SECTIONS_ALL)).toEqual(['a row of the form "words" in "life": the form "under" and the spot "life" go together']);
    expect(cardFaults(card({ rows: [{ section: 'what', label: 'L', form: 'under' }] }))).toEqual(['a row of the form "under" in "what": the form "under" and the spot "life" go together']);
    expect(cardFaults(card({ section: 'life', rows: [{ section: 'life', label: 'L', form: 'under' }] }), LIST_SECTIONS_ALL)).toEqual([]);
  });
  it('two rows of one key, a key that is no id, a row with no label: each a fault', () => {
    expect(cardFaults(card({ rows: [{ section: 'what', label: 'A' }, { section: 'what', label: 'B' }] }))).toEqual(['two rows of the source have one id']);
    expect(cardFaults(card({ rows: [{ key: 'Not An Id', section: 'what', label: 'A' }] }))).toEqual(['a row\'s key "Not An Id" is not lower-case words joined by hyphens']);
    expect(cardFaults(card({ rows: [{ section: 'what', label: ' ' }] }))).toEqual(['a row with no label']);
    expect(rowSpecs(card({ order: 7 }))).toEqual([{ section: 'what', order: 7, label: 'Class' }]);
  });
});

describe('r297b 8: the credit', () => {
  const with_ = (credit: string | undefined, o: Partial<ListCard> = {}) => listRowHtml(listRows(page([card({ url: 'https://example.org/testus-2020', rows: [{ section: 'what', label: 'L', credit }], ...o })], { 'test-class': 'v' }))[0]);
  it('the card\'s words; the linked words lead to the source, with rel="noopener", or to a page of the site, without', () => {
    expect(with_('{Testus 2.0}, by Kew’s areas · {its terms by a fixed table>/about/data#ls-terms-x-0}')).toBe(
      '<div id="ls-test-class" data-ls="taken"><dt>L</dt><dd>v<span class="ls-cr"> · <a href="https://example.org/testus-2020" rel="noopener">Testus 2.0</a>, by Kew’s areas · <a href="/about/data#ls-terms-x-0">its terms by a fixed table</a></span></dd></div>');
  });
  it('linked words with no address of the source are plain words', () => {
    expect(with_('{Testus 2.0}, version 2', { url: undefined })).toContain('<span class="ls-cr"> · Testus 2.0, version 2</span>');
  });
  it('with no credit of its own a row says the source, its version, its licence and the day read (round 291)', () => {
    expect(with_(undefined)).toContain('<span class="ls-cr"> · <a href="https://example.org/testus-2020" rel="noopener">Testus et al. 2020</a>, version 2, CC BY 4.0; read 17 December 2026</span>');
  });
  it('every word is escaped, in the linked words and around them', () => {
    const html = with_('{a <b & c} "d" <e>');
    expect(html).toContain('>a &lt;b &amp; c</a> &quot;d&quot; &lt;e&gt;</span>');
    expect(html).not.toContain('<b>');
  });
  it('a credit of unbalanced braces, an address that is no path of the site, or no words: a fault', () => {
    for (const bad of ['{Testus', 'Testus}', '{a>https://elsewhere.example/}', '{a>about}', ' ', '{}']) expect(cardFaults(card({ rows: [{ section: 'what', label: 'L', credit: bad }] })).length, bad).toBe(1);
    for (const good of ['Testus 2.0', '{Testus 2.0}', '{a>/about/data#x} and {b}']) expect(cardFaults(card({ rows: [{ section: 'what', label: 'L', credit: good }] })), good).toEqual([]);
  });
});

describe('r297b 9: the forms', () => {
  const fig = card({ url: 'https://example.org/testus-2020', rows: [{ section: 'wild', label: 'In Testland’s vegetation', form: 'figures', credit: '{Testus 2.0}' }] });
  it('figures: each a name, the figure and what a higher one means; the credit on a line of its own', () => {
    const html = listRowHtml(listRows(page([fig], { 'test-class': 'Moisture=5.5=higher: wetter ground|Light=8.7=higher: more open sites' }))[0]);
    expect(html).toBe('<div id="ls-test-class" class="ls-w" data-ls="taken"><b>In Testland’s vegetation</b><ul><li>Moisture<b>5.5</b>higher: wetter ground</li><li>Light<b>8.7</b>higher: more open sites</li></ul><span class="ls-cr"><a href="https://example.org/testus-2020" rel="noopener">Testus 2.0</a></span></div>');
    // In a description list of the page's own the same figures stand in the row's dd.
    const what = listRowHtml(listRows(page([{ ...fig, section: 'what', rows: [{ ...fig.rows![0], section: 'what' }] }], { 'test-class': 'Moisture=5.5=higher: wetter ground' }), LIST_SECTIONS_ALL)[0]);
    expect(what).toBe('<div id="ls-test-class" data-ls="taken"><dt>In Testland’s vegetation</dt><dd><ul><li>Moisture<b>5.5</b>higher: wetter ground</li></ul><span class="ls-cr"><a href="https://example.org/testus-2020" rel="noopener">Testus 2.0</a></span></dd></div>');
  });
  it('figures: what is not a name, a figure and a note is not drawn as one, and every word is escaped', () => {
    const html = listRowHtml(listRows(page([fig], { 'test-class': 'Moisture=5.5=higher: <wetter>|odd one|a=b' }))[0]);
    expect((html.match(/<li>/g) ?? []).length).toBe(1);
    expect(html).toContain('higher: &lt;wetter&gt;</li>');
  });
  const under = card({ url: 'https://example.org/testus-2020', section: 'life', label: 'Life form', rows: [{ section: 'life', label: 'Life form', form: 'under', credit: '{Testus et al. 2020}' }] });
  const life = (text: string, lifeform: string | null) => listRowHtml(listRows(page([under], { 'test-class': text }), LIST_SECTIONS_ALL)[0], { lifeform, wildPhoto: false });
  const CR = '<a href="https://example.org/testus-2020" rel="noopener">Testus et al. 2020</a>';
  it('under: Kew\'s words first, the source\'s on a line under them', () => {
    expect(life('epiphyte', 'subshrub')).toBe(`<br><span id="ls-test-class">epiphyte<span class="ls-cr"> · ${CR}</span></span>`);
  });
  it('under: where each of the source\'s words is a whole word of Kew\'s phrase it is not said twice, only credited', () => {
    expect(life('climber', 'Climber or liana')).toBe(`<span id="ls-test-class" class="ls-cr"> · also ${CR}</span>`);
    expect(life('epiphyte and climber', 'climber, epiphyte')).toBe(`<span id="ls-test-class" class="ls-cr"> · also ${CR}</span>`);
    // A word inside another is not that word; one of two words missing from Kew's phrase and both are said.
    expect(life('epiphyte', 'hemiepiphyte')).toContain('<br><span id="ls-test-class">epiphyte<span');
    expect(life('epiphyte and climber', 'climber')).toContain('<br><span id="ls-test-class">epiphyte and climber<span');
  });
  it('under: on a page with no life form from Kew the source\'s word stands alone, with its credit', () => {
    expect(life('climber', null)).toBe(`<span id="ls-test-class">climber<span class="ls-cr"> · ${CR}</span></span>`);
    expect(life('climber', '  ')).toBe(`<span id="ls-test-class">climber<span class="ls-cr"> · ${CR}</span></span>`);
  });
});

describe('r297b 10: "Lists asked for this page"', () => {
  const cards = [
    card({ id: 'a-taken', asked: { name: 'Class · Testus 2.0' } }), card({ id: 'b-none' }), card({ id: 'c-quiet', asked: { quiet: 'the list gives it as free-standing' } }), card({ id: 'd-quiet' }),
    card({ id: 'e-two' }), card({ id: 'f-synonym' }), card({ id: 'g-outside', asked: { covers: 'the list covers monocots only' } }), card({ id: 'h-outside' }), card({ id: 'i-no-kew' }), card({ id: 'j-old-zero' }), card({ id: 'k-old-one' }),
    card({ id: 'l-hidden', shown: false }),
    card({ id: 'm-accepted' }), card({ id: 'n-second', asked: { quiet: ['the list gives it as not native to Testland', 'the list gives no ground for it'] } }), card({ id: 'o-both', asked: { quiet: 'the list gives it as free-standing' } }),
    card({ id: 'p-two-names' }), card({ id: 'q-no-words' }), card({ id: 'r-no-such-reason', asked: { quiet: 'the list gives it as free-standing' } })
  ];
  const entries = { 'a-taken': 'x', 'c-quiet': 30, 'd-quiet': 2, 'e-two': 10, 'f-synonym': 11, 'g-outside': 20, 'h-outside': 20, 'i-no-kew': 21, 'j-old-zero': 0, 'k-old-one': 1, 'l-hidden': 'y', 'm-accepted': '\tx', 'n-second': 31, 'o-both': 40, 'p-two-names': 36, 'q-no-words': 47, 'r-no-such-reason': 33 };
  it('one line a shown source in the cards\' order, each state in its own words, the reason where the shard holds one', () => {
    expect(askedLines(page(cards, entries), LIST_SECTIONS_ALL).map((l) => [l.name, l.says, l.state])).toEqual([
      ['Class · Testus 2.0', 'taken', 'taken'],
      ['Class · Testus et al. 2020', 'no entry', 'none'],
      ['Class · Testus et al. 2020', 'not shown: the list gives it as free-standing', 'not-shown'],
      ['Class · Testus et al. 2020', 'not shown', 'not-shown'],
      ['Class · Testus et al. 2020', 'name not matched: it fits two species in Kew’s list', 'not-matched'],
      ['Class · Testus et al. 2020', 'name not matched: the list has it under a name Kew gives as a synonym, which the name rule does not take', 'not-matched'],
      ['Class · Testus et al. 2020', 'not asked: the list covers monocots only', 'not-asked'],
      ['Class · Testus et al. 2020', 'not asked: the page is outside what the list covers', 'not-asked'],
      ['Class · Testus et al. 2020', 'not asked: the page has no Kew name to match by', 'not-asked'],
      ['Class · Testus et al. 2020', 'name not matched', 'not-matched'],
      ['Class · Testus et al. 2020', 'not asked', 'not-asked'],
      ['Class · Testus et al. 2020', 'taken: matched by its accepted name; the same words are also an older name of another species', 'taken'],
      ['Class · Testus et al. 2020', 'not shown: the list gives no ground for it', 'not-shown'],
      ['Class · Testus et al. 2020', 'not shown: the list gives it as free-standing; matched by its accepted name; the same words are also an older name of another species', 'not-shown'],
      ['Class · Testus et al. 2020', 'not shown: the list has it under two names whose entries differ', 'not-shown'],
      ['Class · Testus et al. 2020', 'not shown: its entry holds a term the site has no words for; matched by its accepted name; the same words are also an older name of another species', 'not-shown'],
      ['Class · Testus et al. 2020', 'not shown', 'not-shown']
    ]);
    expect(LIST_ACCEPTED_WORDS).toBe('matched by its accepted name; the same words are also an older name of another species');
    // The five states (reply 12, 1d), and no other word for one.
    expect([...new Set(askedLines(page(cards, entries), LIST_SECTIONS_ALL).map((l) => l.says.split(':')[0]))].sort()).toEqual(['name not matched', 'no entry', 'not asked', 'not shown', 'taken']);
  });
  it('a page whose places could not be read, or whose records are all rounded, is not asked, and says which', () => {
    const c = card({ asked: { name: 'Mapped rock' } });
    const says = (e: ListEntry) => askedLines(page([c], { 'test-class': e }), LIST_SECTIONS_ALL)[0];
    expect(says(NOT_ASKED.placesNotRead)).toMatchObject({ state: 'not-asked', says: 'not asked: its places could not be read again in this pass' });
    // Round 301b (the reviewer's reply 16, part 3): every record rounded is not shown, and each page left says why.
    expect(says(NOT_SHOWN.roundedOnly)).toMatchObject({ state: 'not-shown', says: 'not shown: every record at its places has rounded coordinates' });
    expect(says(NOT_ASKED.notDerived)).toMatchObject({ state: 'not-asked', says: 'not asked: its records are not in the download that was read' });
    expect(says(NOT_ASKED.noClimate)).toMatchObject({ state: 'not-asked', says: 'not asked: the page has no habitat climate, so there are no places to read a map at' });
    expect(says(NOT_ASKED.ofAreas)).toMatchObject({ state: 'not-asked', says: 'not asked: its climate is read across its native areas, not at recorded places' });
  });
  it('no state is ever said as another: "no entry" only of a page in the read with no entry of the source', () => {
    const says = (e: Record<string, ListEntry> | null) => askedLines(page([card()], e), LIST_SECTIONS_ALL)[0].says;
    expect(says({})).toBe('no entry');
    for (const e of [0, 1, 2, 10, 11, 20, 21, 30, 36, 37, 40, 47, 'words', '\twords']) expect(says({ 'test-class': e }), String(e)).not.toMatch(/no entry|none/);
    expect(says(null)).toBe('not asked: the page joined after the lists were read');
    expect(says({ 'test-class': 36 })).toBe('not shown: the list has it under two names whose entries differ');
    expect(says({ 'test-class': 37 })).toBe('not shown: its entry holds a term the site has no words for');
  });
  it('the lines and the foot line, with the day read and the way to what the words mean; the wrapper and its heading are the page\'s', () => {
    const html = askedHtml([page(cards.slice(0, 2), entries)], LIST_SECTIONS_ALL);
    expect(html).toBe('<table class="ls-asked"><tbody>'
      + '<tr data-ls="taken"><th scope="row">Class · Testus 2.0</th><td>taken</td></tr><tr data-ls="none"><th scope="row">Class · Testus et al. 2020</th><td>no entry</td></tr></tbody></table>'
      + '<p class="ls-cr">Read 17 December 2026. Each list’s version and licence, and what each of these words means, are on <a href="/about/data#lists">the data page</a>.</p>');
    expect(html).not.toMatch(/<details|<summary|Lists asked for this page/);
  });
  it('nothing where no list is shown, and nothing until the page draws the spot', () => {
    expect(askedHtml([null], LIST_SECTIONS_ALL)).toBe('');
    expect(askedHtml([page([card({ shown: false })], {})], LIST_SECTIONS_ALL)).toBe('');
    expect(listSpots([page(cards, entries)], NO_PAGE, BEFORE).asked).toBe('');
    expect(listSpots([page(cards, entries)], NO_PAGE).asked).toMatch(/^<table class="ls-asked"><tbody><tr data-ls="/);
  });
  it('every word of it is escaped', () => {
    const html = askedHtml([page([card({ asked: { name: 'A <b> & c', quiet: '<i>' } })], { 'test-class': 30 })], LIST_SECTIONS_ALL);
    expect(html).toContain('<th scope="row">A &lt;b&gt; &amp; c</th><td>not shown: &lt;i&gt;</td>');
  });
});

describe('r297b 11: "What it grows on"', () => {
  const ground = card({ id: 'soil', section: 'ground', label: 'Soil', rows: [{ section: 'ground', label: 'Soil', credit: '{Testus 2.0}' }] });
  const drawn = LIST_SECTIONS_ALL;
  it('nothing at all where the page has no kind: no section, no line, no row of the index', () => {
    expect(listSpots([page([ground], {})], NO_PAGE, drawn).ground).toBeNull();
    expect(listSpots([page([ground], { soil: 2 })], NO_PAGE, drawn).ground).toBeNull();
    expect(listSpots([null], NO_PAGE, drawn).ground).toBeNull();
  });
  it('a kind present: its lines, the closed line, the index\'s fact, and what was looked for and not found', () => {
    const g = listSpots([page([ground], { soil: 'sandy loam' })], NO_PAGE, drawn).ground!;
    expect(ids(g.html)).toEqual(['soil']);
    expect(g.html).toMatch(/^<dl class="ls"><div id="ls-soil" data-ls="taken"><dt>Soil<\/dt><dd>sandy loam<span class="ls-cr"> · Testus 2\.0<\/span><\/dd><\/div><\/dl>$/);
    expect([g.closed, g.index, g.foot]).toEqual(['sandy loam', 'sandy loam', 'Not found for this species: a wild photograph.']);
    expect(listSpots([page([ground], { soil: 'sandy loam' })], { lifeform: null, wildPhoto: true }, drawn).ground!.foot).toBe('');
  });
  it('the closed line and the index\'s fact are the first row that says itself in a few words', () => {
    const rock = card({ id: 'rock', section: 'ground', label: 'Rock', rows: [{ section: 'ground', order: 30, label: 'Mapped rock under its places', parts: [0], fact: 1 }] });
    const notes = card({ id: 'notes', section: 'ground', label: 'Notes', rows: [{ section: 'ground', order: 10, label: 'Habitat notes', parts: [0], fact: 1 }] });
    const of = (entries: Record<string, ListEntry>) => listSpots([page([rock, notes], entries)], NO_PAGE, drawn).ground!;
    const line = 'Of its 41 places on the map: granodiorite under 26, gneiss under 9.';
    // The row draws its line and never the few words; the section says the few words and never the line.
    const one = of({ rock: `${line}\ngranodiorite under 26 of 41 places` });
    expect([one.closed, one.index]).toEqual(['granodiorite under 26 of 41 places', 'granodiorite under 26 of 41 places']);
    expect(one.html).toContain(`<dd>${line}<span class="ls-cr">`);
    expect(one.html).not.toContain('26 of 41');
    // The first kind present, in the rows' order, whatever the cards' order.
    expect(of({ rock: `${line}\ngranodiorite under 26 of 41 places`, notes: 'Of 39 notes, 31 mention limestone.\nlimestone in 31 of 39 notes' }).index).toBe('limestone in 31 of 39 notes');
    // A row with no few words on this page (under the floor) gives none, and the next row's are said; none at all: the empty string.
    expect(of({ rock: `${line}\ngranodiorite under 26 of 41 places`, notes: 'Two notes, quoted.' }).index).toBe('granodiorite under 26 of 41 places');
    expect(of({ rock: line })).toMatchObject({ closed: '', index: '' });
    expect(of({ rock: line }).html).toContain(line);
    // A fact that is no part's number is a fault.
    expect(cardFaults(card({ rows: [{ section: 'what', label: 'x', fact: -1 }] }))).toEqual(['a row\'s fact "-1" is not the number of a part of the entry']);
    expect(cardFaults(card({ rows: [{ section: 'what', label: 'x', fact: 1.5 }] }))).toEqual(['a row\'s fact "1.5" is not the number of a part of the entry']);
  });
  it('a wild photograph alone opens it only by the switch, which is off (the coordinator\'s ruling, put to the reviewer)', () => {
    expect(GROUND_PHOTO_ALONE).toBe(false);
    const photo = { lifeform: null, wildPhoto: true };
    expect(listSpots([page([ground], {})], photo, drawn).ground).toBeNull();
    expect(listSpots([page([ground], {})], photo, drawn, true).ground).toEqual({ html: '', closed: '', index: '', foot: '' });
    expect(listSpots([page([ground], {})], NO_PAGE, drawn, true).ground).toBeNull();
  });
  it('the other spots are filled each by its own rows, and an empty spot is the empty string', () => {
    const cards = [card({ id: 'cold-one', section: 'cold' }), card({ id: 'name-one', section: 'names' }), card({ id: 'trait-one', section: 'traits' }), ground];
    const s = listSpots([page(cards, { 'cold-one': 'x', 'name-one': 'x', 'trait-one': 'x' })], NO_PAGE, drawn);
    expect([ids(s.cold), ids(s.names), ids(s.traits), s.what, s.wild, s.life, s.ground]).toEqual([['cold-one'], ['name-one'], ['trait-one'], '', '', '', null]);
    // The traits stand in a description list of the page's own: bare rows. Under the four figures stands a line, a
    // paragraph; among the paragraphs of "Names & registers" a line too, its label written as theirs. No label is followed by a colon (reply 12, 1c).
    expect(s.names).toMatch(/^<p id="ls-name-one" class="ls-n" data-ls="taken"><b>Class<\/b> x<span class="ls-cr"> · .*<\/span><\/p>$/);
    expect(s.traits).toMatch(/^<div id="ls-trait-one" data-ls="taken"><dt>Class<\/dt><dd>/);
    expect(s.cold).toMatch(/^<p id="ls-cold-one" data-ls="taken"><b>Class<\/b> x<span class="ls-cr"> · .*<\/span><\/p>$/);
    expect(cardFaults(card({ section: 'cold', rows: [{ section: 'cold', label: 'x', form: 'figures' }] }), drawn)).toEqual(['a row of the form "figures" in "cold": a line holds words only']);
  });
});

describe('r297b 13: a temperature in both units', () => {
  const soil = card({ id: 'soil', section: 'cold', label: 'Soil', rows: [{ section: 'cold', label: 'Soil, coldest month · modelled · 0 to 5 cm deep', credit: '{SoilTemp}, Lembrechts et al. 2022, version 2 · a model fitted to soil loggers, not a measurement at these places' }] });
  const drawn = { ...LIST_SECTIONS, cold: 'drawn' as const };
  const cold = (text: string) => listSpots([page([soil], { soil: text })], NO_PAGE, drawn).cold;
  it('the build writes both figures, one decimal, a true minus sign in each and never a minus before a zero', () => {
    expect(listTemp(4.9)).toBe('{4.9\u00a0°C|40.8\u00a0°F}');
    expect(listTemp(-10.44)).toBe('{\u221210.4\u00a0°C|13.2\u00a0°F}');
    expect(listTemp(-21.5)).toBe('{\u221221.5\u00a0°C|\u22126.7\u00a0°F}');
    expect(listTemp(-0.04)).toBe('{0.0\u00a0°C|31.9\u00a0°F}');
    expect(listTemp(-17.78)).toBe('{\u221217.8\u00a0°C|0.0\u00a0°F}');
    expect(listTemp(-2.5, 10.7)).toBe('{\u22122.5 to 10.7\u00a0°C|27.5 to 51.3\u00a0°F}');
    expect(listTemp(8, undefined, 0)).toBe('{8\u00a0°C|46\u00a0°F}');
  });
  it('the row draws each as two spans, °C first, and the words around them as they are', () => {
    expect(cold(`median ${listTemp(-3.2)} across its 83 places`)).toContain('</b> median <span class="ls-c">\u22123.2\u00a0°C</span><span class="ls-f">26.2\u00a0°F</span> across its 83 places<span class="ls-cr">');
    expect((cold(`${listTemp(1)} and ${listTemp(2, 3)}`).match(/<span class="ls-[cf]">/g) ?? [])).toEqual(['<span class="ls-c">', '<span class="ls-f">', '<span class="ls-c">', '<span class="ls-f">']);
  });
  it('only what the build writes is read so: other braces, a hyphen for the minus, a figure with no unit are words', () => {
    for (const odd of ['{4.9 °C|40.8 °F}', '{-4.9\u00a0°C|23.2\u00a0°F}', '{4.9|40.8}', '{<b>\u00a0°C|1\u00a0°F}', '{4.9\u00a0°C|40.8\u00a0°F', '{a|b}']) {
      const html = cold(`median ${odd} here`);
      expect(html, odd).not.toContain('class="ls-c"');
      expect(html, odd).not.toContain('{<b>');
      expect(html.match(/<b>/g), odd).toHaveLength(1); // the label's, and no other
      expect(html, odd).toContain('{');
    }
  });
  it('where no markup is drawn (a closed line, the index) a temperature is said in °C', () => {
    expect(listPlain(`median ${listTemp(-3.2)} across ${listTemp(1, 2)}`)).toBe('median \u22123.2\u00a0°C across 1.0 to 2.0\u00a0°C');
    const ground = card({ id: 'soil', section: 'ground', label: 'Soil' });
    const g = listSpots([page([ground], { soil: `at ${listTemp(4.9)}` })], NO_PAGE, { ...LIST_SECTIONS, ground: 'drawn' as const }).ground!;
    expect([g.closed, g.index]).toEqual(['at 4.9\u00a0°C', 'at 4.9\u00a0°C']);
    expect(g.html).toContain('<span class="ls-f">40.8\u00a0°F</span>');
  });
  it('the reviewer\'s line for the soil, at its longest, is within the row\'s budget with both units in it', () => {
    const longest = `median ${listTemp(-10.4)} across its 1,833 places · 10th to 90th percentile ${listTemp(-21.5, -10.7)}`;
    const one = `median \u221210.4\u00a0°C across its 1,833 places · 10th to 90th percentile \u221221.5 to \u221210.7\u00a0°C`;
    const both = bytes(cold(longest)), alone = bytes(cold(one));
    // The second unit costs the two pairs of spans and the two figures in °F.
    expect([both, both - alone]).toEqual([SOIL_BYTES, SOIL_UNIT_BYTES]);
    expect(both).toBeLessThan(LIST_BUDGET.row);
  });
});

describe('r297b 12: the reviewer\'s budget', () => {
  // Round 346: the reviewer's reply 56 set the page's ceiling at 3,450, and D154 at 3,600 (r346a holds the build to it);
  // round 348 (reply 60, D161), 6,000 set once as headroom for the planned lists: a guard against a runaway list.
  it('600 bytes a row and 6,000 a page', () => {
    expect(LIST_BUDGET).toEqual({ row: 600, page: 6000 });
  });
  it('each row of the seven sources, at the longest its reader writes, is within the row\'s budget', () => {
    const cards = LIST_CARDS.map((c) => ({ ...c, shown: true }));
    // The longest entries the readers' lines allow: six of Kew's longest names and four of GloNAF's own regions' longest
    // after the words that say whose they are (ten in all: the reviewer's reply 18), twice;
    // four classes of use with their kinds; two substrates and four vegetation types with more; five figures.
    const areas = 'Central European Russia, Northwest European Russia, South European Russia, North European Russia, Democratic Republic of the Congo, Central African Republic; and in GloNAF’s own regions: China incl. Taiwan and Hong Kong, Comoros Archipelago incl. Mayotte, North Alaska - Yukon Territory, Russian Far East, temperate part, Russia';
    const entries: Record<string, ListEntry> = {
      'growth-form': 'mycoheterotroph and hemiepiphyte',
      'storage-organ': 'rhizome and tuber',
      'seed-dormancy': 'physical, alone or with physiological (class PY(PD)); morphological or morphophysiological (class M(P)D)',
      'grin-uses': 'environmental (ornamental, shade/shelter, erosion control, revegetator); medicines (folklore); materials (essential oils, wood, fiber); human food (fruit, seeds, vegetable) and 5 more classes',
      'brazil-flora': 'Substrate: as a hemiepiphyte; on rock; terrestrial.\nVegetation: riverside or gallery forest, seasonal semideciduous forest, mixed rain forest (with Araucaria), vegetation on rock outcrops and 9 more.',
      glonaf: `${areas}\n${areas}`,
      eive: 'Moisture=10.0=higher: wetter ground|Nitrogen=10.0=higher: more fertile ground|Soil reaction=10.0=higher: more alkaline ground|Light=10.0=higher: more open sites|Temperature=10.0=higher: warmer sites'
    };
    const rows = listRows(page(cards, entries), LIST_SECTIONS_ALL);
    expect(rows.map((r) => r.id).sort()).toEqual(['brazil-flora', 'eive', 'glonaf-invasive', 'glonaf-naturalised', 'grin-uses', 'growth-form', 'seed-dormancy', 'storage-organ']);
    const size = rows.map((r) => [r.id, bytes(listRowHtml(r, { lifeform: 'tree', wildPhoto: false }))] as const);
    for (const [id, n] of size) expect(n, `${id}: ${n} B`).toBeLessThanOrEqual(LIST_BUDGET.row);
    // Together, each at its longest, the eight are 3,427 bytes (3,373 until round 457, when seed dormancy's label came to lead to the Glossary). No one page is a monocot native to Brazil and to Europe
    // with every list at its longest, so the page's ceiling is held on real pages, by the build (round 346: list-build
    // refuses a read with a page over it), and not by construction.
    expect(size.reduce((a, [, n]) => a + n, 0)).toBe(3427);
  });
});

describe('r297b 14: no label is followed by a colon (the reviewer\'s reply 12, 1c)', () => {
  it('in every form a row is drawn in, the label is an element of its own and ends with its last letter', () => {
    const cards = [
      card({ id: 'in-what' }), card({ id: 'in-wild', section: 'wild' }), card({ id: 'in-traits', section: 'traits' }), card({ id: 'in-cold', section: 'cold' }), card({ id: 'in-names', section: 'names' }),
      card({ id: 'in-ground', section: 'ground' }), card({ id: 'in-figures', section: 'wild', rows: [{ section: 'wild', label: 'Class', form: 'figures' }] })
    ];
    const entries = Object.fromEntries(cards.map((c) => [c.id, c.id === 'in-figures' ? 'Moisture=5.0=higher: wetter ground' : 'x']));
    const rows = listRows(page(cards, entries), LIST_SECTIONS_ALL);
    expect(rows.length).toBe(cards.length);
    for (const r of rows) {
      const html = listRowHtml(r);
      expect(html, r.id).toMatch(/<(b|dt)>Class<\/(b|dt)>/);
      expect(html, r.id).not.toMatch(/:\s*<\/(b|dt)>/);
    }
    const s = listSpots([page(cards, entries)], NO_PAGE, LIST_SECTIONS_ALL);
    for (const html of [s.what, s.wild, s.traits, s.cold, s.names, s.ground!.html]) expect(html).not.toMatch(/:\s*<\/(b|dt|th)>/);
    // "Lists asked for this page": the list's name in one cell, what it gave in the next.
    expect(s.asked).not.toMatch(/:\s*<\/th>/);
  });
});

describe('r297b 15: no row without "Lists asked for this page" (the owner\'s ruling of 17 December 2026 on the short credits)', () => {
  const f = JSON.parse(readFileSync('fixtures/lists.json', 'utf8')) as { cards: ListCard[]; now: ListNow; pages: Record<string, Record<string, ListEntry>> };
  it('every fixture page that draws a row draws the closed list with it, a line for every source of the read', () => {
    let withRows = 0;
    for (const [key, entries] of Object.entries(f.pages)) {
      const set: ListShown = { cards: f.cards.map((c) => ({ ...c, shown: true })), now: f.now, entries };
      const rows = listRows(set, LIST_SECTIONS_ALL);
      const s = listSpots([set], NO_PAGE, LIST_SECTIONS_ALL);
      if (!rows.length) continue;
      withRows++;
      expect(s.asked, key).not.toBe('');
      // Each source whose row is drawn has its own line in the closed list, said as taken.
      const lines = askedLines(set, LIST_SECTIONS_ALL);
      for (const r of rows) expect(lines.find((l) => r.id === l.id || r.id.startsWith(`${l.id}-`))?.says, `${key} ${r.id}`).toMatch(/^taken/);
    }
    expect(withRows).toBeGreaterThanOrEqual(1);
  });
  it('a page of any real card: a row drawn means the closed list is drawn', () => {
    for (const c of LIST_CARDS) {
      const set = page([{ ...c, shown: true }], { [c.id]: 'x' });
      if (listRows(set, LIST_SECTIONS_ALL).length) expect(listSpots([set], NO_PAGE, LIST_SECTIONS_ALL).asked, c.id).not.toBe('');
    }
  });
  it('a table of spots is sound only where no row\'s spot is drawn without the closed list', () => {
    expect(sectionsSound(LIST_SECTIONS_ALL)).toBe(true);
    const none = Object.fromEntries(Object.keys(LIST_SECTIONS_ALL).map((k) => [k, 'not yet drawn'])) as Record<keyof typeof LIST_SECTIONS_ALL, 'drawn' | 'not yet drawn'>;
    expect(sectionsSound(none)).toBe(true);
    expect(sectionsSound({ ...none, asked: 'drawn' })).toBe(true);
    for (const k of Object.keys(none) as (keyof typeof none)[]) if (k !== 'asked') {
      expect(sectionsSound({ ...none, [k]: 'drawn' }), k).toBe(false);
      expect(sectionsSound({ ...none, [k]: 'drawn', asked: 'drawn' }), k).toBe(true);
    }
  });
});

describe('r297b 16: a row of the page\'s fact list is one block (the reviewer\'s reply 16, part 4)', () => {
  it('in "What it is" each row is one element, a label and a value inside it, so the page\'s two columns never split a row', () => {
    // The page's list reads down the left column and then down the right; a row made of two block siblings could
    // break between them. Every real card whose row stands in that list, and the fixture's, at its form's markup.
    const cards = [...LIST_CARDS.map((c) => ({ ...c, shown: true })), card({ id: 'in-what' }), card({ id: 'in-traits', section: 'traits' })];
    const entries = Object.fromEntries(cards.map((c) => [c.id, c.id === 'eive' ? 'Moisture=5.0=higher: wetter ground' : 'x\ny']));
    for (const c of cards) {
      const set = page([c], entries);
      const rows = listRows(set, LIST_SECTIONS_ALL).filter((r) => r.section === 'what' || r.section === 'traits');
      if (!rows.length) continue;
      const s = listSpots([set], NO_PAGE, LIST_SECTIONS_ALL);
      for (const html of [s.what, s.traits]) {
        if (!html) continue;
        const blocks = html.match(/<div id="ls-[^"]+" data-ls="[^"]+"><dt>[\s\S]*?<\/dt><dd>[\s\S]*?<\/dd><\/div>/g) ?? [];
        // Nothing stands outside the rows, and each is one div holding one dt and one dd.
        expect(blocks.join(''), c.id).toBe(html);
        for (const b of blocks) { expect(b.match(/<dt>/g)?.length, c.id).toBe(1); expect(b.match(/<dd>/g)?.length, c.id).toBe(1); expect(b.slice(1)).not.toMatch(/<div|<p[ >]|<dl|<ul|<table/); }
      }
      expect((s.what + s.traits).match(/<dt>/g)?.length, c.id).toBe(rows.length);
    }
    // The growth form stands inside the page's own Life form row, as words in a line: no block of its own.
    const g = LIST_CARDS.find((c) => c.id === 'growth-form')!;
    const life = listSpots([page([{ ...g, shown: true }], { 'growth-form': 'climber' })], { lifeform: 'shrub', wildPhoto: false }, LIST_SECTIONS_ALL).life;
    expect(life).not.toBe('');
    expect(life).not.toMatch(/<div|<p[ >]|<dl|<dt|<dd|<ul|<li|<table/);
  });
});

describe('r297b 17: a fact whose section the page does not draw (round 315; the reviewer\'s reply 22)', () => {
  const cold = card({ id: 'soil', section: 'cold', label: 'Soil, coldest month', asked: { name: 'Soil, coldest month · Testus 2.0' } });
  const what = card({ id: 'class' });
  const two = card({ id: 'two', rows: [{ key: 'a', section: 'cold', label: 'Cold', parts: [0] }, { key: 'b', section: 'what', label: 'Class', parts: [1] }] });
  const entries = { soil: 'median {4.9 °C|40.8 °F}', class: 'A', two: 'x\ny' };
  const at = (homes?: Record<string, boolean>) => ({ lifeform: null, wildPhoto: false, ...(homes ? { homes } : {}) });
  const LINE = 'not shown: this page has no "How cold it gets" section, where it would stand';
  it('the line is the reviewer\'s, word for word, and the section\'s words come from the table', () => {
    expect(LIST_NO_HOME).toEqual({ cold: 'How cold it gets' });
    expect(`not shown: ${noHomeWords('cold')}`).toBe(LINE);
    expect(noHomeWords('traits')).toBe('this page has no section where it would stand');
  });
  it('a page that says nothing of its sections, or says each is there, is as before', () => {
    const set = page([cold, what], entries);
    const plain = listSpots([set], at(), LIST_SECTIONS_ALL);
    expect(plain.cold).toContain('id="ls-soil"');
    expect(listSpots([set], at({}), LIST_SECTIONS_ALL)).toEqual(plain);
    expect(listSpots([set], at({ cold: true, what: true }), LIST_SECTIONS_ALL)).toEqual(plain);
    expect(askedLines(set, LIST_SECTIONS_ALL).map((l) => l.says)).toEqual(['taken', 'taken']);
    expect(askedLines(set, LIST_SECTIONS_ALL, {}).map((l) => l.says)).toEqual(['taken', 'taken']);
  });
  it('with no such section: nothing in the spot, and the closed list says not shown, of the page', () => {
    const set = page([cold, what], entries);
    const s = listSpots([set], at({ cold: false }), LIST_SECTIONS_ALL);
    expect(s.cold).toBe('');
    expect(s.what).toContain('id="ls-class"');
    expect(JSON.stringify({ ...s, asked: '' })).not.toMatch(/ls-soil|4\.9/);
    expect(askedLines(set, LIST_SECTIONS_ALL, { cold: false }).map((l) => [l.name, l.says, l.state])).toEqual([['Soil, coldest month · Testus 2.0', LINE, 'not-shown'], ['Class · Testus et al. 2020', 'taken', 'taken']]);
    // The page's closed list carries the same line, its row marked not shown.
    expect(s.asked).toContain(`<tr data-ls="not-shown"><th scope="row">Soil, coldest month · Testus 2.0</th><td>${LINE.replace(/"/g, '&quot;')}</td></tr>`);
    expect(s.asked).not.toMatch(/<tr data-ls="taken"><th scope="row">Soil/);
  });
  it('never "taken" for a row that is not on the page, and never "not shown" for one that is', () => {
    for (const homes of [{ cold: false }, { cold: false, what: true }, { cold: false, what: false }, { what: false }, {}] as Array<Record<string, boolean>>) {
      const set = page([cold, what, two], entries);
      const s = listSpots([set], at(homes), LIST_SECTIONS_ALL);
      const on = (id: string) => [s.what, s.cold].some((h) => h.includes(`id="ls-${id}`));
      for (const l of askedLines(set, LIST_SECTIONS_ALL, homes)) expect(l.state === 'taken', `${JSON.stringify(homes)} ${l.id}: ${l.says}`).toBe(on(l.id));
    }
    // A source with a row in each of two sections, one of them missing: its other row is on the page, so it is taken.
    const set = page([two], entries);
    expect(ids(listSpots([set], at({ cold: false }), LIST_SECTIONS_ALL).what)).toEqual(['two-b']);
    expect(askedLines(set, LIST_SECTIONS_ALL, { cold: false })[0].says).toBe('taken');
    expect(askedLines(set, LIST_SECTIONS_ALL, { cold: false, what: false })[0].says).toBe(LINE);
  });
  it('the other states are untouched by a missing section, and a page matched by its accepted name still says so', () => {
    const says = (e: ListEntry | undefined) => askedLines(page([cold], e === undefined ? {} : { soil: e }), LIST_SECTIONS_ALL, { cold: false })[0].says;
    expect(says(undefined)).toBe('no entry');
    expect(says(10)).toBe('name not matched: it fits two species in Kew’s list');
    expect(says(21)).toBe('not asked: the page has no Kew name to match by');
    expect(says(37)).toBe('not shown: its entry holds a term the site has no words for');
    expect(says(`${LIST_BY_ACCEPTED}x`)).toBe(`${LINE}; ${LIST_ACCEPTED_WORDS}`);
    // Five states, and no sixth word.
    expect([...new Set([undefined, 10, 21, 37, 'x'].map((e) => says(e as ListEntry | undefined).split(':')[0]))].sort()).toEqual(['name not matched', 'no entry', 'not asked', 'not shown']);
  });
  it('the table the page ships says the same (the word turned in round 315); with the spot not drawn, as at round 327, its card was in no line at all', () => {
    const set = page([cold, what], entries);
    const then: ListDrawn = { ...LIST_SECTIONS_ALL, cold: 'not yet drawn' };
    for (const homes of [undefined, { cold: false }, { cold: true }]) {
      expect(listSpots([set], at(homes))).toEqual(listSpots([set], at(homes), LIST_SECTIONS_ALL));
      expect(askedLines(set, LIST_SECTIONS, homes ?? {})).toEqual(askedLines(set, LIST_SECTIONS_ALL, homes ?? {}));
      const s = listSpots([set], at(homes), then);
      expect(s.cold).toBe('');
      expect(s.asked).not.toMatch(/Soil|How cold it gets/);
      expect(askedLines(set, then, homes ?? {}).map((l) => l.id)).toEqual(['class']);
    }
  });
});
