/**
 * r264e: the line above the search box's results (round 264; the owner's answer of 14 December 2026: no reorder, one
 * line). When the answer names a species grown many times more than the first result, the box draws one row "Most grown
 * under this name: …" with its count in the site's words, linking that species; the results' order is not changed, and
 * Enter opens the first result, never the line unless it is picked. The answer is the server's (/api/search's
 * x-search-most, the line's words put together by the server); the test adds it to a real answer, so it holds whatever the fixture corpus counts.
 *
 * On cc1a540e: the box drew no such row (1 FAILED); Enter opened the first result (2 passed then, and must still).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { mostLineOf } from '../../src/lib/core/grown-line';

const box = (p: Page) => p.locator('main .frontsearch input');
const rows = (p: Page) => p.locator('main .frontsearch [role=option]');
const MOST = { slug: 'epipremnum-aureum', name: 'Epipremnum aureum', common: "Devil's ivy", grown: 25705 };

async function typed(page: Page) {
  await page.route('**/api/search?**', async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, headers: { ...res.headers(), 'x-search-most': encodeURIComponent(JSON.stringify(mostLineOf(MOST))) } });
  });
  await page.goto('/'); await ready(page);
  await box(page).fill('copiapoa');
  await expect(rows(page).filter({ hasText: 'Most grown under this name' })).toHaveCount(1);
}

test('r264e 1: the line is drawn with the species, its count in the site\'s words, and its link', async ({ page }) => {
  await typed(page);
  const line = rows(page).filter({ hasText: 'Most grown under this name' });
  await expect(line).toContainText('Epipremnum aureum');
  await expect(line).toContainText('25,705 observations in cultivation on iNaturalist');
  await expect(line).not.toContainText(/grower/i);
  await expect(line).toHaveAttribute('href', '/species/epipremnum-aureum');
});

test('r264e 2: Enter opens the first result, not the line', async ({ page }) => {
  await typed(page);
  await box(page).press('Enter');
  await page.waitForURL((u) => u.pathname !== '/');
  expect(new URL(page.url()).pathname).not.toBe('/species/epipremnum-aureum');
  expect(new URL(page.url()).pathname).toMatch(/copiapoa/);
});
