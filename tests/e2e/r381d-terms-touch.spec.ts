/**
 * Round 381 (Design's reply 14, 9): a word of art under a finger opens the sheet, a tip being a hover's idea; with a
 * pointer the tip stays, held inside the screen.
 *
 * 1. On a phone a tap opens the sheet with the tip's own words and the link to the glossary; Escape closes it and the focus
 *    is back on the word; the word says it opens a dialog.
 * 2. A word inside a figure's sheet opens the sheet over it, and closing it leaves the figure's open.
 * 3. "More in the glossary" goes to the entry and the sheet goes with the page.
 * 4. With a pointer, at 320 to 1,280 px, every word's tip on the page is inside the screen; Enter still opens it.
 * 5. A desktop's touch screen: a finger's press opens the sheet, a mouse's the tip.
 *
 * On f5dfdb10 (reasoned from the code there, not run): 1, 2, 3 and 5 FAILED (the tip opened, and no sheet); 4 FAILED (a tip ran past the screen's right edge).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { openSix } from './helpers/six';

test.use({ serviceWorkers: 'block' });
const PAGE = '/species/copiapoa-cinerea';
const words = (p: Page) => p.locator('#term-sheet-words');
const dli = (p: Page) => p.locator('section.hline .card button.tw', { hasText: 'DLI' });

test('r381d 1: a tap opens the sheet with the tip\'s words @phone-only', async ({ page }) => {
  await page.goto(PAGE); await ready(page);
  await expect(dli(page)).toHaveAttribute('aria-haspopup', 'dialog');
  await dli(page).tap();
  await expect(words(page)).toBeVisible();
  await expect(words(page)).toContainText('Daily light integral');
  await expect(page.getByRole('dialog', { name: 'DLI' })).toBeVisible();
  await expect(page.locator('.tip:not([hidden])')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(dli(page)).toBeFocused();
  await dli(page).tap(); // and again
  await expect(words(page)).toBeVisible();
});

test('r381d 2: a word in a figure\'s sheet opens over it @phone-only', async ({ page }) => {
  await page.goto(PAGE); await ready(page);
  const cold = await openSix(page, 'cold');
  await cold.locator('button.tw', { hasText: /cold floor/i }).first().tap();
  await expect(words(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(words(page)).toHaveCount(0);
  await expect(cold).toBeVisible();
});

test('r381d 3: "More in the glossary" goes to the entry, without the sheet @phone-only', async ({ page }) => {
  await page.goto(PAGE); await ready(page);
  await dli(page).tap();
  await page.locator('dialog[open] a', { hasText: 'More in the glossary' }).tap();
  await page.waitForURL(/\/glossary#term-dli$/);
  await expect(page.locator('#term-dli dt')).toHaveText('DLI');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
});

test('r381d 4: with a pointer every tip is inside the screen at any width', async ({ page }) => {
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(PAGE); await ready(page);
    const n = await page.locator('button.tw:visible').count();
    expect(n).toBeGreaterThan(3);
    for (let i = 0; i < n; i++) {
      const w = page.locator('button.tw:visible').nth(i);
      await w.focus(); await page.keyboard.press('Enter');
      const tip = page.locator('.tip:not([hidden])');
      await expect(tip).toHaveCount(1);
      const b = (await tip.boundingBox())!;
      expect(b.x, `${width} px, word ${i + 1}: left`).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width, `${width} px, word ${i + 1}: right`).toBeLessThanOrEqual(width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width} px, word ${i + 1}: the page's width`).toBeLessThanOrEqual(width);
      await page.keyboard.press('Escape');
      await expect(tip).toHaveCount(0);
    }
  }
});

// A finger's press sent as the browser sends it: `hasTouch` would make the whole machine one that cannot hover, a tablet.
test('r381d 5: a laptop\'s touch screen: a finger opens the sheet, a mouse the tip', async ({ page }) => {
  await page.goto(PAGE); await ready(page);
  await dli(page).evaluate((b: HTMLElement) => { b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' })); b.click(); });
  await expect(words(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(words(page)).toHaveCount(0);
  await dli(page).click();
  await expect(page.locator('section.hline .tip:not([hidden])')).toContainText('Daily light integral');
  await expect(words(page)).toHaveCount(0);
});
