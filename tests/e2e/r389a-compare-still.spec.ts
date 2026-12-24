/**
 * r389a (round 389): three plants compared stay inside the window. The columns scroll in their own box; the page does not.
 * On 790aeb23 FAILED at 320 px, the first width asked: the third plant's hidden words, placed absolutely in a box that was not their
 * own, stood outside it, and a 390 px phone's page slid 74 px aside (the owner's question on zoom, 24 December 2026).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test('r389a: three plants side by side: the page never slides sideways, from a small phone to a zoomed desktop', async ({ page }) => {
  await page.goto('/compare?s=copiapoa-humilis,welwitschia-mirabilis,copiapoa-cinerea'); await ready(page);
  await expect(page.locator('.cmp .head .nm')).toHaveCount(3);
  // The third column holds the link whose hidden words stood outside: a species with no climate has none, and shows no fault.
  await expect(page.locator('.yearrow .cell').nth(2).locator('a.hit .visually-hidden')).toHaveCount(1);
  for (const width of [320, 390, 427, 500, 640, 700, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const x = await page.evaluate(() => { window.scrollTo(300, 0); const at = window.scrollX; window.scrollTo(0, 0); return at; });
    expect(x, `${width} px`).toBe(0);
  }
  // The columns still scroll, in their own box.
  await page.setViewportSize({ width: 390, height: 800 });
  expect(await page.locator('.cmp').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeGreaterThan(40);
});
