/**
 * Round 332, item 4 of its list (found by its probe 3, 18 December): on a plant's page at 1280 px, once the collection
 * opened, the back arrow and the crumb crowded the bar and Sync and Add shrank (Add from 59 px to 41 px, its words cut),
 * so Add moved 18 px. They now keep their width (flex: none), as More does.
 *
 * 1. At 1280 px, Add's box on a plant's page with the collection open is as wide as on My plants, and its words are whole;
 *    Sync's too. Failed on the base: Add 41 px against 59.
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';

const acc = (id: string, f: Record<string, unknown>): Row[] => Object.entries(f).map(([k, v]) => ['accession', id, k, v] as Row);
const FIXTURE: Row[] = [
  ['location', 'ws', 'name', 'Kitchen sill'], ['location', 'ws', 'type', 'windowsill'],
  ...acc('p1', { acc: '2026-0001', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', locationId: 'ws', acquired: '2026-12-01' })
];

const bar = (page: Page) => page.evaluate(() => {
  const one = (sel: string) => { const e = document.querySelector<HTMLElement>(sel); if (!e || getComputedStyle(e).display === 'none') return null; const r = e.getBoundingClientRect(); return { w: Math.round(r.width), whole: e.scrollWidth <= e.clientWidth + 1 }; };
  return { add: one('#topbar a.addbtn'), sync: one('#topbar a.iconbtn.sync') };
});

test('r332e 1: at 1280 px a plant page\'s bar keeps Add and Sync whole and as wide as on My plants', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, FIXTURE, Date.now() - 86_400_000, 'r332eaaaaaaaa01');
  await page.goto('/plants'); await ready(page);
  await page.locator('a.accrow').first().waitFor({ timeout: 20_000 });
  const home = await bar(page);
  expect(home.add).not.toBeNull();
  await page.goto('/plants/p1'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await expect(page.locator('#topbar nav.crumb')).toBeVisible();
  const plant = await bar(page);
  expect(plant.add, 'Add on a plant page').toEqual(home.add);
  expect(plant.add!.whole).toBe(true);
  if (plant.sync) expect(plant.sync.whole, 'Sync on a plant page').toBe(true);
});
