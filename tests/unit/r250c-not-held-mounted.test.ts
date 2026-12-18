/**
 * r250c, round 319 (the coordinator's (B) of 18 December): the words r250b 1 held as served until the fixture index came
 * to hold the care groups and the coldest month's night, now held mounted. The fixture without them
 * (helpers/index-of-before.ts), through /views' own loader, drawn by its own component in Chromium: the views on those
 * filters say "not in this index" and count nothing (rule 2: never the wider view as if it were the one named); the others
 * are counted.
 *
 * What this does not hold, the loader passing a missing column through, is r250a's. r250b 1 holds every view counted,
 * and each count as the browse page heads it, served.
 */
import { describe, it, expect, afterAll } from 'vitest';
import { mount, stopMounting } from './helpers/mount';
import { fixtureWithout, eventFor } from './helpers/index-of-before';
import { load as viewsLoad } from '../../src/routes/views/+page.server';

describe('r250c: an index without the care groups and the night, mounted', () => {
  afterAll(() => stopMounting(), 60_000);
  it('the views on them say not in this index; the others are counted', async () => {
    const data = (await viewsLoad(eventFor(fixtureWithout(['night', 'group']), '/views'))) as { views: Array<{ n: number | null }> };
    const m = await mount('src/routes/views/+page.svelte', { data });
    try {
      const ns = await m.page.locator('#ready-views > li .n').allInnerTexts();
      expect(ns.length).toBeGreaterThanOrEqual(6);
      expect(ns.filter((n) => n.trim() === 'not in this index').length).toBe(data.views.filter((v) => v.n === null).length);
      expect(ns.some((n) => n.trim() === 'not in this index')).toBe(true);
      expect(ns.some((n) => /^\d[\d,]* species$/.test(n.trim()))).toBe(true);
    } finally { await m.close(); }
  });
});
