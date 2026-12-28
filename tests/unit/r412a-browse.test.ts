/**
 * Round 412 (docs/REVIEW-ROUND-412.md, 1, 2, 13 and 14; the third outside reviews): the lists. Proves:
 *
 * 1. On a list of one region, a species of many regions names that region and counts the rest ("Colombia, +4"); of a
 *    wider region, its own regions there come first; with no region chosen the words are as they were.
 * 2. The order by the record low: the index carries where the low was read, only with a low; the table holds it, and a table
 *    or an index without it is still read; the list, a tile and a phone's row say it in that order alone, and say
 *    nothing where the index holds none.
 * 3. A tile and a phone's row say the rain is rain.
 * 4. "Share link" gives the page of a list that is one family, genus or region alone, with its order and view; any other
 *    list, and a genus of one species, its own address.
 *
 * On 92d3cb2f: each FAILS (1: "Myanmar, Florida, +3"; 2: no such field; 3: "80 mm a year"; 4: "/browse?f=testaceae").
 */
import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import { browseTableOf, isBrowseTable, spotAt } from '$lib/browse/table';
import { prepared, whereOf, EMPTY, type BrowseQuery } from '$lib/browse/engine';
import { browseView, pageOf } from '$lib/browse/load.server';
import { lowSpotOf } from '$dossier/index-entry';
import BrowseView from '$lib/browse/BrowseView.svelte';
import { fixtureWithout, platform, noStatic } from './helpers/index-of-before';

const e = (k: number, name: string, origin: string[], x: object = {}) => ({ key: `k${k}`, slug: name.toLowerCase().replace(/ /g, '-'), name, family: 'Testaceae', origin, climate: 'ok', grown: 1, ...x });
const q = (o: Partial<BrowseQuery>): BrowseQuery => ({ ...EMPTY, ...o });

describe('r412a 1: a tile on a region names that region', () => {
  const p = prepared(browseTableOf([e(1, 'Aa bb', ['Myanmar', 'Florida', 'Angola', 'Colombia', 'Namibia']), e(2, 'Aa cc', ['Angola', 'Namibia', 'Colombia'])] as never));
  it('one region, a wider one, two, and none', () => {
    expect(whereOf(p, 0, ['CLM'])).toBe('Colombia, +4');
    expect(whereOf(p, 0, ['NAM', 'CLM'])).toBe('Colombia, Namibia, +3');
    expect(whereOf(p, 0, ['7'])).toBe('Florida, +4');
    expect(whereOf(p, 0)).toBe('Myanmar, Florida, +3');
    expect(whereOf(p, 1, ['CLM'])).toBe('Colombia, Angola, Namibia');
  });
});

describe('r412a 2: where a low was read', () => {
  it('the index carries it with a low, and never without', () => {
    const c = { status: 'ok', place: 'Ontario, Canada', extremes: { minAbs: -41.23 } };
    expect(lowSpotOf(c)).toBe('Ontario, Canada');
    for (const x of [{ ...c, extremes: null }, { ...c, place: undefined }, { ...c, status: 'none' }, null]) expect(lowSpotOf(x)).toBeUndefined();
  });
  it('the table holds each place once, and a table without the columns is a table', () => {
    const t = browseTableOf([e(1, 'Aa bb', ['Angola'], { low: -4, spot: 'Ontario, Canada' }), e(2, 'Aa cc', ['Angola'], { low: 1 }), e(3, 'Aa dd', ['Angola'], { low: 2, spot: 'Ontario, Canada' })] as never);
    expect([t.spots, t.spot, [0, 1, 2].map((i) => spotAt(t, i))]).toEqual([['Ontario, Canada'], [0, -1, 0], ['Ontario, Canada', null, 'Ontario, Canada']]);
    expect(isBrowseTable(t)).toBe(true);
    expect(isBrowseTable({ ...t, spot: [0] })).toBe(false);
    const before = browseTableOf([e(1, 'Aa bb', ['Angola'], { low: -4 })] as never);
    expect([before.spot, isBrowseTable(before), spotAt(before, 0)]).toEqual([undefined, true, null]);
  });
  const html = async (search: string, spot?: string) => {
    const c = fixtureWithout([]);
    if (spot) (c.idx!.find((x) => x.slug === 'copiapoa-cinerea') as { spot?: string }).spot = spot;
    const { view } = await browseView(c, platform, noStatic, new URL(`https://cultifolio.com/region/chile-north${search}`), { r: ['CLN'] }, '/region/chile-north');
    return render(BrowseView, { props: { view, heading: false } as never }).body;
  };
  it('said on a tile, in the list and in a phone\'s row, in that order alone; nothing where the index holds none', async () => {
    const W = ', read in Antofagasta, Chile';
    expect((await html('?sort=low', 'Antofagasta, Chile')).split(W)).toHaveLength(3); // round 433: the line shown, and the same with its labels whole for a reader who hears it
    expect((await html('?sort=low&view=list', 'Antofagasta, Chile')).split(W)).toHaveLength(4); // its cell and the phone's row, shown and heard
    expect(await html('', 'Antofagasta, Chile')).not.toContain('read in Antofagasta');
    expect(await html('?sort=low')).not.toContain(', read in ');
  });
  it('3: the rain is said to be rain', async () => {
    expect(await html('')).toMatch(/>\d+\u00a0mm of rain a year/);
    expect(await html('?view=list')).toMatch(/>\d+\u00a0mm of rain a year · /);
  });
});

describe('r412a 4: the address a shared list gives', () => {
  const p = prepared(browseTableOf([e(1, 'Aa bb', ['Angola']), e(2, 'Aa cc', ['Angola']), e(3, 'Bb cc', ['Namibia'])] as never));
  it('its own page where there is one', () => {
    expect(pageOf(p, q({ f: 'testaceae' }))).toBe('/family/testaceae');
    expect(pageOf(p, q({ g: 'aa' }))).toBe('/genus/aa');
    expect(pageOf(p, q({ r: ['ANG'], sort: 'low', view: 'list', in: 'ANG' }))).toBe('/region/angola?sort=low&view=list');
  });
  it('and no page otherwise', () => {
    for (const x of [{}, { g: 'bb' }, { f: 'testaceae,cactaceae' }, { f: 'noaceae' }, { r: ['ANG', 'NAM'] }, { r: ['ANG'], f: 'testaceae' }, { r: ['ANG'], only: true }, { f: 'testaceae', grown: true }, { g: 'aa', season: ['winter'] }] as Array<Partial<BrowseQuery>>)
      expect(pageOf(p, q(x)), JSON.stringify(x)).toBeNull();
  });
  it('is what the link on the page says', async () => {
    const link = async (search: string) => /<a href="([^"]*)"[^>]*>Share link/.exec(render(BrowseView, { props: { view: (await browseView(fixtureWithout([]), platform, noStatic, new URL(`https://cultifolio.com/browse${search}`))).view } as never }).body)?.[1];
    expect(await link('?g=copiapoa')).toBe('/genus/copiapoa');
    expect(await link('?r=CLN&climate=1')).toBe('/browse?r=CLN&amp;climate=1');
  });
});
