/**
 * Round 186 (docs/REVIEW-ROUND-186.md; the review hand-off's round 71, the species page on a phone), on the fixture
 * corpus's page with a climate, Copiapoa cinerea:
 * 1. at 390 px the year's charts are boxes of their own: temperature, rain and light each at least 100 px tall, at most
 *    four ticks, one row of single-letter months, and no two of a chart's words overlap; the lowest nights' chart, where
 *    the page holds it, the same, its two annotations a key above it (71.1, 71.2);
 * 2. at 390 px "My months / Its months", the units and Chart or Table are on one line (71.3 of REVIEW);
 * 3. at 390 px a tapped card's panel has its top inside the screen; Escape closes it and the focus stays on its card (71.3);
 * 4. at 390 px the top bar of a detail page shows the site's mark beside Back, and under the six cards one line says what
 *    the site is, linking /about (71.6);
 * 5. at 820 × 1180 (an upright iPad) the name and the six cards are on the first screen (71.9);
 * 6. a species the reader grows says so on its first screen, and the button reads "Add another" (71.5).
 *
 * On ac7a199: 1 FAILED (the temperature chart 77 px tall at 390, six ticks, "JanFeb…" in 12 px words over 30 px each);
 * 2 FAILED (the controls on two lines); 3 FAILED (the panel opened below the screen; Escape did nothing); 4 FAILED (no
 * wordmark at 390; no site line); 5 FAILED (the name at y 706, the six at 914); 6 FAILED ("You grow" below the first
 * screen; "Add one to my plants").
 * On ef719d8: 3 FAILED in WebKit and phone-WebKit, 6 of 6 (Escape left the panel open: Safari does not focus a tapped
 * button, so the keydown never reached the section's handler); it is heard on the document since.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready, addPlant } from './helpers/smoke';

const PAGE = '/species/copiapoa-cinerea';
const PHONE = { width: 390, height: 844 };

/** Each chart's height in px, its tick count and whether any two of its words overlap. */
async function charts(page: Page) {
  return page.locator('#year-panel .charts > svg:not(.axis)').evaluateAll((svgs) => svgs.map((s) => {
    const r = s.getBoundingClientRect();
    const words = [...s.querySelectorAll('text')].map((t) => t.getBoundingClientRect()).filter((b) => b.width > 0);
    let overlap = false;
    for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) {
      const a = words[i], b = words[j];
      if (a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5) overlap = true;
    }
    return { h: r.height, ticks: s.querySelectorAll('line.grid').length, overlap };
  }));
}

test('r186b 1: at 390 px the year\'s charts are their own boxes, four ticks, one row of letters, no words overlapping @phone', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto(PAGE); await ready(page);
  await page.locator('#year-panel').scrollIntoViewIfNeeded();
  const cs = await charts(page);
  expect(cs.length).toBeGreaterThanOrEqual(2);
  for (const [i, c] of cs.entries()) {
    expect(c.h, `chart ${i}`).toBeGreaterThanOrEqual(100);
    expect(c.ticks, `chart ${i}`).toBeLessThanOrEqual(4);
    expect(c.overlap, `chart ${i}`).toBe(false);
  }
  expect(cs[0].h).toBeGreaterThanOrEqual(140); // temperature about 150 px
  const months = await page.locator('#year-panel svg.axis:not(.foot) text').allTextContents();
  expect(months).toEqual(['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']);
  const lows = page.locator('figure.lows');
  if (await lows.count()) {
    expect((await lows.locator('svg').boundingBox())!.height).toBeGreaterThanOrEqual(130);
    await expect(lows.locator('.lowskey')).toContainText('1 night in 100 is colder');
  }
});

test('r186b 2: at 390 px the panel\'s controls are one line @phone', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto(PAGE); await ready(page);
  const tops = await page.locator('#year-panel .ytool2 button').evaluateAll((bs) => bs.filter((b) => (b as HTMLElement).offsetParent).map((b) => Math.round(b.getBoundingClientRect().top)));
  expect(tops.length).toBeGreaterThanOrEqual(4);
  expect(new Set(tops).size).toBe(1);
});

test('r186b 3: at 390 px a tapped card\'s panel opens inside the screen; Escape closes it, the focus on its card @phone', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto(PAGE); await ready(page);
  const ground = page.locator('#six-btn-ground');
  await ground.click();
  await expect(page.locator('#six-ground')).toHaveJSProperty('open', true);
  await expect.poll(() => page.locator('#six-ground').evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; })).toBe(true);
  await expect(page.locator('#six-ground')).not.toContainText('Soil'); // round 252: the soil is not planned, and not said (round 186 to 251: "Soil pH and texture: not in the reference yet.")
  await page.keyboard.press('Escape');
  await expect(page.locator('#six-ground')).toHaveJSProperty('open', false);
  await expect(ground).toBeFocused();
});

test('r186b 4: at 390 px a detail page shows the site\'s mark beside Back, and one line says what the site is @phone', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto(PAGE); await ready(page);
  const mark = page.locator('#topbar a.wordmark');
  await expect(mark).toBeVisible();
  await expect(mark).toHaveAccessibleName('Cultifolio');
  await expect(page.locator('#topbar a[aria-label="Back"]')).toBeVisible();
  const line = page.locator('#site-line');
  await expect(line).toBeVisible();
  await expect(line).toHaveText('Cultifolio is a free plant reference. Every figure names its source, and your own plants stay on your device unless you turn on sync.');
  await expect(line.locator('a')).toHaveAttribute('href', '/about');
});

test('r186b 5: at 820 × 1180 the name and the six cards are on the first screen', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto(PAGE); await ready(page);
  const bottom = (sel: string) => page.locator(sel).first().evaluate((e) => e.getBoundingClientRect().bottom);
  expect(await bottom('h1.sci')).toBeLessThan(1180);
  expect(await bottom('dl.six')).toBeLessThan(1180);
  // the photograph's column, loaded or not: the tests cannot reach img.cultifolio.com, so the box may hold its placeholder
  const w = await page.locator('.hero.photo').first().evaluate((e) => e.getBoundingClientRect().width);
  expect(w).toBeLessThanOrEqual(321);
});

test('r186b 6: a species the reader grows says so on its first screen, and the button reads "Add another" @phone', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto(PAGE); await ready(page);
  await expect(page.locator('#you-grow')).toHaveCount(0);
  await page.getByRole('link', { name: 'Add one to my plants' }).click();
  await expect(page.locator('#species-name')).toHaveValue('Copiapoa cinerea');
  await addPlant(page);
  await page.goto(PAGE); await ready(page);
  const grow = page.locator('.spcrumb #you-grow');
  await expect(grow).toContainText(/^You grow 1 · \d{4}-\d{4} ›$/);
  expect(await grow.evaluate((e) => e.getBoundingClientRect().bottom)).toBeLessThan(844);
  await expect(page.locator('.lead .acts .btn.pri')).toHaveText('Add another');
});
