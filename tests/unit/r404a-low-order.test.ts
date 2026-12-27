/**
 * Round 404 (docs/REVIEW-ROUND-404.md, 1; the second outside reviews): the order "coldest record low first". Proves:
 *
 * 1. A low from a weather cell part sea, or from fewer than 12 records, has no rank, so it follows the others, coldest first
 *    among its own; a species with none follows those, A to Z. The pages of a long list, the CSV and the genus sheet
 *    are in the one order, the count is of the results, and a jump to a band is to the ranked ones. The order by the
 *    coldest month's night, and every other, is as it was.
 * 2. The line by the list says where a low is read (in round 412's words), names the region of a region's page, and counts those that follow;
 *    it is drawn in that order alone, and never on the map.
 *
 * On a0e3518d, read from its code and not run there: each FAILS (a low from 3 records stood first; no such line).
 */
import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import { browseTableOf } from '$lib/browse/table';
import { prepared, runQuery, allRows, lowParts, EMPTY, PAGE, type BrowseQuery } from '$lib/browse/engine';
import { browseCsv } from '$lib/browse/csv';
import { browseView } from '$lib/browse/load.server';
import { lowOrderWords } from '$lib/browse/words';
import BrowseView from '$lib/browse/BrowseView.svelte';
import { load as sheetLoad } from '../../src/routes/genus/[slug]/sheet/+page.server';
import { fixtureWithout, platform, noStatic, eventFor } from './helpers/index-of-before';

const e = (k: number, name: string, low: number | undefined, x: object = {}) => ({ key: `k${k}`, slug: name.toLowerCase().replace(/ /g, '-'), name, family: 'Testaceae', origin: ['Angola'], climate: 'ok', grown: 1, rec: 40, night: 5, ...(low == null ? {} : { low }), ...x });
const INDEX = [
  e(1, 'Aa few', -40, { rec: 3 }), e(2, 'Bb land', -5), e(3, 'Cc sea', -30, { sea: 1 }), e(4, 'Dd none', undefined), e(5, 'Ee land', -10),
  e(6, 'Ff both', -35, { rec: 11, sea: 1 }), e(7, 'Gg twelve', -20, { rec: 12 }), e(8, 'Hh none', undefined, { rec: 3 }), e(9, 'Ii uncounted', -7, { rec: undefined })
];
const p = prepared(browseTableOf(INDEX as never));
const q = (o: Partial<BrowseQuery>): BrowseQuery => ({ ...EMPTY, ...o });
const names = (rows: readonly number[], of = p) => rows.map((i) => of.t.name[i]);
const ORDER = ['Gg twelve', 'Ee land', 'Ii uncounted', 'Bb land', 'Aa few', 'Ff both', 'Cc sea', 'Dd none', 'Hh none'];

