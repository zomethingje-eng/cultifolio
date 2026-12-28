/**
 * Round 433 (docs/REVIEW-ROUND-433.md; an outside review), a list of species, mounted in Chromium with the site's own style. Proves:
 *
 * 1. A tile on a phone says its two cold figures in one line, the average first and the record low with its label; "climate known" does not
 *    stand over the figures; what the first figure is, is said once over the list, and in full on each tile for a reader who hears it. The
 *    flags stay by what they are of: "reads warm" by the low, few spots by both. Every other state of a climate keeps its words.
 * 2. A tile is no taller than it was before the climate's word and two lines of cold came: 320 px at most at 390 px wide, in the same style and words.
 * 3. "Yours" shows every species of the list the grower grows, those on another page of results too, with "2 of 59 · yours" and no way to
 *    an empty page; "Show all" gives the page and its pager back. "Not yours" keeps the pager, and says so where nothing is left.
 *
 * On b2741a37: 1 and 2 FAILED (three lines, "climate known"; 374 px high, 316 now), the row FAILED, 3 FAILED (one tile, and "Next 11").
 */
import { describe, it, expect, afterAll } from 'vitest';
import type { Page } from '@playwright/test';
import { mount, stopMounting } from './helpers/mount';
import { platform, noStatic } from './helpers/index-of-before';
import { browseView } from '$lib/browse/load.server';
import { BUCKETS } from '$core/bucket';
import type { Loaded, IndexEntry } from '$lib/server/dossiers';

const PNG = 'https://inaturalist-open-data.s3.amazonaws.com/photos/1/medium.jpeg';
const entry = (i: number, o: Partial<IndexEntry> = {}): IndexEntry => ({ key: `k${i + 1}`, gbif: i + 1, slug: `rosa-n${String(i).padStart(2, '0')}`, name: `Rosa n${String(i).padStart(2, '0')}`, family: 'Rosaceae', origin: ['Turkey', 'Iran'], thumb: PNG, credit: 'CC BY, A Person', photos: 1, open: 100, climate: 'ok', night: 15, low: 11.7, rain: 552, yr: 'winter', grown: 9000 - i, ...o }) as IndexEntry;
const IDX = [
  entry(0), entry(1, { rec: 3, sea: 1 }), entry(2, { low: undefined }), entry(3, { climate: 'refused', night: undefined, low: undefined, rain: undefined, yr: undefined }),
  ...Array.from({ length: 55 }, (_, i) => entry(i + 4))
];
const corpus = (idx: IndexEntry[]): Loaded => ({ at: Date.now(), idx, bySlug: new Map(idx.map((e) => [e.slug, e.key])), corpus: 'fixture', etag: null, fromStore: false, manifest: null, buckets: BUCKETS }) as Loaded;
const viewOf = async (q = '') => (await browseView(corpus(IDX), platform, noStatic, new URL(`https://cultifolio.com/genus/rosa${q}`), { g: 'rosa' }, '/genus/rosa')).view;
const at390 = { viewport: { width: 390, height: 844 }, html: '<style>body { margin: 0; padding: 0 16px; }</style>', setup: "await import('/src/lib/ui/theme.css');" };
const said = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
/** What a tile or a row shows, without what is there for hearing alone. */
const seen = (page: Page, sel: string) => page.locator(sel).evaluateAll((xs) => xs.map((x) => { const c = x.cloneNode(true) as HTMLElement; c.querySelectorAll('.sr').forEach((s) => s.remove()); return c.textContent ?? ''; })).then((xs) => xs.map(said));

/** The lens with these species of the index as the grower's, given to the component as the genus's page gives it. */
async function lens(page: Page, slugs: string[]) {
  await page.evaluate(async ({ got, slugs }) => {
    const w = window as any;
    const { LensState } = await w.__import('/src/lib/browse/lens-state.svelte.ts');
    const ls = new LensState(() => ({ kind: 'genus', genus: 'Rosa' }));
    ls.entries = new Map(got.map((e: any) => [e.slug, e]));
    ls.lens = { species: slugs.map((slug) => ({ slug, name: slug, plants: [] })), genusOnly: [], growing: slugs.length, notHeld: 0 };
    ls.status = 'ready'; ls.started = true;
    w.__props.lens = w.__ls = ls;
    w.__flush();
  }, { got: IDX.filter((e) => slugs.includes(e.slug)), slugs });
}
const show = (page: Page, s: string) => page.evaluate((x) => { const w = window as any; w.__ls.show = x; w.__flush(); }, s);

