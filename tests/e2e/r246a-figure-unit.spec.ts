/**
 * r246a: a figure and its unit on one line (round 246; the second review's WebKit and Firefox pass, 5). On a 320 px
 * phone, every figure followed by °C, °F, mm or in in a species page's running text sits on the same line as its unit:
 * the last digit's box and the unit's first character's box share a line.
 *
 * On 69db56a3: FAILED (at 320 px a figure ended a line with its "°C" on the next, in the page's sentences).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test('r246a 1: at 320 px no figure is split from its unit in a species page\'s sentences @phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const found = await page.evaluate(() => {
    const re = /\d(?:[\s\u00a0](?:°C|°F|mm)|\u00a0in\b)/g; // the inch only as the code writes it ("6 in cultivation" is the word)
    const split: string[] = [];
    let seen = 0;
    const walk = document.createTreeWalker(document.querySelector('main')!, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const t = n.textContent ?? '';
      const el = n.parentElement;
      if (!el || !el.getClientRects().length || getComputedStyle(el).visibility === 'hidden') continue;
      for (const m of t.matchAll(re)) {
        const at = m.index!;
        const box = (i: number) => { const r = document.createRange(); r.setStart(n!, i); r.setEnd(n!, i + 1); return r.getClientRects()[0]; };
        const a = box(at), b = box(at + 2);
        if (!a || !b) continue;
        seen++;
        if (Math.abs(a.top - b.top) > a.height / 2) split.push(t.slice(Math.max(0, at - 20), at + 6));
      }
    }
    return { seen, split };
  });
  expect(found.seen, 'figures with a unit found in the page').toBeGreaterThan(10);
  expect(found.split).toEqual([]);
});
