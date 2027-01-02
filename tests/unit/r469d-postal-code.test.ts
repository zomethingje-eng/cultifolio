/**
 * Round 469 (the owner, 2 January 2027: a ZIP code was the first thing typed into "Native where you live" and "A climate like yours", and
 * the first did not take it). On 1910b8dd: no `isPostalCode`, no `foundRows`, and the file fails whole.
 * 1. What is read as a postal code alone, and how many answers are asked for.
 * 2. Nominatim's answer to one: the codes alone, one country after another in the alphabet's order; a town's answer as before, five in its order.
 * 3. The place is called by its town, never by the code.
 * 4. A place found is offered as Kew's region: by the state its name gives where its point falls over a border; none at sea.
 * 5. The search at the top of every page leads a postal code to the two pages that take one; a plant number or a year is none.
 *    The sitemap holds no Houseplants page (the owner, the same day), and a postal code has no species of a similar spelling.
 * 6. Every box that asks for a town says it takes a postal code.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { browseTableOf } from '$lib/browse/table';
import { prepared } from '$lib/browse/engine';
import { suggest } from '$lib/browse/suggest';
import { entranceDays, entranceUrls } from '$lib/browse/load.server';
import { noSimilar } from '$lib/browse/not-a-name';
import type { IndexEntry } from '$dossier/index-entry';
import { foundRows } from '$lib/browse/where-live';
import { isPostalCode, nominatimUrl, placeWords, readPlaces, shortPlace } from '$lib/weather/place';

const at = (name: string, addresstype = 'postcode') => ({ display_name: name, addresstype, lat: '1', lon: '2' });

describe('r469d: a postal code', () => {
  it('1. what is one', () => {
    for (const q of ['85701', '85701-1234', 'SW1A 1AA', 'sw1a1aa', 'M5V 3L9', '3000', '110 00', '1234 AB', '100-0001']) expect(isPostalCode(q), q).toBe(true);
    for (const q of ['Tucson', 'Tucson AZ 85701', '3000, Australia', 'Kew', '', '12345678901']) expect(isPostalCode(q), q).toBe(false);
    expect(new URL(nominatimUrl('85701')).searchParams.get('limit')).toBe('20');
    expect(new URL(nominatimUrl('Kew')).searchParams.get('limit')).toBe('5');
  });
  it('2. the answer', () => {
    const body = [at('94110, San Francisco, California, United States'), at('94110 Main Street, Somewhere, Canada', 'building'), at('94110, Arcueil, France'), at('94110, Wegscheid, Bavaria, Germany')];
    expect(readPlaces(body, '94110').map((p) => p.name.split(', ').at(-1))).toEqual(['France', 'Germany', 'United States']);
    expect(readPlaces(body, 'Main Street').map((p) => p.name.split(', ').at(-1))).toEqual(['United States', 'Canada', 'France', 'Germany']);
    expect(readPlaces(Array.from({ length: 30 }, (_, i) => at(`1000, Town ${i}, Country ${i}`)), '1000')).toHaveLength(20);
    expect(readPlaces(Array.from({ length: 30 }, (_, i) => at(`Town ${i}, Country`, 'town')), 'Town')).toHaveLength(5);
  });
  it('3. called by its town', () => {
    const p = { name: '85701, Tucson, Pima County, Arizona, United States', lat: 1, lon: 2 };
    expect(shortPlace(p)).toBe('Tucson');
    expect(placeWords(p)).toBe('Tucson, Arizona, United States');
    expect(shortPlace({ name: 'Kew, London, England', lat: 1, lon: 2 })).toBe('Kew');
  });
  it('4. Kew\'s region', () => {
    const rows = foundRows([
      { name: '85701, Tucson, Pima County, Arizona, United States', at: { code: 'ARI', near: ['ARI'] } },
      { name: 'Kansas City, Jackson County, Missouri, United States', at: { code: 'KAN', near: ['KAN', 'MSO'] } },
      { name: 'A rock, at sea', at: null }
    ], (c) => (c === 'ARI' ? 7 : 3));
    expect(rows).toEqual([
      { place: 'Tucson, Arizona, United States', region: 'Arizona', n: 7, href: '/region/arizona' },
      { place: 'Kansas City, Missouri, United States', region: 'Missouri', n: 3, href: '/region/missouri' }
    ]);
  });
  it('5. from the search', () => {
    const p = prepared(browseTableOf([{ key: 'k999999991', gbif: null, slug: 'lithops-lesliei', name: 'Lithops lesliei', common: '', family: 'Aizoaceae', origin: [], climate: 'ok', photos: 0, changed: 20000 } as unknown as IndexEntry]));
    for (const q of ['85701', 'SW1A 1AA', 'M5V 3L9']) expect(suggest(p, q).map((r) => r.href), q).toEqual([`/region?where=${encodeURIComponent(q)}#where`, '/climate-like-yours']);
    for (const q of ['2024-0001', '1753', 'lithops']) expect(suggest(p, q).some((r) => r.href === '/climate-like-yours'), q).toBe(false);
    expect(entranceUrls(p)).not.toContain('/houseplants'); expect(entranceDays(p)).toHaveLength(entranceUrls(p).length);
    expect([noSimilar('houseplants', true), noSimilar('indoor plant', true), noSimilar('85701', true), noSimilar('85701', false), noSimilar('houseleek', true)]).toEqual([true, true, true, false, false]);
  });
  it('6. the boxes say so', () => {
    const src = (f: string) => readFileSync(`src/${f}`, 'utf8');
    expect(src('lib/ui/TownSearch.svelte')).toContain('A town or postal code');
    expect(src('lib/ui/where/WhereYouGrow.svelte')).toContain('Or find a town or postal code');
    expect(src('lib/browse/WhereLive.svelte')).toContain('Your town, postal code, state or country');
    for (const f of ['climate-like-yours', 'flowering', 'settings', 'today', 'places/[id]']) expect(src(`routes/${f}/+page.svelte`), f).toContain('<TownSearch');
  });
});
