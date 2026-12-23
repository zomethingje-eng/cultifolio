/**
 * r369b (round 369; Design's hand-off of 22 December 2026, stage 7). Proves:
 * 1. on a phone, with the list scrolled, Filters opens a sheet from the foot and the list has not moved; a choice's count is
 *    what the button then says; "Show" closes it, focus back on Filters, the list still there; on a desktop no sheet;
 * 2. Compare leads with the five figures, in the species page's names; every other row follows; at 390 px two plants' five
 *    are within one screen, and the photographs are small.
 * On 09db0824: 1 FAILED (the rail opened in the page, above the list); 2 FAILED (the cold floor's row led).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });
const FIVE = ['Average coldest night of the year', 'Lowest night on record', 'Typical daily high in the warmest month', 'Rain in an average year', 'Daily light under open sky, darkest to brightest month'];

test('r369b 1: the filters are a sheet on a phone and leave the list where it was', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 560 });
  await page.goto('/browse?view=list'); await ready(page);
  const row = page.locator('table.list tbody tr').last();
  await row.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  const y = () => row.evaluate((e) => Math.round(e.getBoundingClientRect().top));
  const before = await y();
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(100); // the list is scrolled
  // A plain press: locator.click() first scrolls the pinned bar's button clear of the page's scroll padding, 5 px of its own.
  const press = async () => { const b = (await page.locator('.phonebar .filters').boundingBox())!; await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
  await press();
  const sheet = page.locator('dialog.sheet[open]');
  await expect(sheet.locator('h2').first()).toHaveText('Filters');
  expect(await y()).toBe(before);
  await expect(page.locator('#bv-show')).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  expect(await y()).toBe(before);
  // The dialog is shut at once and its close event comes a moment after; a press between the two would only shut it again.
  await expect(page.locator('.phonebar .filters')).toHaveAttribute('aria-expanded', 'false');
  await press();
  const label = sheet.locator('#bv-rail .choices label').filter({ has: page.locator('input[name=f], input[name=g]') }).first();
  const n = (await label.locator('.n').innerText()).trim();
  await label.click();
  await expect(page.locator('#bv-show')).toHaveText(`Show ${n} species`);
  await page.locator('#bv-show').click();
  await expect(sheet).toHaveCount(0);
  await expect(page.locator('.phonebar .filters')).toBeFocused();
  await expect(page.locator('.head .num')).toHaveText(n);
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(page.locator('#bv-rail')).toBeVisible();
  await expect(page.locator('dialog.sheet[open]')).toHaveCount(0);
});

test('r369b 2: Compare leads with the five figures, two plants\' within one screen of a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/compare?s=copiapoa-cinerea,copiapoa-humilis'); await ready(page);
  const labs = page.locator('.cmp > .row:not(.head) > .rowlab');
  expect(await labs.locator('.rl').allInnerTexts()).toEqual(FIVE);
  for (let i = 0; i < 5; i++) await expect(labs.nth(i).locator('.rl')).toHaveCount(1); // they lead
  expect(await labs.count()).toBeGreaterThan(6); // the cold floor, the year and the cards follow
  // Round 370 (Design's reply 6): whole above the tab bar, the page not scrolled.
  const foot = await page.evaluate(() => Math.max(...[...document.querySelectorAll('.cmp > .pairrow')].map((e) => e.getBoundingClientRect().bottom)) + scrollY);
  expect(foot).toBeLessThanOrEqual(844 - 57);
  expect((await page.locator('.head .hero').first().boundingBox())!.width).toBeLessThan(60);
  await expect(page.locator('.cmpfoot .creds a').first()).toBeVisible(); // a photograph's credit stays, under the table
});
