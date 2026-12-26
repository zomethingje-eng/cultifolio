/**
 * Round 413 (Design's reply 24): a genus page's quotation on a phone and on a wide screen.
 *
 * On a phone it is three lines and "more", its credit in sight, and the press opens it; at 1,280 px it is whole, with no
 * button. With no script it is whole at every width. On 786dfb04 it stood whole on a phone, 223 px tall. FAILED.
 */
import { test, expect } from '@playwright/test';
import { NO_STATE } from './helpers/folds';
import { ready } from './helpers/smoke';

const PAGE = '/genus/copiapoa';
const lines = (e: Element) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight));

test('r413d 1: on a phone the quotation is three lines, and "more" opens it @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(PAGE); await ready(page);
  const p = page.locator('.about blockquote p'), more = page.locator('#genus-more');
  await expect(more).toBeVisible();
  await expect(more).toHaveText('more');
  await expect(page.locator('#genus-rest')).toBeHidden();
  expect(await p.evaluate(lines)).toBeLessThanOrEqual(3);
  await expect(page.locator('.about .src')).toBeVisible();
  const head = (await p.innerText()).replace(/\s*…\s*more$/, '').trim();
  await more.click();
  await expect(more).toHaveText('less');
  await expect(more).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#genus-rest')).toBeVisible();
  const whole = await p.innerText();
  expect(whole.startsWith(head)).toBe(true);
  expect(whole.charAt(head.length)).toMatch(/\s/); // cut between words
  expect(whole).not.toContain('…');
});

test('r413d 2: on a wide screen it is whole, with no button', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(PAGE); await ready(page);
  await expect(page.locator('#genus-rest')).toBeVisible();
  await expect(page.locator('#genus-more')).toBeHidden();
  await expect(page.locator('.about blockquote .dots')).toBeHidden();
});

test('r413d 3: with no script it is whole on a phone too', async ({ browser, baseURL }) => {
  const c = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 }, baseURL, storageState: NO_STATE });
  const p = await c.newPage();
  await p.goto(PAGE);
  await expect(p.locator('#genus-rest')).toBeVisible();
  await expect(p.locator('#genus-more')).toBeHidden();
  await c.close();
});
