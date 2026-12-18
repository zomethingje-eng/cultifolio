/**
 * r87b, round 319 (the coordinator's (B) of 18 December): the words r87b 7 held as served until the fixture index came to
 * hold the record lows, now held mounted. The fixture without them (helpers/index-of-before.ts), through the browse
 * page's own loader (`browseView`), drawn by BrowseView in Chromium: every record low in the list says "not in this
 * index", the order line offers none, and the column's tip says this build of the index has no record lows.
 *
 * What this does not hold, the loader passing the missing column through, is r87a's and r87c's. r87b 7 holds the record
 * lows at work, served.
 */
import { describe, it, expect, afterAll } from 'vitest';
import { mount, stopMounting } from './helpers/mount';
import { fixtureWithout, platform, noStatic } from './helpers/index-of-before';
import { browseView } from '$lib/browse/load.server';

describe('r87b: an index without record lows, mounted', () => {
  afterAll(() => stopMounting(), 60_000);
  it('says so in the list and its tip, and offers no order by it', async () => {
    const { view } = await browseView(fixtureWithout(['low']), platform, noStatic, new URL('https://cultifolio.com/browse?view=list'));
    const m = await mount('src/lib/browse/BrowseView.svelte', { view });
    try {
      expect(await m.page.locator('table.list thead').textContent()).toContain('Record low');
      const cells = await m.page.locator('table.list td[data-label="Record low"]').allInnerTexts();
      expect(cells).toHaveLength(5);
      for (const t of cells) expect(t.trim()).toBe('not in this index');
      expect(await m.page.locator('.bv .sort').textContent()).not.toContain('record low');
      await m.page.getByRole('button', { name: 'About Record low' }).click();
      expect(await m.page.getByRole('note').textContent()).toContain('This build of the index has no record lows');
    } finally { await m.close(); }
  });
});
