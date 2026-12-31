/**
 * Round 455 (docs/REVIEW-ROUND-455.md; the owner, 31 December 2026), in the browser. Proves, at 1280 px:
 *
 * 1. A box ticked at the foot of the filters: the box stays before the reader, and the count, with what the tick gave, is in the
 *    window under the top bar, in tiles and in the list.
 * 2. In the wide list the column heads stand under the count, not behind it, and over the rows.
 *
 * On 0f03ea2f: 1 and 2 FAILED (the count was above the window).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block', viewport: { width: 1280, height: 600 } });
const at = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => { const r = e.getBoundingClientRect(), x = document.elementFromPoint(r.x + 8, r.y + r.height / 2); return { top: Math.round(r.top), bottom: Math.round(r.bottom), seen: !!x && (e.contains(x) || x.contains(e)) }; });

test('r455b 1: the count is in view where the box is ticked', async ({ page }) => {
  for (const view of ['tiles', 'list']) {
    await page.goto(`/browse${view === 'list' ? '?view=list' : ''}`); await ready(page);
    const value = await page.locator('#bv-rail input[type=checkbox][name=g]').last().getAttribute('value');
    const box = page.locator(`#bv-rail input[type=checkbox][name=g][value="${value}"]`); // by its value: the list is in another order after a tick
    await box.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    const before = await page.locator('.head .num').innerText();
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(300);
    const gives = (await box.locator('xpath=ancestor::label').locator('.n').innerText()).trim();
    await box.evaluate((e) => (e as HTMLElement).focus({ preventScroll: true }));
    await page.keyboard.press('Space');
    await expect(page.locator('.head .num')).toHaveText(gives);
    expect(gives).not.toBe(before);
    const bar = await at(page, '#topbar'), n = await at(page, '.head .count');
    expect(n.seen).toBe(true);
    expect(n.top).toBeGreaterThanOrEqual(bar.bottom);
    expect(n.top).toBeLessThan(bar.bottom + 30);
    // The filters above it can be fewer now, so the page's height is not what it was: the box is still before the reader.
    await expect(box).toBeInViewport();
    await expect(box).toBeFocused();
  }
});

test('r455b 2: the wide list\'s column heads stand under the count', async ({ page }) => {
  await page.goto('/browse?view=list'); await ready(page);
  await page.locator('table.list tbody tr').last().evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 200));
  const head = await at(page, '.main .head'), th = await at(page, 'table.list thead th');
  expect(head.seen && th.seen).toBe(true);
  expect(th.top).toBeGreaterThanOrEqual(head.bottom - 1);
  expect(th.top).toBeLessThanOrEqual(head.bottom + 1);
});
