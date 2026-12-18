/**
 * r200c, round 319 (the coordinator's (B) of 18 December): the words r200b held as served until the fixture index came to
 * hold the habitat figures, now held mounted. The fixture without the record low, the rain a year and the season
 * (helpers/index-of-before.ts), through the browse page's own loader (`browseView`), drawn by BrowseView in Chromium:
 *
 * 1. The rail names the three habitat filters and says of each that this build of the index does not hold it, with no
 *    tick (rule 2: not held is said, never shown as 0).
 * 2. An address asking for them is the whole view: no pill claims a filter not applied, and the list says "not in this
 *    index" in the rain and season columns.
 *
 * What these do not hold, the loader passing a missing column through, is r200a's. r200b holds the filters at work, served.
 */
import { describe, it, expect, afterAll } from 'vitest';
import { mount, stopMounting } from './helpers/mount';
import { fixtureWithout, platform, noStatic } from './helpers/index-of-before';
import { browseView } from '$lib/browse/load.server';

const NOT_HELD = 'Not in this build of the index. Each species page gives its own.';
const before = () => fixtureWithout(['low', 'rain', 'yr']);
const viewAt = async (q: string) => (await browseView(before(), platform, noStatic, new URL(`https://cultifolio.com/browse${q}`))).view;

describe('r200c: an index without the habitat figures, mounted', () => {
  afterAll(() => stopMounting(), 60_000);
  it('1. the three habitat filters, said as not held', async () => {
    const m = await mount('src/lib/browse/BrowseView.svelte', { view: await viewAt('') });
    try {
      for (const [key, head] of [['cold', "Habitat's record low"], ['rain', "Habitat's rain a year"], ['season', "Habitat's season"]]) {
        const box = m.page.locator(`#bv-filter-${key}`);
        expect((await box.locator('h3').textContent())!.trim()).toBe(head);
        expect(await box.textContent()).toContain(NOT_HELD);
        expect(await box.locator('input').count()).toBe(0);
      }
    } finally { await m.close(); }
  });
  it('2. an address asking for them is the whole view, and the list says not in this index', async () => {
    const whole = await viewAt('?view=list');
    const asked = await viewAt('?cold=m20&rain=r100&season=wet-winters&view=list');
    expect(asked.total).toBe(whole.total);
    const m = await mount('src/lib/browse/BrowseView.svelte', { view: asked });
    try {
      expect((await m.page.locator('.count').first().innerText()).trim()).toBe('5 species');
      expect(await m.page.locator('.pills').count()).toBe(0);
      expect(await m.page.locator('main, body').first().textContent()).not.toMatch(/hardy/i);
      expect((await m.page.locator('table.list td[data-label="Rain a year"]').first().innerText()).trim()).toBe('not in this index');
      expect((await m.page.locator('table.list td[data-label="Season"]').first().innerText()).trim()).toBe('not in this index');
    } finally { await m.close(); }
  });
});
