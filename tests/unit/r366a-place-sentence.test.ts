/**
 * r366a (round 366; Design's hand-off of 22 December 2026, stage 6): a sentence that names a place opens places.
 * 1. What a sentence is: strong joining words with anything before them; "from", "of", "in" only after words for plants.
 * 2. Its rows: the country, then each region of it with its count, the most first; a country and a state of one name both; a
 *    country Kew's regions do not draw as the region that takes it in; a taxon in the sentence first.
 * 3. A name that is no sentence is untouched, and a genus found by the nearest-name rule says so.
 * On f791e487: 1 FAILED (no such module); 2 FAILED (no row for "plants native to mexico"); 3's `near` FAILED.
 */
import { describe, it, expect } from 'vitest';
import { placeSentence, noPlaceWords, unreadWords } from '$lib/browse/place-sentence';
import { suggest, sentenceOf } from '$lib/browse/suggest';
import { prepared } from '$lib/browse/engine';
import { browseTableOf } from '$lib/browse/table';

const e = (n: number, name: string, origin: string[], family = 'Aizoaceae') => ({ key: `k${n}`, slug: name.toLowerCase().replace(/ /g, '-'), name, family, origin, climate: 'ok', gbif: n });
const P = prepared(browseTableOf([
  e(1, 'Agave a', ['Mexico Central', 'Mexico Northeast'], 'Asparagaceae'), e(2, 'Agave b', ['Mexico Northeast'], 'Asparagaceae'), e(3, 'Mammillaria a', ['Mexico Northeast'], 'Cactaceae'),
  e(4, 'Monstera a', ['Mexico Gulf'], 'Araceae'), e(5, 'Monstera b', ['Mexico Gulf'], 'Araceae'), e(6, 'Sarracenia a', ['Georgia'], 'Sarraceniaceae'), e(7, 'Galanthus a', ['Transcaucasus'], 'Amaryllidaceae'),
  e(8, 'Hoodia a', ['Namibia'], 'Apocynaceae'), e(9, 'Hoodia b', ['Namibia'], 'Apocynaceae'), e(10, 'Crocus a', ['Türkiye'], 'Iridaceae'), e(11, 'Strelitzia a', ['Cape Provinces'], 'Strelitziaceae')
] as never));
const rows = (q: string, max?: number) => suggest(P, q, max).map((r) => `${r.label} | ${r.sub}`);

describe('r366a 1: what a sentence is', () => {
  it('strong words with anything before them', () => {
    expect(placeSentence('plants native to mexico')).toMatchObject({ place: 'mexico', taxon: '', unread: '', strong: true });
    expect(placeSentence('What grows in Turkey?')).toMatchObject({ place: 'Turkey', taxon: '', strong: true });
    expect(placeSentence('native to the Canary Islands')).toMatchObject({ place: 'Canary Islands', strong: true });
    expect(placeSentence('hoodia endemic to namibia')).toMatchObject({ place: 'namibia', taxon: 'hoodia' });
    expect(placeSentence('cacti native to mexico')).toMatchObject({ taxon: 'Cactaceae' });
    expect(placeSentence('trees native to angola')).toMatchObject({ taxon: '', unread: 'trees' });
    expect(placeSentence('plants native to')).toMatchObject({ place: '' });
  });
  it('"from", "of" and "in" only after words for plants, and a place spelt whole', () => {
    for (const q of ['bird of paradise', 'rose of sharon', 'lily of the valley', 'Agave americana', 'Star of Bethlehem', 'queen of sweden']) expect(placeSentence(q), q).toBeNull();
    expect(sentenceOf('flowers of madagascar')?.place).toBe('madagascar');
    expect(sentenceOf('flower of an hour')).toBeNull();
    expect(sentenceOf('flower of jove')).toBeNull();
  });
});

describe('r366a 2: its rows', () => {
  it('a country, then each region of it, the most first', () => {
    expect(rows('plants native to mexico')).toEqual(['Plants native to Mexico | 5 native species in this reference', 'Mexico Northeast | 3 native species', 'Mexico Gulf | 2 native species', 'Mexico Central | 1 native species']);
    expect(suggest(P, 'plants native to mexico').every((r) => r.place)).toBe(true);
    expect(rows('plants native to mex')[0]).toContain('Mexico');
    expect(rows('what grows in turkey')[0]).toContain('Türkiye');
  });
  it('a country and a state of one name: both, and no parts', () => {
    const r = rows('plants native to georgia');
    expect(r).toHaveLength(2);
    expect(r.join('\n')).toContain('Plants native to Transcaucasus | the region that takes in the country Georgia · 1 native species in this reference');
    expect(r.join('\n')).toMatch(/Plants native to Georgia \| a region of .+ · 1 native species in this reference/);
  });
  it('a genus or a family in the sentence comes first', () => {
    expect(rows('hoodia native to namibia')[0]).toBe('Hoodia native to Namibia | 2 native species in this reference');
    expect(rows('cacti native to mexico')[0]).toBe('Cactaceae native to Mexico | 1 native species in this reference');
  });
  it('a place not known, or not typed yet: no row, and the words for it', () => {
    expect(suggest(P, 'plants native to narnia')).toEqual([]);
    expect(noPlaceWords(placeSentence('plants native to narnia')!)).toContain('No country or region here is called “narnia”');
    expect(noPlaceWords(placeSentence('plants native to')!)).toBe('Type a country or a region.');
    expect(unreadWords(placeSentence('trees native to mexico')!)).toContain('“trees” was not read');
    expect(unreadWords(placeSentence('plants native to mexico')!)).toBe('');
  });
});

describe('r366a 3: names', () => {
  it('the nearest genus says it is one; a genus begun does not', () => {
    expect(suggest(P, 'monstra')[0]).toMatchObject({ label: 'Monstera', near: true });
    expect(suggest(P, 'monst')[0].near).toBeUndefined();
    expect(suggest(P, 'mexico').some((r) => r.place)).toBe(false);
  });
});
