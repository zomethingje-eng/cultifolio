/**
 * Round 433 (docs/REVIEW-ROUND-433.md; an outside review), on the pages as served, on a phone:
 *
 * 1. A tile gives its two cold figures in one line at 390 px, "climate known" stands on none that has its figures, what the first is stands
 *    once over the list, and nothing is cut or wider than the page at 320 px.
 * 2. "Yours" on a genus says how many of how many under its tiles, and links to no page (a list of two pages: r433a 3).
 * 3. /changes gives the newest rounds a line each; its link opens the round in its month; every month is closed on arrival.
 *
 * On b2741a37: 1 FAILED (nothing over the list says what the first figure is), 2 FAILED ("1–2 of 2" under one tile), 3 FAILED (no such list).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';
import { inject } from './helpers/inject';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });

test('r433e 1: one line of cold on a phone\'s tile @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/browse?climate=1'); await ready(page);
  const cold = page.locator('.tiles li .meta.cold');
  await expect(cold.first()).toBeVisible();
  await expect(page.locator('#bv-first')).toHaveText("First figure: the average of the coldest month's nights.");
  await expect(page.locator('.tiles')).not.toContainText('climate known');
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const lines = await cold.evaluateAll((xs) => xs.filter((x) => !/reads warm|from \d/.test(x.textContent ?? '')).map((x) => Math.round(x.getBoundingClientRect().height / parseFloat(getComputedStyle(x).lineHeight))));
  expect(lines.length).toBeGreaterThan(0);
  expect(new Set(lines)).toEqual(new Set([1]));
  await page.setViewportSize({ width: 320, height: 700 });
  expect(await cold.evaluateAll((xs) => xs.filter((x) => x.scrollWidth > x.clientWidth + 1).length)).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('r433e 2: Yours is every one of yours, with no way to an empty page @phone', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await inject(page, [['accession', 'r433', 'acc', '2026-0433'], ['accession', 'r433', 'taxonName', 'Copiapoa cinerea'], ['accession', 'r433', 'status', 'growing']], Date.now() - 86_400_000);
  await page.goto('/genus/copiapoa'); await ready(page);
  await page.locator('header.ehead .yours a').click();
  await expect(page.locator('ul.tiles li')).toHaveCount(1);
  await expect(page.locator('ul.tiles li')).toContainText('Copiapoa cinerea');
  await expect(page.locator('nav.pager')).toHaveText('1 of 2 · yours');
  await expect(page.locator('nav.pager a')).toHaveCount(0);
  await page.locator('#bv-lens-show').getByRole('button', { name: 'Show all' }).click();
  await expect(page.locator('ul.tiles li')).toHaveCount(2);
});

test('r433e 3: the newest rounds on /changes open in their month @phone', async ({ page }) => {
  await page.goto('/changes'); await ready(page);
  await expect(page.locator('details.month[open]')).toHaveCount(0);
  const newest = page.locator('#changes-newest + ul li');
  await expect(newest).toHaveCount(5);
  const a = newest.first().locator('a'), href = (await a.getAttribute('href'))!;
  await a.click();
  await expect(page.locator(`${href} h3`)).toBeInViewport();
});
