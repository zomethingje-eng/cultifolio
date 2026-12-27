/**
 * Round 426, what only a browser shows of the species page's mends (the words are r426b's):
 *
 * 1. the lead photograph's link, reached by the keyboard, has a ring, drawn inside the box that cuts off what leaves it;
 * 2. the genus of one species is named in the trail with no link, and a genus of two keeps its own;
 * 3. on a phone, the quotation's link stands on the sentence's last line and opens "What it is", as before.
 *
 * On ba8b8312 (round 425), reasoned from its page and not run: 1 FAILED (the ring was drawn outside the box, 2 px off, and cut away); 2 FAILED (Welwitschia
 * linked to /genus/welwitschia, which moves straight back). 3 passed: it holds what the new words could have moved.
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test('r426c 1: the lead photograph\'s link shows where the keyboard is', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  const link = page.locator('.hero.photo .phlink');
  await expect(link).toHaveCount(1);
  await page.locator('.phbox').scrollIntoViewIfNeeded();
  await page.keyboard.press('Tab'); // the last input is the keyboard's, so a focus shows
  await link.focus();
  const ring = await link.evaluate((a) => {
    const s = getComputedStyle(a), box = a.closest('.phbox')!.getBoundingClientRect(), r = a.getBoundingClientRect(), out = parseFloat(s.outlineOffset) + parseFloat(s.outlineWidth);
    return { visible: a.matches(':focus-visible'), style: s.outlineStyle, width: parseFloat(s.outlineWidth), inside: r.left - out >= box.left - 0.5 && r.right + out <= box.right + 0.5 && r.top - out >= box.top - 0.5 && r.bottom + out <= box.bottom + 0.5 };
  });
  expect(ring).toEqual({ visible: true, style: 'solid', width: 3, inside: true });
});

test('r426c 2: a genus of one species is named, not linked', async ({ page }) => {
  await page.goto('/species/welwitschia-mirabilis');
  await ready(page);
  const trail = page.locator('.spcrumb .trail');
  await expect(trail).toContainText('Welwitschia');
  await expect(trail.locator('a[href^="/genus/"]')).toHaveCount(0);
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  await expect(trail.locator('a[href="/genus/copiapoa"]')).toHaveCount(1);
});

test('r426c 3: the quotation\'s link on a phone @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  const q = page.locator('#first-quote');
  await expect(q).toBeVisible();
  const at = await q.evaluate((e) => { const b = e.getBoundingClientRect(), s = e.querySelector('.pqsrc')!.getBoundingClientRect(); return { end: Math.abs(b.bottom - s.bottom) <= 1, within: s.right <= innerWidth && s.left >= b.left }; });
  expect(at).toEqual({ end: true, within: true });
  await q.getByRole('link').click();
  await expect(page.locator('#s-summary')).toBeInViewport();
});