describe('r404a 1: the order', () => {
  it('the ranked, then those with no rank, then those with none; the CSV the same', () => {
    const a = runQuery(p, q({ sort: 'low' }));
    expect(names(a.rows)).toEqual(ORDER);
    expect([a.total, a.lowsLast, a.sortUnplaced]).toEqual([9, 3, 2]);
    expect(browseCsv(p, allRows(p, q({ sort: 'low' })), null).slice(1).split('\r\n').slice(1, 10).map((l) => l.split(',')[0])).toEqual(ORDER);
  });
  it('the other orders are as they were, and count none', () => {
    expect(names(runQuery(p, q({ sort: 'az' })).rows)).toEqual(INDEX.map((x) => x.name));
    for (const sort of ['az', 'night', 'grown', 'grownc'] as const) expect(runQuery(p, q({ sort })).lowsLast).toBe(0);
  });
  it('over several pages: one order, each species once, and the jumps to the ranked', () => {
    const many = prepared(browseTableOf(Array.from({ length: PAGE * 2 + 7 }, (_, k) => e(100 + k, `Genus sp${String(k).padStart(3, '0')}`, k % 3 ? -30 + k * 0.4 : -60 + k * 0.4, k % 3 ? {} : { rec: 4 })) as never));
    const parts = lowParts(many.t), pages = [0, PAGE, PAGE * 2].map((at) => runQuery(many, q({ sort: 'low', at })));
    const rows = pages.flatMap((x) => x.rows);
    expect(rows).toEqual(allRows(many, q({ sort: 'low' })));
    expect(new Set(rows).size).toBe(many.t.n);
    const first = rows.findIndex((i) => parts[i] === 1);
    expect(first).toBe(many.t.n - pages[0].lowsLast);
    expect(rows.slice(first).every((i) => parts[i] === 1)).toBe(true);
    for (const part of [rows.slice(0, first), rows.slice(first)]) { const l = part.map((i) => many.lows![i]!); expect(l).toEqual([...l].sort((a, b) => a - b)); }
    expect(pages[0].jumps.map((j) => j.band)).toEqual(['m20', 'm10', 'm5', 'z0', 'p5', 'warm'].slice(0, pages[0].jumps.length));
    for (const j of pages[0].jumps) expect(j.at).toBeLessThan(first);
  });
  it('the genus sheet', async () => {
    const c = fixtureWithout([]);
    const s = async () => (await sheetLoad(eventFor(c, '/genus/copiapoa/sheet', { slug: 'copiapoa' }))) as { rows: Array<{ slug: string; low: number }>; last: number };
    c.idx!.find((x) => x.slug === 'copiapoa-cinerea')!.low = -9;
    expect([(await s()).rows.map((r) => r.slug), (await s()).last]).toEqual([['copiapoa-cinerea', 'copiapoa-humilis'], 0]);
    const d = fixtureWithout([]);
    Object.assign(d.idx!.find((x) => x.slug === 'copiapoa-cinerea')!, { low: -9, rec: 3 });
    const t = (await sheetLoad(eventFor(d, '/genus/copiapoa/sheet', { slug: 'copiapoa' }))) as Awaited<ReturnType<typeof s>>;
    expect([t.rows.map((r) => r.slug), t.last]).toEqual([['copiapoa-humilis', 'copiapoa-cinerea'], 1]);
    expect(t.rows[0]).not.toHaveProperty('part');
  });
});

describe('r404a 2: the line', () => {
  const S = "Each record low is read at one typical spot in the species' range.";
  const T = (there: string) => `These are plants native to ${there}, in the order of their record low. Each low is read at one typical spot in the plant's whole range, which can be outside ${there}.`;
  it('the words', () => {
    expect(lowOrderWords([], false, 0, 5)).toBe(S);
    expect(lowOrderWords(['Angola'], false, 312, 900)).toBe(`${T('Angola')} The 312 that read warm or rest on fewer than 12 wild spots come after the others.`);
    expect(lowOrderWords(['Angola', 'Namibia'], false, 1, 9)).toBe(`${T('the regions chosen')} The one that reads warm or rests on fewer than 12 wild spots comes after the others.`);
    expect(lowOrderWords(['Angola'], true, 0, 9)).toBe(S);
    expect(lowOrderWords([], false, 2, 2)).toBe(`${S} All of these read warm or rest on fewer than 12 wild spots.`);
  });
  it('on a region\'s page it names the region; in another order, or on the map, it is not there', async () => {
    const c = fixtureWithout([]);
    c.idx!.find((x) => x.slug === 'copiapoa-cinerea')!.sea = 1;
    const line = async (search: string) => {
      const { view } = await browseView(c, platform, noStatic, new URL(`https://cultifolio.com/region/chile-north${search}`), { r: ['CLN'] }, '/region/chile-north');
      const html = render(BrowseView, { props: { view, heading: false } as never }).body;
      return /<p[^>]*id="bv-low-order"[^>]*>([^<]*)<\/p>/.exec(html)?.[1] ?? null;
    };
    expect(await line('?sort=low')).toBe(`${T('Chile North')} The one that reads warm or rests on fewer than 12 wild spots comes after the others.`);
    expect(await line('?sort=low&view=list')).toContain('outside Chile North');
    for (const s of ['', '?sort=az', '?sort=night', '?sort=low&view=map']) expect(await line(s)).toBeNull();
  });
});
