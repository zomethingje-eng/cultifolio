/**
 * Round 412 (docs/REVIEW-ROUND-412.md), in the browser. Proves:
 *
 * 1. Back from Settings to a species page lands where the page was left, the second and the third time too: the year
 *    panel's own figure is where it stood, to a pixel. Then the page is the reader's: a scroll after it stays.
 * 2. On a phone the search sheet's list has a lower edge, in ink: the page it lies over goes on under it.
 *
 * On 92d3cb2f: 1 FAILED (each Back landed 910 px further down: the year panel is drawn after the page is put back, and
 * the browser's scroll anchoring moved the reader by its height); 2 FAILED (no edge).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { growsIn } from './helpers/hemisphere';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });

const within = (page: Page) => page.evaluate(() => ({ y: Math.round(scrollY), year: Math.round(document.querySelector('#year-panel')!.getBoundingClientRect().top) }));

test('r412c 1: Back from Settings lands at the year, every time @phone', async ({ page, context }) => {
  await growsIn(context, 'n');
  await page.goto('/genus/copiapoa'); await ready(page);
  await page.locator('ul.tiles a[href="/species/copiapoa-cinerea"]').first().click();
  await expect(page).toHaveURL(/copiapoa-cinerea/); await ready(page);
  const section = page.locator('#s-climate');
  if (!(await section.evaluate((d) => (d as HTMLDetailsElement).open !== false))) await section.locator('> summary').click();
  await expect(page.locator('#growing-panels')).toBeAttached();
  await page.locator('#year-panel').evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 300));
  // WebKit scrolls by whole pixels: 301 there. Where it landed is what each Back is held to.
  await expect.poll(async () => Math.abs((await within(page)).year - 300)).toBeLessThanOrEqual(1);
  const left = await within(page);
  for (const n of [1, 2, 3]) {
    await page.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<a id="r412-go" href="/settings">Settings</a>'); const a = document.getElementById('r412-go')!; a.click(); a.remove(); });
    await expect(page).toHaveURL(/settings/); await ready(page);
    await page.goBack();
    await expect(page).toHaveURL(/copiapoa-cinerea/); await ready(page);
    await expect(page.locator('#growing-panels')).toBeAttached();
    await expect.poll(() => within(page), `Back ${n}`).toEqual(left);
  }
  await page.evaluate(() => window.scrollBy(0, 500));
  await expect.poll(async () => (await within(page)).y).toBe(left.y + 500);
  await expect.poll(() => page.evaluate(() => document.documentElement.style.overflowAnchor)).toBe('');
});

test('r412c 2: the search sheet\'s list ends in an edge @phone', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the sheet is a phone\'s');
  await page.goto('/genus/copiapoa'); await ready(page);
  await page.locator('#topbar a.searchicon').click();
  await page.locator('#topbar .site-search input').fill('copiapoa');
  await expect(page.locator('#topbar .opt').first()).toBeVisible();
  const edge = await page.locator('#topbar .sitesearch .list').evaluate((e) => { const s = getComputedStyle(e); return [s.borderBottomWidth, s.borderBottomStyle, s.borderBottomColor === getComputedStyle(document.body).color]; });
  expect(edge).toEqual(['1px', 'solid', true]);
});
