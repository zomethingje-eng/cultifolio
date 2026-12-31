/**
 * Round 291 (DATA-1's step 1; docs/REVIEW-ROUND-291.md): the list-source loader (scripts/lists/loader.ts), which every
 * list source of the data hand-off is read by. What each part proves:
 *
 * 1. A description is a card and a reader, and a build takes only what is sound: by default the cards marked shown,
 *    in a trial the cards named. It refuses, by name, an id with no card, a card with no reader, a reader with no
 *    card, a card whose section the page draws no row in, a card of another set, and the held set whole.
 * 2. No source is shown by this round: the committed cards are sound, each has its reader, and none is marked shown,
 *    so a build without --trial builds nothing and no About page lists a new source. A shown card's name must be in
 *    /about's list of sources (rule 5).
 * 3. The states (the hand-off's part 1, point 3; round 297 adds not shown): taken, none, not matched, not shown, not
 *    asked. A page a refused name might have meant is not matched, never none (rule 2). A list that writes no author
 *    (the owner's ruling of 17 December 2026): a bare name of two species is taken for the page whose own accepted
 *    name it is, where the other holds it only as a synonym, and the entry and the page say so; a row with an author,
 *    a list that writes authors, and two accepted species of the same words keep the strict rule.
 * 4. The name rule is round 290's count's, unchanged: the IPNI number, the exact name with the author, a homotypic
 *    synonym; a heterotypic synonym and a name below species rank are not taken.
 * 5. The checksum guard: a file that is not the bytes its card states stops the source, and its reader is never run.
 * 6. The common shape, a table with a name column and a fact column, is read by naming the columns.
 * 7. A build's shards hold every page of the index once, in the shard the page's server looks in; the read's name
 *    changes when a file's checksum does; and what is written is read back by the server's reader to the same row.
 * 8. The seed dormancy reader words each of the file's four codes and no other.
 *
 * On 06f1dd13 (round 290's tip): FAILED (no scripts/lists/loader.ts, no src/lib/dossier/lists.ts).
 */
