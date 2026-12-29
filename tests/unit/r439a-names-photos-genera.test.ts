/**
 * Round 439 (docs/REVIEW-ROUND-439.md; the owner's yes of 29 December 2026 to the outside review of the 28th).
 *
 * 1. The names rule holds "black boy" and "black gin", and a quotation from Wikipedia gives no name on the list: "[…]" stands in its place
 *    and the credit says a common name was removed, on a species' page and a genus's (one reader, `cutSummary`).
 * 2. The hand list: Pelargonium zonale and Aloidendron dichotomum lead with a wild photograph, whatever the sources' order;
 *    "Mountain Ash" does not head Tetracentron sinense, and still heads the pages of the trees it means.
 * 3. A genus typed that every row has an older name in, and none is in now, is said with the genera they are in; never for a
 *    genus a row is in, for two words, or where a row was found another way; "older" is not said of GBIF's own name.
 *
 * On b5c61666 every one FAILED (no `quoteNames`, no `olderGenusOf`; the entries absent; the quotation gave the names whole).
 */
import { describe, it, expect } from 'vitest';
import { slurName, quoteNames } from '$core/names-rule';
import { cutSummary } from '$dossier/schema';
import { debrisWords } from '$core/text';
import { handLead, handName } from '$core/hand-list';
import { olderGenusOf, olderGenusNote } from '$lib/ui/ref/searched';

describe('r439a 1: names on the list, and quotations', () => {
  it('"black boy" in every spelling, and not a longer word', () => {
    for (const n of ['Blackboy', 'cundeelee blackboy', 'Black boy', 'black-boys', "Black Boy's grass", 'Black gin', 'blackgins']) expect(slurName(n), n).toBe(true);
    for (const n of ['Black boysenberry', 'Blackbody', 'Black berry', 'Boy black', 'Gin berry', 'Black ginger', 'Sloe gin']) expect(slurName(n), n).toBe(false);
  });
  it('a quotation loses the name and nothing else, and says so', () => {
    const q = cutSummary({ text: 'Citrus hystrix, called the kaffir lime, Thai lime or makrut lime, is a citrus fruit. It is grown for its leaves.' });
    expect(q.text).toBe('Citrus hystrix, called the […] lime, Thai lime or makrut lime, is a citrus fruit. It is grown for its leaves.');
    expect(debrisWords(q.removed)).toBe('a common name removed');
    expect(quoteNames('Names include yakka and black boy (or "blackboy").').text).toBe('Names include yakka and […] (or "[…]").');
    expect(quoteNames('Texas ragwort, Texas squaw-weed, squawroot and wild-squaw plum.').text).toBe('Texas ragwort, Texas […], […] and […] plum.');
  });
  it('a quotation without one is the same words, with no mark', () => {
    const text = 'Erythrina caffra is a tree. Its blackberries are not boys.';
    expect(cutSummary({ text })).toEqual({ text });
  });
});

describe('r439a 2: the hand list', () => {
  it('two pages lead with a wild photograph, and no other page does by it', () => {
    expect(handLead({ src: 'inat', id: '240117544' }, 'pelargonium-zonale')).toBeTruthy();
    expect(handLead({ src: 'inat', id: '312680955' }, 'aloidendron-dichotomum')).toBeTruthy();
    expect(handLead({ src: 'inat', id: '312680955' }, 'aloidendron-ramosissimum')).toBeNull();
  });
  it('"Mountain Ash" is held back on Tetracentron alone', () => {
    expect(handName('mountain-ash', 'tetracentron-sinense')).toBeTruthy();
    expect(handName('Mountain Ash', 'eucalyptus-regnans')).toBeNull();
  });
});

describe('r439a 3: an older genus typed', () => {
  const parodia = (e: string, syn = `Notocactus ${e}`) => ({ ...{ key: 'k1' }, name: `Parodia ${e}`, syn: [syn] });
  it('says the genera the rows are in now, the one with most first', () => {
    const hits = [parodia('scopa'), { ...{ key: 'k2' }, name: 'Eriosyce villosa', syn: ['Notocactus villosus'] }, parodia('ottonis')];
    expect(olderGenusOf('notocactus', hits)).toEqual({ genus: 'Notocactus', now: ['Parodia', 'Eriosyce'], other: false, kew: true });
    expect(olderGenusNote(' NOTOCACTUS ', hits)).toBe('These plants have older names in Notocactus; Kew places them in Parodia and Eriosyce.');
    expect(olderGenusNote('notocactus', hits.slice(0, 1))).toBe('This plant has an older name in Notocactus; Kew places it in Parodia.');
    // A row whose page is not Kew's: nothing is said of whose placing it is.
    expect(olderGenusNote('notocactus', [parodia('scopa'), { ...{ key: 'g7' }, name: 'Parodia una', syn: ['Notocactus unus'] }])).toBe('These plants have older names in Notocactus; here they are in Parodia.');
  });
  it('names three genera and counts the rest', () => {
    const hits = ['Aa', 'Bb', 'Cc', 'Dd', 'Ee'].map((g) => ({ name: `${g} una`, kew: ['Cactus unus'] }));
    expect(olderGenusNote('cactus', hits)).toBe('These plants have older names in Cactus; here they are in Aa, Bb, Cc and 2 more.');
  });
  it('does not call GBIF\'s own name an older one', () => {
    expect(olderGenusNote('avonia', [{ name: 'Anacampseros una', syn: ['Avonia una'], ...{ gname: 'Avonia una' } }])).toBe('This plant also has a name in Avonia, and here it is in Anacampseros.');
  });
  it('says nothing of a genus a row is in, of part of a word, of two words, or where a row was found another way', () => {
    expect(olderGenusOf('parodia', [parodia('scopa'), { name: 'Frailea una', syn: ['Parodia una'] }])).toBeNull();
    expect(olderGenusOf('notoc', [parodia('scopa')])).toBeNull();
    expect(olderGenusOf('notocactus scopa', [parodia('scopa')])).toBeNull();
    expect(olderGenusOf('notocactus', [parodia('scopa'), { name: 'Rosa una', common: 'Notocactus rose' }])).toBeNull();
    expect(olderGenusOf('notocactus', [])).toBeNull();
  });
});
