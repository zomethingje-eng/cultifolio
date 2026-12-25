/**
 * Round 407 (docs/REVIEW-ROUND-407.md; Design's reply 22, its fifth item), in the browser, on a phone. Proves:
 *
 * 1. The bottom bar stays where it is while a page is scrolled down, on a species page, a list and an about page, and the
 *    page's last line can be scrolled clear of it.
 * 2. The Compare pill stands above it the whole way down, and the filters' sheet over it.
 *
 * On a0e3518d, read from its code and not run there: 1 and 2 fail (the bar left on the way down, and the pill followed it).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });
type Box = { top: number; bottom: number };
const box = (page: Page, sel: string) => page.locator(sel).evaluate((e) => { const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom) }; });
/** Down the page in four steps, as a thumb goes: every place the element stood in, a frame at a time, for 300 ms after each step (the bar took 220 ms to leave). */
const down = (page: Page, sel: string) => page.evaluate(async (sel) => {
  const seen = new Map<string, Box>();
  for (let i = 0; i < 4; i++) {
    scrollBy(0, 300);
    for (const from = performance.now(); performance.now() - from < 300; ) {
      await new Promise((r) => requestAnimationFrame(r));
      const r = document.querySelector(sel)!.getBoundingClientRect(), b = { top: Math.round(r.top), bottom: Math.round(r.bottom) };
      seen.set(JSON.stringify(b), b);
    }
  }
  return { seen: [...seen.values()], y: Math.round(scrollY) };
}, sel);

for (const path of ['/species/copiapoa-cinerea', '/browse?by=genus', '/about/how']) {
  test(`r407d 1: ${path}: the bar stays in sight on the way down, and the page's end is clear of it @phone-only`, async ({ page }) => {
    await page.goto(path); await ready(page);
    const h = page.viewportSize()!.height, first = await box(page, '#tabbar');
    expect(first.bottom).toBe(h);
    const went = await down(page, '#tabbar');
    expect(went.y).toBeGreaterThan(300);
    expect(went.seen).toEqual([first]);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(async () => (await box(page, 'footer.credits p:last-child')).bottom).toBeLessThanOrEqual(first.top);
  });
}

test('r407d 2: the Compare pill stands over the bar on the way down; the filters open over both @phone-only', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await page.getByRole('button', { name: /^Compare/ }).first().click();
  await expect(page.locator('.cmppill')).toBeVisible();
  const bar = await box(page, '#tabbar');
  const pill = await down(page, '.cmppill');
  expect(pill.seen).toHaveLength(1);
  expect(pill.seen[0].bottom).toBeLessThanOrEqual(bar.top);
  await page.goto('/browse'); await ready(page);
  await page.evaluate(() => window.scrollBy(0, 200));
  await page.locator('.phonebar .filters').click();
  const show = page.locator('#bv-show');
  await expect(show).toBeVisible();
  expect(await show.evaluate((e) => { const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }), 'the sheet\'s own button is under nothing').toBe(true);
});
