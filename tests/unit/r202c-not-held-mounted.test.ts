/**
 * r202c, round 319 (the coordinator's (B) of 18 December): the words r202b held as served until the fixture index came to
 * hold the night, the care groups and the life forms, now held mounted. The fixture without them
 * (helpers/index-of-before.ts), through each page's own loader, drawn by its own component in Chromium:
 *
 * 1. The rail says the coldest month's night, the care group and Kew's life form are not held by this index, with no
 *    tick, and offers no order by the night.
 * 2. /group says this index counts no group, with the eight listed; a group's page says so and lists no species.
 * 3. An address asking for the three is the whole view: no pill, and the list says "not in this index" for the night.
 *
 * What these do not hold, the loaders passing a missing column through, is r202a's. r202b holds them at work, served.
 */
import { describe, it, expect, afterAll } from 'vitest';
import { mount, stopMounting } from './helpers/mount';
import { fixtureWithout, platform, noStatic, eventFor } from './helpers/index-of-before';
import { browseView } from '$lib/browse/load.server';
import { load as groupsLoad } from '../../src/routes/group/+page.server';
import { load as groupLoad } from '../../src/routes/group/[slug]/+page.server';

const NOT_HELD = 'Not in this build of the index. Each species page gives its own.';
const before = () => fixtureWithout(['night', 'group', 'life']);
const viewAt = async (q: string) => (await browseView(before(), platform, noStatic, new URL(`https://cultifolio.com/browse${q}`))).view;

describe('r202c: an index without the night, the care groups and the life forms, mounted', () => {
  afterAll(() => stopMounting(), 60_000);
  it('1. the new three said as not held, and no order by the night', async () => {
    const m = await mount('src/lib/browse/BrowseView.svelte', { view: await viewAt('') });
    try {
      for (const [key, head] of [['night', "Habitat's coldest month, mean night"], ['group', 'Plant group'], ['life', "Kew's life form"]]) {
        const box = m.page.locator(`#bv-filter-${key}`);
        expect((await box.locator('h3').textContent())!.trim()).toBe(head);
        expect(await box.textContent()).toContain(NOT_HELD);
        expect(await box.locator('input').count()).toBe(0);
      }
      expect(await m.page.locator('.sort').textContent()).not.toContain("coldest month's nights, coldest first");
    } finally { await m.close(); }
  });
  it("2. the care groups' pages say this index holds none", async () => {
    const all = await groupsLoad(eventFor(before(), '/group'));
    let m = await mount('src/routes/group/+page.svelte', { data: all });
    try {
      expect(await m.page.locator('#groups-not-held').textContent()).toContain('This build of the index holds no plant groups');
      expect(await m.page.locator('table.fl tbody tr').count()).toBe(8);
      expect(await m.page.locator('table.fl tbody a').first().getAttribute('href')).toBe('/group/cacti-and-succulents');
    } finally { await m.close(); }
    const one = await groupLoad(eventFor(before(), '/group/carnivorous-plants', { slug: 'carnivorous-plants' }));
    m = await mount('src/routes/group/[slug]/+page.svelte', { data: one });
    try {
      expect((await m.page.locator('h1').innerText()).trim()).toBe('Carnivorous plants');
      expect(await m.page.locator('#group-not-held').isVisible()).toBe(true);
      expect(await m.page.locator('ul.tiles, table.list').count()).toBe(0);
    } finally { await m.close(); }
  });
  it('3. an address asking for the three is the whole view, and the night is not in this index', async () => {
    const whole = await viewAt('?view=list');
    const asked = await viewAt('?night=p5&group=arid&life=succulent&view=list');
    expect(asked.total).toBe(whole.total);
    const m = await mount('src/lib/browse/BrowseView.svelte', { view: asked });
    try {
      expect(await m.page.locator('.pills').count()).toBe(0);
      expect((await m.page.locator('table.list td[data-label="Coldest month\'s nights, average"]').first().innerText()).trim()).toBe('not in this index');
    } finally { await m.close(); }
  });
});
