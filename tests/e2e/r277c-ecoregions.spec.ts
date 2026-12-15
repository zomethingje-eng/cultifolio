/**
 * Round 277 (UX-4's round 112; docs/REVIEW-ROUND-277.md): the ecoregions on the species page, on the fixture page
 * Copiapoa humilis, whose climate holds a tally (31 places in the Atacama desert, one each in two others, four outside):
 * 1. "Where it grows wild" names the Atacama desert with its places, under the native range's sentence; "and 2 more"
 *    opens, in place, the two under the floor, never named; the places outside and the biomes are said; the map, its
 *    licence and the day read are given; Ecoregion and Biome are glossary words; the fold stands inside the lead's
 *    element, never in a p, so it and what follows it keep the line's style;
 * 2. the facts list's Ecoregion row reads the first name the section gives and links to it;
 * 3. a page with no tally (Copiapoa cinerea) has no row and no line;
 * 4. at 320 px, with the map's longest name in the line, nothing scrolls sideways.
 *
 * On round-276 (7c7ad194): 1, 2 and 4 FAILED (no ecoregions on the page); 3 passed, and must keep passing. On 09430165
 * (the reviewer's list of 15 December): 1 FAILED at the fold in the lead (the lead a p the parser closed before it).
 */
import { test, expect, type Page } from '@playwright/test';

async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }
const LONGEST = 'Mediterranean Acacia-Argania dry woodlands and succulent thickets';

test('r277c 1: the line in Where it grows wild', async ({ page }) => {
  await page.goto('/species/copiapoa-humilis');
  await ready(page);
  const eco = page.locator('#ecoregions');
  await expect(eco).toContainText('Its wild records fall in 3 ecoregions, counted by the 37 places (cells of the climate grid) that hold a wild record: Atacama desert (31), and 2 more.');
  await expect(eco).not.toContainText('Chilean Matorral');
  const more = eco.locator('details.ecomore');
  // The fold stands in the lead's own element, as the server drew it: a p would have been closed before it by the parser.
  await expect(eco.locator('.ecolead > details.ecomore')).toHaveCount(1);
  await expect(eco.locator('p details')).toHaveCount(0);
  await expect(more).not.toHaveAttribute('open', '');
  await more.locator('summary').click();
  await expect(more).toHaveAttribute('open', '');
  await expect(more).toContainText('2 ecoregions hold under a tenth of its places each (2 places in all).');
  await expect(eco).not.toContainText('Chilean Matorral');
  await expect(eco).toContainText("4 places fall outside the map's ecoregions.");
  await expect(eco).toContainText('Biomes: Deserts & Xeric Shrublands (32), and 1 more.');
  await expect(eco).toContainText('Ecoregions: RESOLVE Ecoregions 2017, CC BY 4.0; read 2026-12-15.');
  await expect(eco).not.toContainText(/prefers|needs|adapted/);
  // It sits in Where it grows wild, after the native range's sentence.
  await expect(page.locator('details[data-fold="s-habitat"] #ecoregions')).toHaveCount(1);
});

test("r277c 2: the facts list's row", async ({ page }) => {
  await page.goto('/species/copiapoa-humilis');
  await ready(page);
  const row = page.locator('#eco-row');
  await expect(row.locator('dt')).toHaveText('Ecoregion');
  await expect(row.locator('dd a')).toHaveText('Atacama desert and 2 more');
  await expect(row.locator('dd a')).toHaveAttribute('href', '#ecoregions');
});

test('r277c 3: no tally, no row and no line', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  await expect(page.locator('#ecoregions')).toHaveCount(0);
  await expect(page.locator('#eco-row')).toHaveCount(0);
});

test('r277c 4: at 320 px, the longest name, no sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/species/copiapoa-humilis');
  await ready(page);
  await page.evaluate((n) => {
    for (const el of document.querySelectorAll('#ecoregions .ecolead, #eco-row dd a')) {
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let t = w.nextNode(); t; t = w.nextNode()) if (t.nodeValue?.includes('Atacama desert')) t.nodeValue = t.nodeValue.replace('Atacama desert', n);
    }
  }, LONGEST);
  await expect(page.locator('#ecoregions')).toContainText(LONGEST);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(over).toBeLessThanOrEqual(0);
});
