/**
 * Round 154 (the look hand-off's 48): the type scale. No text on a species page is drawn under 12 px at either width, every
 * fold opened; a chart's words count at the size they are drawn (an SVG's text scales with its frame). The bands, the card
 * and the six measures' colours are tokens of the theme in light and in dark.
 *
 * On d4e6736: 435 pieces of text on Welwitschia's page were drawn at 10 to 12 px (the review of 1 December); on the fixture
 * page the six answers' lines were 11 px and the charts' ticks 6.6 px on a phone. FAILED.
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

for (const w of [1280, 390]) {
  test(`r154a 1: no text on a species page under 12 px at ${w}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto('/species/copiapoa-cinerea'); await ready(page);
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => ((d as HTMLDetailsElement).open = true)));
    // The charts' word size is set from their drawn width once it is measured: wait for that state.
    await page.waitForFunction(() => { const c = document.querySelector('.charts'); return !c || !/--fsu: 11px/.test(c.getAttribute('style') ?? '--fsu: 11px'); });
    const small = await page.evaluate(() => {
      const out: string[] = [];
      const walk = document.createTreeWalker(document.querySelector('main')!, NodeFilter.SHOW_TEXT);
      for (let t = walk.nextNode(); t; t = walk.nextNode()) {
        const txt = (t.textContent ?? '').trim();
        if (!txt) continue;
        const el = t.parentElement!;
        if (!el.getClientRects().length || el.closest('.vh, .sr, .sr-only, [hidden]')) continue;
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden') continue;
        let px = parseFloat(cs.fontSize);
        const svg = el.closest('svg') as SVGSVGElement | null;
        if (svg) px *= svg.getScreenCTM()?.a ?? 1;
        if (px > 0 && px < 11.95) out.push( // a size of 0 is a divider drawn as a line, its text never shown (the units switch's bar)
          `${px.toFixed(1)} px: ${el.tagName.toLowerCase()}.${String(el.getAttribute('class') ?? '').split(' ')[0]} "${txt.slice(0, 30)}"`);
      }
      return out;
    });
    expect(small).toEqual([]);
  });
}

test('r154a 2: the bands, the card and the six measures are tokens, with dark values', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const read = () => page.evaluate(() => Object.fromEntries(['--band-cool', '--band-green', '--band-warm', '--card-bg', '--m-cold', '--m-heat', '--m-rain', '--m-light', '--m-air', '--m-ground'].map((k) => [k, getComputedStyle(document.documentElement).getPropertyValue(k).trim()])));
  const light = await read();
  for (const [k, v] of Object.entries(light)) expect(v, k).toMatch(/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/);
  await page.emulateMedia({ colorScheme: 'dark' });
  const dark = await read();
  for (const k of Object.keys(light)) expect(dark[k], k).not.toBe(light[k]);
});