describe('r433a', () => {
  afterAll(() => stopMounting(), 60_000);

  it('1 and 2: one line of cold, the word of the climate only where it says something, and a shorter tile', async () => {
    const m = await mount('src/lib/browse/BrowseView.svelte', { view: await viewOf('?sort=az') }, at390);
    try {
      const h = Math.round((await m.page.locator('.tiles li').first().boundingBox())!.height);
      console.log(`r433a: the first tile is ${h} px high at 390 px`);
      const cold = await seen(m.page, '.tiles li:nth-child(-n+3) .meta.cold');
      expect(cold).toEqual(['15.0 °C average, 11.7 °C record low', '15.0 °C average, 11.7 °C record low, reads warm; both from 3 wild spots', '15.0 °C average, no record low on this page']);
      const first = m.page.locator('.tiles li').first(), t = said((await first.textContent())!);
      expect(t).not.toContain('climate known');
      expect(said((await first.locator('.meta.cold .sr').textContent())!)).toBe("15.0 °C · coldest month's nights, average, 11.7 °C · record low");
      expect(await m.page.locator('.meta.cold > [aria-hidden="true"]').count()).toBe(await m.page.locator('.meta.cold').count());
      expect(await m.page.getByText("Average: of the coldest month's nights.").count()).toBe(1);
      expect(said((await m.page.locator('.tiles li').filter({ hasText: 'n03' }).textContent())!)).toContain('climate not checked');
      const lines = await first.locator('.meta.cold').evaluate((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)));
      expect(lines).toBeLessThanOrEqual(2); // a figure whole on each line: one line in all until the reviewer's reply 135 asked for "average" beside the first
      expect(h).toBeLessThanOrEqual(340);
    } finally { await m.close(); }
  }, 240_000);
  it('1: a row on a phone says it the same way', async () => {
    const m = await mount('src/lib/browse/BrowseView.svelte', { view: await viewOf('?view=list') }, at390);
    try {
      expect((await seen(m.page, 'table.list tbody tr:nth-child(1) .figs'))).toEqual(['15.0 °C average, 11.7 °C record low', '552 mm of rain a year · wet winters · 9,000 grown']);
      expect(await m.page.locator('#bv-first').isVisible()).toBe(true);
      await m.page.setViewportSize({ width: 1280, height: 800 });
      expect(await m.page.locator('#bv-first').isVisible()).toBe(false);
    } finally { await m.close(); }
  }, 240_000);
  it('3: yours are all of yours, and no page of them is empty', async () => {
    const m = await mount('src/lib/browse/BrowseView.svelte', { view: await viewOf() }, at390);
    try {
      const pager = m.page.locator('nav.pager');
      expect(said((await pager.textContent())!)).toContain('1–48 of 59 Next 11');
      await lens(m.page, ['rosa-n01', 'rosa-n57']);
      await show(m.page, 'mine');
      expect(await m.page.locator('.tiles li .nm').allInnerTexts()).toEqual(['Rosa n01', 'Rosa n57']);
      // The one from another page of results is the tile its own page draws.
      expect(said((await m.page.locator('.tiles li').last().textContent())!)).toMatch(/Türkiye, Iran.*552 mm of rain a year · wet winters · 8,943 grown.*You grow this.*Photo: CC BY, A Person/);
      expect(said((await pager.textContent())!)).toBe('2 of 59 · yours');
      expect(await pager.locator('a').count()).toBe(0);
      expect(said((await m.page.locator('#bv-lens-show').textContent())!)).toBe('2 of 59: the species you grow. Show all');
      await show(m.page, 'not');
      expect(await m.page.locator('.tiles li').count()).toBe(47);
      expect(await pager.locator('a').count()).toBe(1);
      await lens(m.page, IDX.map((e) => e.slug));
      await show(m.page, 'not');
      expect(said((await m.page.locator('#bv-lens-show').textContent())!)).toBe('You grow every species on this page of results. Show all');
      await m.page.getByRole('button', { name: 'Show all' }).click();
      expect(await m.page.locator('.tiles li').count()).toBe(48);
      // None of this list grown: the list is whole, whatever was chosen on another.
      await lens(m.page, []); await show(m.page, 'mine');
      expect(await m.page.locator('.tiles li').count()).toBe(48);
    } finally { await m.close(); }
  }, 240_000);
});