import { describe as group, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { kewAllOf, matchRow } from '../../scripts/lists/list-lib';
import { buildSet, columns, describe, loadRows, loadSource, pagesHash, readId, writeSet, type Description, type ListReader, type PageEntry } from '../../scripts/lists/loader';
import { DORMANCY, LIST_READERS } from '../../scripts/lists/descriptions';
import { LIST_CARDS } from '$dossier/list-cards';
import { cardFaults, LIST_ACCEPTED_SHIFT, LIST_BY_ACCEPTED, NOT_SHOWN, askedLines, listState, isListNow, isListShard, listReader, listRows, listRowHtml, listShardOf, listShardPath, listNowPath, type ListCard, type ListEntry } from '$dossier/lists';
import { SOURCES } from '../../src/routes/about/sources';

const HEAD = 'plant_name_id|ipni_id|taxon_rank|taxon_status|family|genus_hybrid|genus|species_hybrid|species|infraspecific_rank|infraspecies|parenthetical_author|primary_author|publication_author|place_of_publication|volume_and_page|first_published|nomenclatural_remarks|geographic_area|lifeform_description|climate_description|taxon_name|taxon_authors|accepted_plant_name_id|basionym_plant_name_id|replaced_synonym_author|homotypic_synonym|parent_plant_name_id|powo_id|hybrid_formula|reviewed';
const row = (id: string, status: string, name: string, authors: string, acc: string, o: { homotypic?: boolean; ipni?: string; rank?: string; parent?: string } = {}) =>
  [id, o.ipni ?? '', o.rank ?? 'Species', status, 'Pinaceae', '', name.split(' ')[0], '', '', '', '', '', '', '', '', '', '', '', '', '', '', name, authors, acc, '', '', o.homotypic ? 'T' : '', o.parent ?? '', `${id}-1`, '', ''].join('|');

const kew = kewAllOf([
  HEAD,
  // Abies alba Mill. is page k1's own name; the same words under another author are a synonym of Picea glauca (k2).
  row('1', 'Accepted', 'Abies alba', 'Mill.', '1', { ipni: '261486-1' }),
  row('2', 'Accepted', 'Picea glauca', '(Moench) Voss', '2'),
  row('3', 'Synonym', 'Abies alba', '(Münchh.) Michx.', '2'),
  // A homotypic synonym of k2, and a heterotypic one.
  row('4', 'Synonym', 'Pinus glauca', 'Moench', '2', { homotypic: true, ipni: '999-1' }),
  row('5', 'Synonym', 'Picea canadensis', 'Britton, Sterns & Poggenb.', '2'),
  // A species with no page here, and one the reference holds.
  row('6', 'Accepted', 'Picea abies', '(L.) H.Karst.', '6'),
  row('7', 'Accepted', 'Larix decidua', 'Mill.', '7'),
  row('8', 'Accepted', 'Larix decidua subsp. polonica', '(Racib.) Domin', '8', { rank: 'Subspecies', parent: '7' })
]);
const index: PageEntry[] = [{ key: 'k1', name: 'Abies alba' }, { key: 'k2', name: 'Picea glauca' }, { key: 'k7', name: 'Larix decidua' }, { key: 'g9', name: 'Cactus sine numero' }, { key: 'k99', name: 'Mammillaria extra' }];
const site = { byKey: new Set(index.map((e) => e.key)) };

const card = (o: Partial<ListCard> = {}): ListCard => ({
  id: 'test-class', shown: true, set: 'open', section: 'what', label: 'Class', name: 'Testus et al. 2020', part: 'The class', source: 'Testus et al. 2020, a made-up source', credit: 'Testus et al. 2020',
  version: 'version 2', licence: 'CC BY 4.0', licenceRead: '2026-12-16', files: [{ file: 'testus.csv', bytes: 1, sha256: '0'.repeat(64) }], ...o
});
const reader = (o: Partial<ListReader> = {}): ListReader => ({ id: 'test-class', folder: 'testus', rows: () => [], word: (f) => f.join('; '), ...o });
const d = (c: Partial<ListCard> = {}, r: Partial<ListReader> = {}): Description => ({ card: card(c), reader: reader(r) });

group('r291a 1: what a build takes', () => {
  it('the cards marked shown, each with its reader; a trial takes the cards it names, shown or not', () => {
    const cards = [card(), card({ id: 'hidden', shown: false })], readers = [reader(), reader({ id: 'hidden' })];
    expect(describe(cards, readers, 'open').map((x) => x.card.id)).toEqual(['test-class']);
    expect(describe(cards, readers, 'open', ['hidden']).map((x) => x.card.id)).toEqual(['hidden']);
  });
  it('refuses by name what is not sound', () => {
    expect(() => describe([card()], [reader()], 'open', ['other'])).toThrow(/no card has the id other/);
    expect(() => describe([card()], [], 'open')).toThrow(/test-class has no reader/);
    expect(() => describe([card()], [reader(), reader({ id: 'orphan' })], 'open')).toThrow(/reader orphan has no card/);
    expect(() => describe([card(), card()], [reader()], 'open')).toThrow(/two cards have the id test-class/);
    // Round 297: a card shown in a spot the page does not draw yet is not sound, and a section that is no spot is refused by name.
    // `cold` was that spot until round 315 turned its word: the page draws all eight now, so the fault is asked with the table
    // as it was, and a build takes a card shown there.
    expect(cardFaults(card({ section: 'cold' }), { what: 'drawn', wild: 'drawn', flower: 'drawn', brief: 'drawn', life: 'drawn', traits: 'drawn', cold: 'not yet drawn', names: 'drawn', asked: 'drawn', ground: 'drawn' })).toEqual(['shown in "cold", which the page does not draw yet']);
    expect(describe([card({ section: 'cold' })], [reader()], 'open').map((x) => x.card.id)).toEqual(['test-class']);
    expect(() => describe([card({ section: 'attic' as never })], [reader()], 'open')).toThrow(/section "attic" is not one a row is drawn in/);
    expect(() => describe([card({ url: 'http://example.org/x' })], [reader()], 'open')).toThrow(/not an https address/);
    expect(() => describe([card({ files: [{ file: 'a.csv', bytes: 10, sha256: 'abc' }] })], [reader()], 'open')).toThrow(/no size or sha-256/);
    expect(() => describe([card({ licenceRead: '' })], [reader()], 'open')).toThrow(/no day the licence was read/);
  });
  it('the two sets are never built into one, and no list source is held', () => {
    expect(() => describe([card({ set: 'held' })], [reader()], 'open')).toThrow(/is of the held set, not the open set/);
    expect(() => describe([card({ set: 'held' })], [reader()], 'held')).toThrow(/the held set is not built by the loader/);
  });
});

group('r291a 2: the sources shown are the ones each round chose', () => {
  it('the committed cards are sound, each with its reader, and the shown ones are named here', () => {
    for (const c of LIST_CARDS) expect(cardFaults(c), c.id).toEqual([]);
    expect(describe(LIST_CARDS, LIST_READERS, 'open', LIST_CARDS.map((c) => c.id)).map((x) => x.reader.id)).toEqual(LIST_CARDS.map((c) => c.id));
    // Round 323: the ultramafic map is the first card shown (D108); each card's round adds its own id here. Round 346: six of
    // round 297's seven (D53, D147); GloNAF waits for round 313's area names, and GRIN's names card is not shown.
    expect(LIST_CARDS.filter((c) => c.shown).map((c) => c.id)).toEqual(['growth-form', 'storage-organ', 'seed-dormancy', 'grin-uses', 'brazil-flora', 'glonaf', 'eive', 'eflora-habitat', 'eflora-flowering', 'soil-temperature', 'rock-usgs', 'rock-egdi', 'rock-ultramafic']);
    expect(describe(LIST_CARDS, LIST_READERS, 'open').map((x) => x.card.id)).toEqual(['growth-form', 'storage-organ', 'seed-dormancy', 'grin-uses', 'brazil-flora', 'glonaf', 'eive', 'eflora-habitat', 'eflora-flowering', 'soil-temperature', 'rock-usgs', 'rock-egdi', 'rock-ultramafic']);
  });
  it('a shown card is named among /about\'s sources (rule 5)', () => {
    for (const c of LIST_CARDS.filter((x) => x.shown)) expect(SOURCES as readonly string[], c.id).toContain(c.name);
  });
});

group('r291a 3: the four states', () => {
  const rows = [
    { name: 'Larix decidua', fact: 'A' },            // taken: k7
    { name: 'Picea canadensis', fact: 'B' },         // a heterotypic synonym of k2: k2 is not matched
    { name: 'Nomen ignotum', fact: 'C' }             // no Kew row: no page is meant
  ];
  const l = loadRows(d(), rows, kew, index);
  it('taken, none, not matched and not asked, adding up to the index', () => {
    expect(l.entries.get('k7')).toBe('A');
    expect(l.entries.has('k1')).toBe(false); // none: no entry
    expect(l.entries.has('k99')).toBe(false);
    // Round 297: the entry says why, for the page's list of what was asked (`LIST_WHY`): 11 a synonym the rule does not take, 21 no Kew name.
    expect(l.entries.get('k2')).toBe(11); // not matched, never none
    expect(l.entries.get('g9')).toBe(21); // no Kew name to match by: not asked
    expect([listState({ a: 11 }, 'a').state, listState({ a: 21 }, 'a').state]).toEqual(['not-matched', 'not-asked']);
    expect(l.count).toMatchObject({ rows: 3, names: 3, taken: 1, none: 2, notMatched: 1, notAsked: 1, notWorded: 0 });
    expect(l.count.taken + l.count.none + l.count.notMatched + l.count.notAsked).toBe(index.length);
    expect(l.refusedNames.map((r) => `${r.name}: ${r.why}`)).toEqual(['Picea canadensis: a heterotypic synonym', 'Nomen ignotum: no Kew row of the name']);
  });
  it('a page outside what the source says it covers is not asked', () => {
    const s = loadRows(d({}, { scope: { words: 'larches', has: (e) => e.name!.startsWith('Larix') } }), rows, kew, index);
    expect(s.entries.get('k1')).toBe(20); // outside what the source covers
    expect(s.entries.get('k7')).toBe('A');
    expect(s.count).toMatchObject({ taken: 1, none: 0, notMatched: 1, notAsked: 3 });
  });
  it('a name of two species is taken for neither where the list writes authors', () => {
    // "Abies alba" with no author is page k1's own accepted name and a synonym of k2 under another author.
    const two = loadRows(d(), [{ name: 'Abies alba', fact: 'A' }], kew, index);
    expect(two.entries.get('k1')).toBe(10); // the name fits two species
    expect(two.entries.get('k2')).toBe(10);
    expect(two.count.taken).toBe(0);
    expect(two.refusedNames[0].why).toBe('the name fits two species');
  });
  it('a list that writes no author: a bare name of two species is taken for the page whose accepted name it is, and the record says so', () => {
    // The owner's ruling of 17 December 2026. "Abies alba" is k1's own accepted name and a synonym of k2 under another author.
    const bare = loadRows(d({}, { bare: true }), [{ name: 'Abies alba', fact: 'A' }, { name: 'Larix decidua', fact: 'B' }], kew, index);
    expect(bare.entries.get('k1')).toBe(`${LIST_BY_ACCEPTED}A`);
    expect(bare.entries.has('k2')).toBe(false); // the other species: the list holds no row of it
    expect(bare.entries.get('k7')).toBe('B'); // a name of one species is taken as it was, with no mark
    expect(bare.count).toMatchObject({ taken: 2, notMatched: 0, byAccepted: 1 });
    expect(bare.count.how).toMatchObject({ exact: 1, accepted: 1 });
    expect(bare.refusedNames).toEqual([]);
    expect(matchRow(kew, site, { name: 'Abies alba' }, { bare: true })).toEqual({ key: 'k1', how: 'accepted' });
    // The page says it, in its line of the closed list.
    const c = card();
    const now = { v: 1 as const, set: 'open' as const, read: '2026-12-17-0badf00d', day: '2026-12-17', shards: 4, sources: [{ id: c.id, version: c.version }] };
    const all = { what: 'drawn', wild: 'drawn', flower: 'drawn', brief: 'drawn', life: 'drawn', traits: 'drawn', cold: 'drawn', names: 'drawn', asked: 'drawn', ground: 'drawn' } as const;
    expect(askedLines({ cards: [c], now, entries: { [c.id]: bare.entries.get('k1')! } }, all)[0].says).toBe('taken: matched by its accepted name; the same words are also an older name of another species');
    expect(askedLines({ cards: [c], now, entries: { [c.id]: bare.entries.get('k7')! } }, all)[0].says).toBe('taken');
  });
  it('the looser rule is for a bare name in such a list only: an author decides as before, and a list that writes authors keeps the strict rule', () => {
    // The same list, a row that does carry an author: the author chooses, and the entry has no mark.
    const withAuthor = loadRows(d({}, { bare: true }), [{ name: 'Abies alba', author: '(Münchh.) Michx.', fact: 'A' }], kew, index);
    expect(withAuthor.entries.get('k1')).toBe(11); // the author names the synonym, which the rule does not take: not matched, and no mark
    expect(withAuthor.count.taken).toBe(0);
    expect(withAuthor.count.byAccepted).toBe(0);
    expect(matchRow(kew, site, { name: 'Abies alba', author: 'Mill.' }, { bare: true })).toMatchObject({ key: 'k1', how: 'author' });
    // A list that writes authors, a row without one: not matched, both pages.
    const strict = loadRows(d(), [{ name: 'Abies alba', fact: 'A' }], kew, index);
    expect([strict.entries.get('k1'), strict.entries.get('k2')]).toEqual([10, 10]);
    expect(matchRow(kew, site, { name: 'Abies alba' })).toMatchObject({ key: null, why: 'the name fits two species', own: 'k1' });
  });
  it('two accepted species of the same words stay not matched; so does a name with a row that is no synonym of a species', () => {
    const twoAccepted = kewAllOf([HEAD, row('1', 'Accepted', 'Abies alba', 'Mill.', '1'), row('2', 'Accepted', 'Abies alba', 'Michx.', '2')]);
    expect(matchRow(twoAccepted, site, { name: 'Abies alba' }, { bare: true })).toMatchObject({ key: null, why: 'the name fits two species' });
    const l = loadRows(d({}, { bare: true }), [{ name: 'Abies alba', fact: 'A' }], twoAccepted, index);
    expect([l.entries.get('k1'), l.entries.get('k2')]).toEqual([10, 10]);
    expect(l.count).toMatchObject({ taken: 0, notMatched: 2, byAccepted: 0 });
    // Another row of the words that is no synonym of a species: an artificial hybrid of the same words, or a third row
    // Kew places nowhere beside the synonym. The words are then more than "an older name of another species", and the
    // page does not take them.
    const hybrid = [row('1', 'Accepted', 'Abies alba', 'Mill.', '1'), row('3', 'Artificial Hybrid', 'Abies alba', 'Michx.', '3')];
    const third = [row('1', 'Accepted', 'Abies alba', 'Mill.', '1'), row('2', 'Accepted', 'Picea glauca', '(Moench) Voss', '2'), row('3', 'Synonym', 'Abies alba', '(Münchh.) Michx.', '2'), row('4', 'Unplaced', 'Abies alba', 'Hort.', '')];
    for (const rows of [hybrid, third]) {
      const k = kewAllOf([HEAD, ...rows]);
      expect(matchRow(k, site, { name: 'Abies alba' }, { bare: true }), rows[rows.length - 1]).toMatchObject({ key: null, why: 'the name fits two species', own: 'k1' });
      const x = loadRows(d({}, { bare: true }), [{ name: 'Abies alba', fact: 'A' }], k, index);
      expect(x.count, rows[rows.length - 1]).toMatchObject({ taken: 0, byAccepted: 0 });
      expect(x.entries.get('k1'), rows[rows.length - 1]).toBe(10);
    }
    // Beside one accepted species alone, a row Kew places nowhere is no second species: the strict rule takes the name
    // as it always did, and the page carries no mark.
    const alone = kewAllOf([HEAD, row('1', 'Accepted', 'Abies alba', 'Mill.', '1'), row('4', 'Unplaced', 'Abies alba', 'Hort.', '')]);
    expect(matchRow(alone, site, { name: 'Abies alba' }, { bare: true })).toEqual({ key: 'k1', how: 'exact' });
  });
  it('a page matched that way and not shown says both', () => {
    const q = loadRows(d({}, { bare: true, quiet: (f) => f.includes('A') }), [{ name: 'Abies alba', fact: 'A' }], kew, index);
    expect(q.entries.get('k1')).toBe(NOT_SHOWN.own + LIST_ACCEPTED_SHIFT);
    expect(listState({ x: q.entries.get('k1')! }, 'x')).toEqual({ state: 'not-shown', why: 30, accepted: true });
    const second = loadRows(d({}, { quiet: () => 1 }), [{ name: 'Larix decidua', fact: 'A' }], kew, index);
    expect(second.entries.get('k7')).toBe(NOT_SHOWN.own + 1);
    expect(second.count).toMatchObject({ quiet: 1, notShown: 1, notMatched: 0 });
  });
  it('facts the reader has no words for are not worded, and the page is not shown rather than none or not matched', () => {
    const w = loadRows(d({}, { word: (f) => (f.every((x) => x === 'A') ? 'a' : null) }), [{ name: 'Larix decidua', fact: 'Z' }, { name: 'Picea glauca', fact: 'A' }], kew, index);
    expect(w.entries.get('k7')).toBe(37); // matched and not worded
    expect(w.entries.get('k2')).toBe('a');
    expect(w.count).toMatchObject({ taken: 1, notMatched: 0, notShown: 1, notWorded: 1 });
  });
  it('two rows of one page give its facts once each, in the file\'s order', () => {
    const w = loadRows(d(), [{ name: 'Larix decidua', fact: 'B' }, { name: 'Larix decidua', fact: 'A' }, { name: 'Larix decidua', fact: 'B' }], kew, index);
    expect(w.entries.get('k7')).toBe('B; A');
  });
});

group('r291a 4: the name rule is the count\'s, unchanged', () => {
  it('the IPNI number, the exact name, the author, a homotypic synonym', () => {
    expect(matchRow(kew, site, { name: 'A name spelt otherwise', ipni: '261486-1' })).toMatchObject({ key: 'k1', how: 'ipni' });
    expect(matchRow(kew, site, { name: 'Larix decidua' })).toMatchObject({ key: 'k7', how: 'exact' });
    expect(matchRow(kew, site, { name: 'Abies alba', author: 'Mill.' })).toMatchObject({ key: 'k1', how: 'author' });
    expect(matchRow(kew, site, { name: 'Pinus glauca' })).toMatchObject({ key: 'k2', how: 'homotypic' });
  });
  it('a heterotypic synonym, a name below species rank and a species with no page are not taken', () => {
    expect(matchRow(kew, site, { name: 'Picea canadensis' })).toMatchObject({ key: null, why: 'a heterotypic synonym' });
    expect(matchRow(kew, site, { name: 'Larix decidua subsp. polonica' })).toMatchObject({ key: null, why: 'below species rank' });
    expect(matchRow(kew, site, { name: 'Picea abies' })).toMatchObject({ key: null, why: 'a Kew species with no page here' });
  });
});

group('r291a 5 and 6: the checksum guard, and a table read by its columns', () => {
  const bulk = mkdtempSync(join(tmpdir(), 'r291a-'));
  const dir = join(bulk, 'data1', 'testus');
  mkdirSync(dir, { recursive: true });
  const csv = 'Taxon,Authority,Class,Note\n"Larix decidua",Mill.,A,"a note, with a comma"\nPicea glauca,,B,\nAbies alba,Mill.,,no class\n';
  writeFileSync(join(dir, 'testus.csv'), csv);
  const sha = createHash('sha256').update(csv).digest('hex');
  const rows = columns({ file: 'testus.csv', name: 'Taxon', author: 'Authority', fact: 'Class' });
  it('the name, the author and the fact are read from the columns named; a row with no fact is not a row', () => {
    expect(rows(dir)).toEqual([{ name: 'Larix decidua', fact: 'A', author: 'Mill.' }, { name: 'Picea glauca', fact: 'B' }]);
    expect(() => columns({ file: 'testus.csv', name: 'Species', fact: 'Class' })(dir)).toThrow(/no column Species/);
  });
  it('a file of the bytes its card states is read', async () => {
    const l = await loadSource(d({ files: [{ file: 'testus.csv', bytes: Buffer.byteLength(csv), sha256: sha }] }, { rows }), bulk, kew, index);
    expect(l.entries.get('k7')).toBe('A');
    expect(l.entries.get('k2')).toBe('B');
  });
  it('a file that is not the one described stops the source, and its reader is never run', async () => {
    let ran = false;
    const r = { rows: (x: string) => { ran = true; return rows(x); } };
    await expect(loadSource(d({ files: [{ file: 'testus.csv', bytes: Buffer.byteLength(csv), sha256: 'f'.repeat(64) }] }, r), bulk, kew, index)).rejects.toThrow(/not the ones the card describes/);
    await expect(loadSource(d({ files: [{ file: 'testus.csv', bytes: Buffer.byteLength(csv) + 1, sha256: sha }] }, r), bulk, kew, index)).rejects.toThrow(/not the ones the card describes/);
    await expect(loadSource(d({ files: [{ file: 'missing.csv', bytes: 5, sha256: sha }] }, r), bulk, kew, index)).rejects.toThrow(/NOT THERE/);
    expect(ran).toBe(false);
  });
});

group('r291a 7: a build\'s shards, and the way back to a page\'s row', () => {
  const ds = [d({ files: [{ file: 'testus.csv', bytes: 10, sha256: 'a'.repeat(64) }] })];
  const loaded = [loadRows(ds[0], [{ name: 'Larix decidua', fact: 'A' }, { name: 'Picea canadensis', fact: 'B' }], kew, index)];
  const built = buildSet('open', '2026-12-17', ds, loaded, index, 4);
  it('every page of the index is in one shard, the one its key hashes to, with its entries', () => {
    const where = new Map<string, string[]>();
    for (const [s, shard] of built.shards) for (const key of Object.keys(shard.pages)) where.set(key, [...(where.get(key) ?? []), s]);
    expect([...where.keys()].sort()).toEqual(index.map((e) => e.key).sort());
    for (const e of index) expect(where.get(e.key)).toEqual([listShardOf(e.key, 4)]);
    const page = (key: string) => built.shards.get(listShardOf(key, 4))!.pages[key];
    expect(page('k7')).toEqual({ 'test-class': 'A' });
    expect(page('k2')).toEqual({ 'test-class': 11 });
    expect(page('g9')).toEqual({ 'test-class': 21 });
    expect(page('k1')).toEqual({}); // there, with no entry: none
  });
  it('the read names each source with its version, and its name changes with a file\'s checksum', () => {
    const written = `${pagesHash(built.shards)}\nmarks ${built.now.marks}`; // round 451: the read is named by its marks too
    expect(built.now.marks).toMatch(/^[0-9a-f]{8}$/);
    expect(built.now).toEqual({ v: 1, set: 'open', read: readId('2026-12-17', ds, [], written), day: '2026-12-17', shards: 4, sources: [{ id: 'test-class', version: 'version 2' }], marks: built.now.marks });
    expect(built.now.read).toMatch(/^2026-12-17-[0-9a-f]{8}$/);
    expect(readId('2026-12-17', [d({ files: [{ file: 'testus.csv', bytes: 10, sha256: 'b'.repeat(64) }] })], [], written)).not.toBe(built.now.read);
    expect(() => buildSet('open', '17 December', ds, loaded, index)).toThrow(/not a day/);
    expect(() => buildSet('open', '2026-12-17', ds, [], index)).toThrow(/not the same list/);
  });
  // Round 323: a map's entries are counted from the ground fill's tally, which is none of the card's files.
  it('a read counted from another file too is named by it: two tallies on one day, two names; one tally, one name', () => {
    const tallyA = '1'.repeat(64), tallyB = '2'.repeat(64);
    const from = (sha?: string) => buildSet('open', '2026-12-17', ds, [{ ...loaded[0], ...(sha ? { from: sha } : {}) }], index, 4);
    const a = from(tallyA), again = from(tallyA), b = from(tallyB);
    expect(a.now.read).toBe(again.now.read);
    expect(a.now.read).not.toBe(b.now.read);
    // The day printed on the page is the day the read was made, whichever tally; only the letters after it differ.
    for (const x of [a, b]) { expect(x.now.day).toBe('2026-12-17'); expect(x.now.read).toMatch(/^2026-12-17-[0-9a-f]{8}$/); }
    // Every shard carries its read's name, so a shard of one tally is never taken for the other's.
    expect(new Set([...a.shards.values()].map((s) => s.read))).toEqual(new Set([a.now.read]));
    expect(new Set([...b.shards.values()].map((s) => s.read))).toEqual(new Set([b.now.read]));
    // A list read from its own files alone keeps the name it had.
    expect(from().now.read).toBe(built.now.read);
    expect(a.now.read).not.toBe(built.now.read);
    expect(readId('2026-12-17', ds, [tallyA], `${pagesHash(a.shards)}\nmarks ${a.now.marks}`)).toBe(a.now.read);
    expect(readId('2026-12-17', ds, [undefined])).toBe(readId('2026-12-17', ds));
  });
  it('of two sources, the one counted from a tally changes the name and the other does not', () => {
    const two = [ds[0], d({ id: 'test-other', files: [{ file: 'other.csv', bytes: 10, sha256: 'c'.repeat(64) }] })];
    const tally = '1'.repeat(64);
    expect(readId('2026-12-17', two, [undefined, tally])).not.toBe(readId('2026-12-17', two));
    expect(readId('2026-12-17', two, [undefined, tally])).not.toBe(readId('2026-12-17', two, [tally, undefined]));
    expect(readId('2026-12-17', two, [undefined, tally])).toBe(readId('2026-12-17', two, [undefined, tally]));
  });
  it('what is written is what the page\'s server reads: the same row comes back', async () => {
    const out = mkdtempSync(join(tmpdir(), 'r291a-out-'));
    const w = writeSet(out, built);
    expect(w.files).toBe(5);
    expect(existsSync(join(out, listNowPath('open')))).toBe(true);
    const read = async (path: string) => { try { return JSON.parse(readFileSync(join(out, path), 'utf8')); } catch { return null; } };
    const now = await read(listNowPath('open'));
    expect(isListNow(now, 'open')).toBe(true);
    expect(isListShard(await read(listShardPath('open', now.read, '00')), now)).toBe(true);
    const r = listReader('open');
    const page = await r.page(read, 'k7');
    const rows = listRows({ cards: [card()], now: page!.now, entries: page!.entries });
    expect(rows.map((x) => [x.id, x.state, x.text])).toEqual([['test-class', 'taken', 'A']]);
    expect(listRowHtml(rows[0])).toContain('<dt>Class</dt><dd>A<span');
    expect(listRowHtml(rows[0])).toContain('Testus et al. 2020, version 2, CC BY 4.0; read 17 December 2026');
    // The page that is not matched draws no row: the card has no words for none, and "not matched" is never drawn as none.
    const k2 = await r.page(read, 'k2');
    expect(listRows({ cards: [card()], now: k2!.now, entries: k2!.entries })).toEqual([]);
  });
  // Round 323: an isolate keeps the shards it has read under a read's name, so a read is never written over.
  it('a read is never written over: a second build of the same name into the same folder stops, and nothing is changed', () => {
    const out = mkdtempSync(join(tmpdir(), 'r291a-twice-'));
    writeSet(out, built);
    const shard = join(out, listShardPath('open', built.now.read, '00')), before = readFileSync(shard, 'utf8'), now = readFileSync(join(out, listNowPath('open')), 'utf8');
    // The same build again has the same name.
    const same = buildSet('open', '2026-12-17', ds, loaded, index, 4);
    expect(same.now.read).toBe(built.now.read);
    expect(() => writeSet(out, same)).toThrow(/never written over/);
    expect(readFileSync(shard, 'utf8')).toBe(before);
    expect(readFileSync(join(out, listNowPath('open')), 'utf8')).toBe(now);
    // A read of another name goes beside it, and the pointer then names the new one.
    const next = buildSet('open', '2026-12-18', ds, loaded, index, 4);
    expect(writeSet(out, next).files).toBe(5);
    expect(JSON.parse(readFileSync(join(out, listNowPath('open')), 'utf8')).read).toBe(next.now.read);
    expect(existsSync(shard)).toBe(true);
  });
  // Round 323, later: the files and the tally do not say everything an entry comes from (the code that words it, the
  // index, Kew's names), so the name takes in what is written.
  it('a read\'s name takes in what is written: the same files, tally and day with other entries have another name', () => {
    const build = (rows: Array<{ name: string; fact: string }>, ix = index) => buildSet('open', '2026-12-17', ds, [loadRows(ds[0], rows, kew, ix)], ix, 4);
    // Other words on one page, as a change of wording or of Kew's names would give.
    const other = build([{ name: 'Larix decidua', fact: 'B' }]);
    expect(other.now.read).not.toBe(built.now.read);
    expect(build([{ name: 'Larix decidua', fact: 'B' }]).now.read).toBe(other.now.read);
    // A reason's code in place of another on one page (the ultramafic map's "no entry" of 18 December).
    const coded = (why: number) => buildSet('open', '2026-12-17', ds, [{ ...loaded[0], entries: new Map<string, ListEntry>([...loaded[0].entries, ['k1', why]]) }], index, 4);
    expect(coded(51).now.read).not.toBe(coded(52).now.read);
    expect(coded(51).now.read).not.toBe(built.now.read);
    expect(coded(51).now.read).toBe(coded(51).now.read);
    // A page more in the index, with no entry of its own.
    const wider = [...index, { ...index[0], key: 'k999999' }];
    expect(buildSet('open', '2026-12-17', ds, loaded, wider, 4).now.read).not.toBe(built.now.read);
    // Both go into one folder beside the first, each under its own name; neither is written over.
    const out = mkdtempSync(join(tmpdir(), 'r291a-names-'));
    writeSet(out, built); writeSet(out, other);
    expect(existsSync(join(out, listShardPath('open', built.now.read, '00')))).toBe(true);
    expect(existsSync(join(out, listShardPath('open', other.now.read, '00')))).toBe(true);
    // The hash is of the pages, not of the name the shards carry.
    expect(pagesHash(built.shards)).toBe(pagesHash(new Map([...built.shards].map(([s, x]) => [s, { pages: x.pages }]))));
    expect(pagesHash(built.shards)).not.toBe(pagesHash(other.shards));
  });
  // Round 326 (the reviewer's replies 48 and 49): a source's count of pages not asked for want of their records in the
  // download read is the count of code 24 in the read's own shards, and is written only where there are some.
  it('now.json gives a source\'s notInDownload, the count of code 24 its shards hold', () => {
    expect(built.now.sources[0]).not.toHaveProperty('notInDownload');
    const entries = new Map<string, ListEntry>([...loaded[0].entries, ['k1', 24], ['k7', 24], ['k2', 25]]);
    const b = buildSet('open', '2026-12-17', ds, [{ ...loaded[0], entries }], index, 4);
    const inShards = [...b.shards.values()].reduce((n, x) => n + Object.values(x.pages).filter((p) => p['test-class'] === 24).length, 0);
    expect(inShards).toBe(2);
    expect(b.now.sources[0].notInDownload).toBe(inShards);
  });
});

group('r291a 8: the seed dormancy reader\'s words', () => {
  const r = LIST_READERS.find((x) => x.id === 'seed-dormancy')!;
  it('each of the file\'s four codes in words with the code beside it; two classes are both said', () => {
    expect(Object.keys(DORMANCY)).toEqual(['ND', 'PD', 'PY(PD)', 'M(P)D']);
    // Round 297: the words as the reviewer's reply 11 writes them.
    expect(r.word(['PD'])).toBe('physiological (class PD)');
    expect(r.word(['ND', 'PD'])).toBe('non-dormant (class ND); physiological (class PD)');
  });
  it('a code it has no words for is not worded', () => {
    expect(r.word(['XD'])).toBeNull();
    expect(r.word(['PD', 'XD'])).toBeNull();
    expect(r.word([])).toBeNull();
  });
});
