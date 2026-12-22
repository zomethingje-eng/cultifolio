/**
 * r371b (round 371; Design's reply 7): the front page's plant card and its photograph, on the test corpus.
 * 1. On a phone the photograph runs the card's full width at 3:2, at its top, its credit next, then the heading; the photograph, the name,
 *    the sentence and the chart fit one screen. 2. On a wide screen it is 200 px at 3:2 beside the name, and the whole card stands on
 *    the first screen at 1,280 by 800. 3. A photograph that does not load keeps its room and says so, and nothing moves.
 * On 4862fb8f: every test FAILED (a square of 64 or 84 px; the credit at the foot).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';
import { servePhotos } from './r62w-shapes';

const at = (page: import('@playwright/test').Page) => page.evaluate(() => Object.fromEntries([['card', '#front-today'], ['ph', '#front-today a.ph'], ['cred', '#front-today .cred'], ['kick', '#front-today .kick'], ['h2', '#front-today h2'], ['chart', '#front-today .yc svg']].map(([k, s]) => { const r = document.querySelector(s)!.getBoundingClientRect(); return [k, { x: r.x, y: r.y + scrollY, w: r.width, h: r.height, b: r.bottom + scrollY }]; })) as Record<'card' | 'ph' | 'cred' | 'kick' | 'h2' | 'chart', { x: number; y: number; w: number; h: number; b: number }>);

test('r371b 1: on a phone, across the card\'s top @phone-only', async ({ page }) => {
  await servePhotos(page);
  await page.goto('/'); await ready(page);
  const b = await at(page);
  expect(Math.abs(b.ph.w - (b.card.w - 2))).toBeLessThan(1);
  expect(Math.abs(b.ph.w / b.ph.h - 1.5)).toBeLessThan(0.02);
  expect(b.ph.y - b.card.y).toBeLessThan(2);
  expect(b.cred.y).toBeGreaterThanOrEqual(b.ph.b);
  expect(b.kick.y).toBeGreaterThanOrEqual(b.cred.b);
  expect(b.h2.y).toBeGreaterThan(b.kick.y);
  expect(b.chart.b - b.card.y).toBeLessThanOrEqual(page.viewportSize()!.height);
});

test('r371b 2: on a wide screen, beside the name, the whole card on the first screen', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await servePhotos(page);
  await page.goto('/'); await ready(page);
  const b = await at(page);
  expect(Math.round(b.ph.w)).toBe(200);
  expect(Math.abs(b.ph.w / b.ph.h - 1.5)).toBeLessThan(0.02);
  expect(b.h2.x).toBeGreaterThanOrEqual(b.ph.x + b.ph.w);
  expect(b.cred.y).toBeGreaterThanOrEqual(b.ph.b);
  expect(b.cred.x + b.cred.w).toBeLessThanOrEqual(b.h2.x);
  expect(b.card.b).toBeLessThanOrEqual(800);
});

test('r371b 3: a photograph that does not load keeps its room and says so @phone', async ({ page }) => {
  // One page that only refuses (WebKit keeps what a page drew or failed); r271b 7 holds the room to the drawn photograph's.
  await page.route(/^https:\/\/(img\.cultifolio\.com|inaturalist-open-data\.s3\.amazonaws\.com)\//, (r) => r.abort('connectionrefused'));
  await page.goto('/'); await ready(page);
  await expect(page.locator('#front-today a.ph')).toContainText('photograph did not load');
  await expect(page.locator('#front-today .cred')).toBeHidden();
  const b = await at(page);
  expect(Math.abs(b.ph.w / b.ph.h - 1.5)).toBeLessThan(0.02);
  expect(b.kick.y).toBeGreaterThan(0);
});
