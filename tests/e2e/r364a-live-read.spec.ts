/**
 * Round 364 (Design's reply 4 and the reviewer's reply 77, on the live pages). Proves:
 * 1. on a phone the species page's trail is read whole beside the Brief and Full switch, and the row keeps its height;
 * 2. the hardiness tile says which figure each class rests on. (The six bars' count of heights is r361a's, a unit test: the
 *    suite's small corpus has no file of positions, so its pages draw no bars.)
 * On f0cd58a1: 1 and 2 FAILED ("Dracaena › 96 of …" cut; "from the lowest night" for both classes).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test('r364a 1: the trail is whole at 390 and 360 px, and the row is no taller than the switch @phone', async ({ page }) => {
  for (const width of [390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/species/copiapoa-cinerea'); await ready(page);
    // Round 396: a grower's report puts its chip beside the trail; GitHub's shared server had one (another file posts it),
    // and "2 species in Copiapoa" ran to a third line at 360 px. Drawn here where the server holds none.
    await page.locator('.spcrumb').evaluate((e) => {
      if (e.querySelector('.gchip')) return;
      const c = e.appendChild(document.createElement('a')); c.className = [...e.classList].filter((x) => x.startsWith('s1') || x.startsWith('svelte')).join(' ') + ' gchip'; c.href = '#s-growers';
      const s = c.appendChild(document.createElement('span')); s.textContent = '1 report';
    });
    const r = await page.locator('.spcrumb .trail').evaluate((e) => {
      const row = e.closest('.crumbrow')!, sw = row.querySelector('.viewsw')!;
      // The letters' own boxes: the links' tap areas (44 px, drawn past the line) are inside the scroll size and are not text.
      const box = e.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(e);
      const rs = [...g.getClientRects()];
      return { cut: Math.max(...rs.map((x) => x.right)) - box.right, down: Math.max(...rs.map((x) => x.bottom)) - box.bottom, row: row.getBoundingClientRect().height, sw: sw.getBoundingClientRect().height, text: e.textContent };
    });
    expect(r.cut, `${width}: ${r.text}`).toBeLessThanOrEqual(1);
    expect(r.down, `${width}`).toBeLessThanOrEqual(1);
    expect(r.row, `${width}`).toBeLessThanOrEqual(r.sw + 1);
  }
});

test('r364a 2: the classes say which figure each rests on', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await expect(page.locator('#rhs-night')).toHaveText(/^the zone from the average, the band from (the lowest night|one night, )/);
});
