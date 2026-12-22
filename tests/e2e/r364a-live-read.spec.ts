/**
 * Round 364 (Design's reply 4 and the reviewer's reply 77, on the live pages). Proves:
 * 1. on a phone the species page's trail is read whole beside the Brief and Full switch, and the row keeps its height;
 * 2. the line under the six counts the species with a height; the hardiness tile says which figure each class rests on.
 * On f0cd58a1: 1 and 2 FAILED ("Dracaena › 96 of …" cut; no count for height, and "from the lowest night" for both classes).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test('r364a 1: the trail is whole at 390 and 360 px, and the row is no taller than the switch @phone', async ({ page }) => {
  for (const width of [390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/species/copiapoa-cinerea'); await ready(page);
    const r = await page.locator('.spcrumb .trail').evaluate((e) => {
      const row = e.closest('.crumbrow')!, sw = row.querySelector('.viewsw')!;
      return { cut: e.scrollWidth - e.clientWidth, down: e.scrollHeight - e.clientHeight, row: row.getBoundingClientRect().height, sw: sw.getBoundingClientRect().height, text: e.textContent };
    });
    expect(r.cut, `${width}: ${r.text}`).toBeLessThanOrEqual(0);
    expect(r.down, `${width}`).toBeLessThanOrEqual(1);
    expect(r.row, `${width}`).toBeLessThanOrEqual(r.sw + 1);
  }
});

test('r364a 2: the six say how many species have a height, and the classes which figure each rests on', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await expect(page.locator('#rhs-night')).toHaveText(/^the zone from the average, the band from (the lowest night|one night, )/);
  const line = (await page.locator('#six-bars').innerText()).replace(/\s+/g, ' ');
  expect(line).toMatch(/for height, the [\d,]+ with one on record|among the [\d,]+ species with a habitat climate here/);
});
