/**
 * Round 291 (DATA-1's step 1; docs/REVIEW-ROUND-291.md): the shared fact row and what a page reads (src/lib/dossier/lists.ts).
 * What each part proves:
 *
 * 1. A page draws a source's row only where the card is marked shown, the served read names the source, and the read's
 *    version is the card's. So a source is taken off by a build without it, a card not yet shown draws nothing even if
 *    a trial's shards were uploaded, and a read of a version this code does not describe shows no credit that is untrue.
 * 2. The four states on the page: a fact is drawn; a page with none draws nothing unless the card says what none reads
 *    as; "not matched" and "not asked" are then said in their own words and never as none (rule 2). An entry of a
 *    shape the code does not know is never read as a fact or as none.
 * 3. The row is a label, what the source states, and the credit with its version, its licence and the day read, and
 *    every word of it is escaped: a fact, label, credit or address that holds markup is drawn as text.
 * 4. /about/data's rows are the cards the page draws by, one for one (rule 5): no read, no row.
 * 5. One read per set per page: the read's name is asked for once in five minutes and a shard once; a read that is not
 *    there, a shard of another read and a page that is not in its shard each say nothing rather than "none".
 * 6. The fixture's source is made up, sound, and says so.
 * 7. The species page's and the data page's scripts carry no source: neither component reads the cards or the rows'
 *    code, so a source adds nothing to a page's first download.
 *
 * On 06f1dd13 (round 290's tip): FAILED (no src/lib/dossier/lists.ts).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { cardFaults, cardsListed, cardsShown, isListNow, isListShard, listReader, listRowHtml, listRows, listsHtml, listShardOf, listShardPath, listNowPath, listState, listTable, listTableCards, LIST_SETS_READ, type ListCard, type ListEntry, type ListNow, type ListShard, type ListShown, LIST_SECTIONS_ALL } from '$dossier/lists';
import { LIST_CARDS } from '$dossier/list-cards';

const card = (o: Partial<ListCard> = {}): ListCard => ({
  id: 'test-class', shown: true, set: 'open', section: 'what', label: 'Class', name: 'Testus et al. 2020', part: 'The class', source: 'Testus et al. 2020, a made-up source', credit: 'Testus et al. 2020',
  version: 'version 2', licence: 'CC BY 4.0', licenceRead: '2026-12-16', files: [{ file: 'testus.csv', bytes: 1, sha256: '0'.repeat(64) }], ...o
});
const now = (o: Partial<ListNow> = {}): ListNow => ({ v: 1, set: 'open', read: '2026-12-17-0badf00d', day: '2026-12-17', shards: 4, sources: [{ id: 'test-class', version: 'version 2' }], ...o });
const shown = (entries: Record<string, ListEntry> | null, c: Partial<ListCard> = {}, n: Partial<ListNow> = {}): ListShown => ({ cards: [card(c)], now: now(n), entries });

describe('r291b 1: when a source is drawn', () => {
  it('shown, named by the read, and of the version read', () => {
    expect(cardsShown([card()], now()).map((c) => c.id)).toEqual(['test-class']);
    expect(listRows(shown({ 'test-class': 'A' })).map((r) => r.text)).toEqual(['A']);
  });
  it('a card not marked shown draws nothing, even where the read holds its entries', () => {
    expect(listRows(shown({ 'test-class': 'A' }, { shown: false }))).toEqual([]);
  });
  it('a read that does not name the source draws nothing: a source is taken off by a build without it', () => {
    expect(listRows(shown({ 'test-class': 'A' }, {}, { sources: [] }))).toEqual([]);
    // /about/data still lists the card, since the site is built to show it (round 333), and says its read is not there.
    expect(listTable([{ cards: [card()], now: now({ sources: [] }) }]).map((r) => [r.id, r.read, r.source])).toEqual([['test-class', false, 'Testus et al. 2020, a made-up source, version 2; not yet read onto the site']]);
  });
  it('a read of another version than the card\'s draws nothing', () => {
    expect(listRows(shown({ 'test-class': 'A' }, {}, { sources: [{ id: 'test-class', version: 'version 3' }] }))).toEqual([]);
  });
  it('a card of the other set, or one that is not sound, draws nothing; no read, nothing', () => {
    expect(listRows(shown({ 'test-class': 'A' }, { set: 'held' }))).toEqual([]);
    expect(listRows(shown({ 'test-class': 'A' }, { url: 'javascript:alert(1)' }))).toEqual([]);
    expect(cardFaults(card({ url: 'javascript:alert(1)' }))).toEqual(['"javascript:alert(1)" is not an https address']);
    expect(listRows(null)).toEqual([]);
    expect(cardsShown([card()], null)).toEqual([]);
  });
  it('the species page reads the open set only', () => {
    expect([...LIST_SETS_READ]).toEqual(['open']);
  });
});

describe('r291b 2: the four states on the page', () => {
  it('what a shard holds of a page for a source', () => {
    expect(listState({ a: 'physiological (PD)' }, 'a')).toEqual({ state: 'taken', fact: 'physiological (PD)' });
    expect(listState({}, 'a')).toEqual({ state: 'none' });
    expect(listState({ a: 0 }, 'a')).toEqual({ state: 'not-matched' });
    expect(listState({ a: 1 }, 'a')).toEqual({ state: 'not-asked' });
    expect(listState(null, 'a')).toEqual({ state: 'not-asked' });
  });
  it('an entry of a shape the code does not know is never a fact and never none', () => {
    // Round 297 gave 2 a meaning (held by the source, nothing drawn: r297b 2); 3 has none.
    for (const odd of [3, '', true, null, { x: 1 }, ['A']]) expect(listState({ a: odd as never }, 'a').state, JSON.stringify(odd)).toBe('not-asked');
    // A source id that is a property of every object is not read from the prototype.
    expect(listState({}, 'constructor')).toEqual({ state: 'none' });
    expect(listState({}, 'toString')).toEqual({ state: 'none' });
  });
  it('a card with no words for none draws a row only on a page that takes a fact', () => {
    expect(listRows(shown({}))).toEqual([]);
    expect(listRows(shown({ 'test-class': 0 }))).toEqual([]);
    expect(listRows(shown({ 'test-class': 1 }))).toEqual([]);
    expect(listRows(shown(null))).toEqual([]);
  });
  it('a card that says what none reads as says each other state in its own words, never as none', () => {
    const none = 'not in the list of Testus et al. 2020';
    const text = (e: Record<string, ListEntry> | null) => listRows(shown(e, { none }))[0];
    expect(text({})).toMatchObject({ state: 'none', text: none });
    expect(text({ 'test-class': 0 })).toMatchObject({ state: 'not-matched' });
    expect(text({ 'test-class': 0 }).text).toMatch(/^not matched: Testus et al\. 2020 lists this plant under a name the site's name rule does not take/);
    expect(text({ 'test-class': 0 }).text).not.toContain(none);
    expect(text({ 'test-class': 1 }).text).toMatch(/^not asked: the page is outside what Testus et al\. 2020 covers/);
    expect(text(null).text).toBe('not asked: the page joined the index after Testus et al. 2020 was read (17 December 2026)');
    expect(text({ 'test-class': 'A' })).toMatchObject({ state: 'taken', text: 'A' });
  });
});

describe('r291b 3: the row', () => {
  it('a row of the fact list: the label, what the source states, the credit with its version, licence and the day read', () => {
    const [r] = listRows(shown({ 'test-class': 'physiological (PD)' }, { url: 'https://example.org/testus-2020' }));
    const html = listRowHtml(r);
    expect(html).toMatch(/^<div id="ls-test-class" data-ls="taken"><dt>Class<\/dt><dd>physiological \(PD\)<span class="ls-cr"> · /);
    expect(html).toContain('<a href="https://example.org/testus-2020" rel="noopener">Testus et al. 2020</a>, version 2, CC BY 4.0; read 17 December 2026</span></dd></div>');
  });
  it('a row of "Where it grows wild": an item of the page\'s own list there, the label in bold over the value and the credit (round 297, the reviewer\'s reply 11; round 305\'s place for it)', () => {
    const [r] = listRows(shown({ 'test-class': 'in 3 regions' }, { section: 'wild', label: 'Naturalised' }));
    const html = listRowHtml(r);
    expect(html).toBe('<div id="ls-test-class" class="ls-w" data-ls="taken"><b>Naturalised</b>in 3 regions<span class="ls-cr"> · Testus et al. 2020, version 2, CC BY 4.0; read 17 December 2026</span></div>');
    // The page draws the list; the spot is its items and nothing around them.
    expect(listsHtml([shown({ 'test-class': 'in 3 regions' }, { section: 'wild', label: 'Naturalised' })]).wild).toBe(html);
  });
  it('every word is escaped: markup in a fact, a label, a credit, a version or a licence is drawn as text', () => {
    const bad = '<img src=x onerror="alert(1)">';
    const [r] = listRows(shown({ 'test-class': bad }, { label: bad, credit: `"${bad}`, version: bad, licence: `CC BY 4.0 ${bad}`, url: 'https://example.org/a?b=1&c=2' }, { sources: [{ id: 'test-class', version: bad }] }));
    const html = listRowHtml(r);
    expect(html).not.toContain('<img');
    expect(html).not.toContain('onerror="');
    expect(html.match(/&lt;img src=x onerror=&quot;alert\(1\)&quot;&gt;/g)?.length).toBe(5);
    expect(html).toContain('href="https://example.org/a?b=1&amp;c=2"');
  });
  it('the rows of a page by section, in the cards\' order; nothing where there is no read', () => {
    const cards = [card({ id: 'b-line', section: 'wild', label: 'B' }), card({ id: 'a-row', label: 'A' }), card({ id: 'c-row', label: 'C' })];
    const n = now({ sources: cards.map((c) => ({ id: c.id, version: c.version })) });
    const html = listsHtml([{ cards, now: n, entries: { 'a-row': '1', 'b-line': '2', 'c-row': '3' } }, null]);
    expect(html.what.match(/id="ls-[a-z-]+"/g)).toEqual(['id="ls-a-row"', 'id="ls-c-row"']);
    expect(html.wild.match(/id="ls-[a-z-]+"/g)).toEqual(['id="ls-b-line"']);
    expect(listsHtml([null])).toEqual({ what: '', wild: '' });
    expect(listsHtml([])).toEqual({ what: '', wild: '' });
  });
});

describe('r291b 4: /about/data\'s rows are the cards the page draws by', () => {
  it('one row for each source the read shows, with where the fact is and is not', () => {
    const cards = [card({ licenceUrl: 'https://creativecommons.org/licenses/by/4.0/' }), card({ id: 'hidden', shown: false }), card({ id: 'gone' })];
    const n = now({ sources: [{ id: 'test-class', version: 'version 2' }, { id: 'hidden', version: 'version 2' }] });
    const rows = listTable([{ cards, now: n }]);
    expect(rows.filter((r) => r.read)).toEqual([{ id: 'test-class', part: 'The class (on the species page, joined when the page is served: in no species file)', source: 'Testus et al. 2020, a made-up source, version 2; read 17 December 2026', name: 'Testus et al. 2020', licence: 'CC BY 4.0', licenceUrl: 'https://creativecommons.org/licenses/by/4.0/', read: true, terms: [], notes: [] }]);
    // The rows that are read are the cards a page draws by, and no other.
    expect(rows.filter((r) => r.read).map((r) => r.id)).toEqual(cardsShown(cards, n).map((c) => c.id));
    expect(listTable([null])).toEqual([]);
  });
  // Round 333: a count of the table made when the site is built (the footer's) must never be ahead of the table as
  // served, and a deploy comes before its read's upload; so the card alone makes the row, and the read adds its day.
  it('a row for every card marked shown and sound, read or not: the read adds only the day', () => {
    const cards = [card({ licenceUrl: 'https://creativecommons.org/licenses/by/4.0/' }), card({ id: 'hidden', shown: false }), card({ id: 'gone' }), card({ id: 'unsound', licence: '' }), card({ id: 'held', set: 'held' })];
    expect(cardsListed(cards).map((c) => c.id)).toEqual(['test-class', 'gone', 'held']);
    const ids = (sets: Parameters<typeof listTable>[0]) => listTable(sets).map((r) => r.id);
    const unread = 'Testus et al. 2020, a made-up source, version 2; not yet read onto the site';
    // No read at all (after a deploy, before the upload): each card of the set, none read.
    const none = listTable([{ cards, now: null, set: 'open' }]);
    expect(none.map((r) => [r.id, r.read, r.source])).toEqual([['test-class', false, unread], ['gone', false, unread]]);
    expect(none[0].part).toBe('The class (for the species page; in no species file)');
    expect({ ...none[0], part: '', source: '', read: true }).toEqual({ ...listTable([{ cards, now: now() }])[0], part: '', source: '' });
    // A read that names one of them: that one has its day, the other says it is not read.
    const some = listTable([{ cards, now: now() }]);
    expect(some.map((r) => [r.id, r.read, r.source])).toEqual([['test-class', true, 'Testus et al. 2020, a made-up source, version 2; read 17 December 2026'], ['gone', false, unread]]);
    // A read of another version than the card's (a put-back serves the older read): listed, not read.
    expect(listTable([{ cards, now: now({ sources: [{ id: 'test-class', version: 'version 1' }] }) }]).map((r) => [r.id, r.read, r.source])).toEqual([['test-class', false, unread], ['gone', false, unread]]);
    // The read could not be asked for just now: the row says what the card says and nothing of a read.
    expect(listTable([{ cards, now: null, set: 'open', failed: true }]).map((r) => [r.id, r.read, r.source])).toEqual([['test-class', false, 'Testus et al. 2020, a made-up source, version 2'], ['gone', false, 'Testus et al. 2020, a made-up source, version 2']]);
    // The same rows whatever the read: the count is the cards', of the sets the table is given.
    const open = cardsListed(cards).filter((c) => c.set === 'open').map((c) => c.id);
    for (const sets of [[{ cards, now: null, set: 'open' as const }], [{ cards, now: now() }], [{ cards, now: now({ sources: [] }) }], [{ cards, now: null, set: 'open' as const, failed: true }]]) expect(ids(sets)).toEqual(open);
    // The count to make at the build: the cards of the sets the site reads, which are the rows whatever those sets' reads.
    expect(LIST_SETS_READ).toEqual(['open']);
    expect(listTableCards(cards).map((c) => c.id)).toEqual(open);
    for (const failed of [false, true]) expect(ids(LIST_SETS_READ.map((set) => ({ cards, now: null, set, failed })))).toEqual(listTableCards(cards).map((c) => c.id));
    expect(listTable(LIST_SETS_READ.map((set) => ({ cards: LIST_CARDS, now: null, set }))).map((r) => r.id)).toEqual(listTableCards(LIST_CARDS).map((c) => c.id));
    // A card is listed once, under its own set, where two sets bring the same cards.
    expect(ids([{ cards, now: null, set: 'open' }, { cards, now: null, set: 'held' }])).toEqual(['test-class', 'gone', 'held']);
    // Never a card not marked shown or one with a fault, read or not.
    expect(ids([{ cards, now: now({ sources: cards.map((c) => ({ id: c.id, version: c.version })) }) }])).toEqual(open);
  });
});

describe('r291b 5: one read per set per page', () => {
  const n = now();
  const shard = (o: Partial<ListShard> = {}): ListShard => ({ v: 1, set: 'open', read: n.read, pages: { k7: { 'test-class': 'A' }, k1: {} }, ...o });
  const store = (files: Record<string, unknown>) => { const asked: string[] = []; return { asked, read: async (p: string) => { asked.push(p); return files[p] ?? null; } }; };
  const all = (s: ListShard) => Object.fromEntries([0, 1, 2, 3].map((i) => [listShardPath('open', n.read, i.toString(16).padStart(2, '0')), s]));
  it('the read\'s name is asked for once in five minutes, and a shard once', async () => {
    let t = 0;
    const r = listReader('open', () => t);
    const s = store({ [listNowPath('open')]: n, ...all(shard()) });
    expect((await r.page(s.read, 'k7'))!.entries).toEqual({ 'test-class': 'A' });
    expect((await r.page(s.read, 'k7'))!.entries).toEqual({ 'test-class': 'A' });
    expect(s.asked).toEqual([listNowPath('open'), listShardPath('open', n.read, listShardOf('k7', 4))]);
    t = 5 * 60_000 + 1;
    await r.page(s.read, 'k7');
    expect(s.asked.filter((p) => p === listNowPath('open')).length).toBe(2);
  });
  it('a page in its shard with no entry reads none; a page not in it reads not asked', async () => {
    const r = listReader('open');
    const s = store({ [listNowPath('open')]: n, ...all(shard()) });
    expect((await r.page(s.read, 'k1'))!.entries).toEqual({});
    expect((await r.page(s.read, 'k404'))!.entries).toBeNull();
  });
  it('no read, a read of the other set, a shard of another read: nothing is said, never "none"', async () => {
    expect(await listReader('open').page(store({}).read, 'k7')).toBeNull();
    expect(await listReader('open').page(store({ [listNowPath('open')]: { ...n, set: 'held' }, ...all(shard()) }).read, 'k7')).toBeNull();
    expect(await listReader('open').page(store({ [listNowPath('open')]: n, ...all(shard({ read: '2026-12-01-deadbeef' })) }).read, 'k7')).toBeNull();
    expect(await listReader('open').page(store({ [listNowPath('open')]: n }).read, 'k7')).toBeNull();
  });
  it('what a read and a shard must be', () => {
    expect(isListNow(n, 'open')).toBe(true);
    expect(isListNow(n, 'held')).toBe(false);
    for (const bad of [{ ...n, v: 2 }, { ...n, read: '../x' }, { ...n, day: '17 December' }, { ...n, shards: 0 }, { ...n, sources: [{ id: 'Bad Id', version: '1' }] }, null, 'x']) expect(isListNow(bad, 'open'), JSON.stringify(bad)).toBe(false);
    expect(isListShard(shard(), n)).toBe(true);
    for (const bad of [shard({ set: 'held' }), shard({ read: 'other-read' }), { ...shard(), pages: [] }, { ...shard(), v: 2 }, null]) expect(isListShard(bad, n), JSON.stringify(bad)).toBe(false);
  });
});

describe('r291b 6: the fixture\'s source', () => {
  const f = JSON.parse(readFileSync('fixtures/lists.json', 'utf8')) as { _note: string; cards: ListCard[]; now: ListNow; pages: Record<string, Record<string, ListEntry>> };
  it('is made up and says so, and is sound', () => {
    expect(f._note).toContain('made up for the tests');
    // Round 297: sound with every spot drawn. Round 327: the page draws every spot but `cold`. Round 315: `cold` too, so every card is shown (r297b 5 and 6).
    for (const c of f.cards) { expect(cardFaults(c, LIST_SECTIONS_ALL), c.id).toEqual([]); expect(c.source).toContain('made-up'); }
    expect(isListNow(f.now, 'open')).toBe(true);
    expect(cardsShown(f.cards, f.now).map((c) => c.id)).toEqual(f.cards.map((c) => c.id).filter((id) => id !== 'test-unread'));
    expect(f.cards.length).toBe(12); // round 418: test-flora
    // Round 333: one card the site is built to show and the read does not name: listed on /about/data as not read, drawn by on no page.
    expect(f.now.sources.map((s) => s.id)).not.toContain('test-unread');
    expect(listTable([{ cards: f.cards, now: f.now }]).filter((r) => !r.read).map((r) => [r.id, r.source])).toEqual([['test-unread', 'Testus et al. 2021, a made-up source for the tests, version 1; not yet read onto the site']]);
    for (const p of Object.values(f.pages)) expect(Object.keys(p)).not.toContain('test-unread');
  });
  it('holds a page of each state', () => {
    const state = (key: string) => listState(f.pages[key] ?? null, 'test-dormancy').state;
    expect([state('k457911'), state('k2735933'), state('k2735990'), state('g999'), state('k339841')]).toEqual(['taken', 'none', 'not-matched', 'not-asked', 'not-asked']);
  });
});

describe('r291b 7: the pages\' scripts carry no source', () => {
  it('the species page and the data page read the rows from their servers, not from the cards', () => {
    const species = readFileSync('src/routes/species/[slug]/+page.svelte', 'utf8');
    const data = readFileSync('src/routes/about/data/+page.svelte', 'utf8');
    for (const src of [species, data]) { expect(src).not.toMatch(/list-cards/); expect(src).not.toMatch(/dossier\/lists/); }
    // That the species page's server asks the read and draws from it is held by behaviour, in r291d 3: the page differs
    // by the two rows exactly when the read names a source the page takes (r85q allows no new test of a line of code).
    expect(data).toContain('{#each data.lists as r (r.id)}');
  });
});
