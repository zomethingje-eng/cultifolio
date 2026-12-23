/**
 * Round 103 (docs/PLAN-103.md; the launch review's round 2): the top of a species page. The habitat in short is on a
 * desktop's first screen with its four figures, each with its source, and the records it is read from; a pending page says
 * pending there. A dotted word opens its meaning by keyboard and by touch, is described by it while open, closes on Escape,
 * and its "More" lands on its glossary entry. Every page's title describes it.
 *
 * Round 156 (the look hand-off's 50): the six are cards, each with its source in short and its working in a panel; the
 * heat card's hottest day in 100 and the cold floor's word are in their panels; a page with no climate draws no dashes.
 * Moved here.
 *
 * Round 270 (UX-5 4.3, as the reviewer's reply 7 and 8 have it): from 900 px the six stand in the left column, three by
 * two in the phone's tile, under the photograph; the name card heads the right column, beside the photograph, and "What
 * it is" follows it. So r103d 1 holds all six on every first screen it tries and "What it is" in its upper half. On f0f27277 (one column) r103d 1's new checks FAILED ("What it is" under the six).
 *
 * On f7f2867: the strip was hidden from 641 px (the glance cards begin at y 753 on cultifolio.com at 1024 × 768, 1280 × 800
 * and 1440 × 900), there were no tips, and a page without a habitat climate was titled by its name: every test FAILED.
 */
import { test, expect, type Page } from '@playwright/test';
import { openSix, closeSix } from './helpers/six';

test.use({ locale: 'en-GB', serviceWorkers: 'block' });
async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }

for (const [width, height] of [[1024, 768], [1280, 800], [1440, 900]] as const) {
  test(`r103d 1: at ${width} × ${height} the habitat in short is on the first screen, each figure with its source`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/species/copiapoa-cinerea');
    await ready(page);
    const line = page.locator('section.hline');
    await expect(line).toBeVisible();
    const b = (await line.boundingBox())!;
    // Round 270 (UX-5 4.1 point 6 and 4.3): from 900 px the six stand in the left column under the name, and "What it is"
    // leads the right column with the brief after it. On the first screen: the six's first row, label and figure, and
    // "What it is". (Rounds 114 to 269: the brief's first three lines, then the six, in one column.)
    const figs = line.locator('dl > div');
    await expect(figs).toHaveCount(6);
    const first = (await figs.first().locator('dd b').boundingBox())!;
    expect(first.y + first.height, `the first figure at ${first.y} of ${height}`).toBeLessThanOrEqual(height);
    expect((await figs.nth(2).locator('dd b').boundingBox())!.y).toBeCloseTo(first.y, 0);
    // Round 358 (Design's screen 03): the right column is the name, the comparison, the growers' card and the actions, then
    // "What it is" (rounds 270 to 357: under the name). The six stand taller, with how the page knows over them: all six on a
    // screen of 900 px, the first row whole on every one.
    { const c = (await line.locator('dl.six > .card').first().boundingBox())!; expect(c.y + c.height, 'the first row').toBeLessThanOrEqual(height); }
    if (height >= 900) { const six = (await line.locator('dl.six').boundingBox())!; expect(six.y + six.height, 'all six').toBeLessThanOrEqual(height); }
    expect((await page.locator('#set-beside').boundingBox())!.y).toBeLessThan(height * 0.6); // under what the site is, on a first visit
    const what = (await page.locator('#s-summary').boundingBox())!;
    expect(what.y).toBeGreaterThan((await page.locator('#growers-card').boundingBox())!.y);
    expect(what.x).toBeGreaterThan(b.x + b.width);
    expect((await page.locator('section.brief').boundingBox())!.y).toBeLessThan(what.y);
    // Round 358: each figure's source in short under its one sentence (rounds 144 to 357: with the cells or the spot behind it,
    // which its sheet says now), and "How we know" over the six.
    for (const [i, src] of [/^\d+ yearly lows · NASA POWER$/, /^CHELSA 1981–2010$/, /^(median across its range · )?CHELSA 1981–2010$/, /^darkest to brightest month · CHELSA$/, /^CHELSA$/, /^(median across its range · )?ETOPO$/].entries()) await expect(figs.nth(i).locator('dd i.src')).toHaveText(src);
    await expect(line.locator('#how-we-know')).toContainText(/How we know\. [\d,]+ (wild )?records?/);
    await expect(line.locator('.hrec')).toHaveText(/Fog, dew and shade are not measured\.[^]* How this is worked out · The record$/);
  });
}

test('r103d 2: a pending page says pending in the strip, not none (rule 2) @phone', async ({ page }) => {
  await page.goto('/species/welwitschia-mirabilis');
  await ready(page);
  await expect(page.locator('#hline-state')).toHaveText('Habitat climate pending. It has not been derived yet. This is not a refusal.'); // round 268's words: two sentences
  // Round 160: no cards and no dash for a figure; the band says the six are not shown.
  await expect(page.locator('section.hline dl')).toHaveCount(0);
  await expect(page.locator('section.hline')).toContainText('The six habitat figures are not shown for this species.');
  await expect(page.locator('.idcard .pill', { hasText: 'Climate pending' })).toHaveCount(0); // said once, in the strip
});

test('r103d 3: a dotted word opens by keyboard, is described while open, closes on Escape, and "More" lands on its entry', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  const word = page.locator('section.hline .card button.tw', { hasText: 'DLI' }); // round 156: the cold floor's word is in its panel
  await word.focus();
  await expect(word).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Enter');
  await expect(word).toHaveAttribute('aria-expanded', 'true');
  const tip = page.locator(`#${await word.getAttribute('aria-describedby')}`);
  await expect(tip).toBeVisible();
  await expect(tip).toContainText('Daily light integral');
  await page.keyboard.press('Escape');
  await expect(word).toHaveAttribute('aria-expanded', 'false');
  await expect(word).not.toHaveAttribute('aria-describedby', /./);
  // Open again with Space, and follow "More".
  await word.focus();
  await page.keyboard.press('Space');
  await page.locator('section.hline .tip a', { hasText: 'More' }).click();
  await page.waitForURL(/\/glossary#term-dli$/); // round 198: the glossary's own address
  await expect(page.locator('#term-dli dt')).toHaveText('DLI');
});

// Round 381 (Design's reply 14, 9): a phone has no hover, so a tap opens the sheet with the tip's words; the tip it opened
// here until then is a pointer's and a keyboard's (r103d 3). r381d holds the rest.
test('r103d 4: on a phone a tap opens a word\'s meaning in the sheet and a tap on the dimmed page closes it @phone', async ({ page }, info) => {
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  const word = page.locator('section.hline .card button.tw', { hasText: 'DLI' });
  await word.click();
  if (!info.project.name.startsWith('phone')) { // a desktop's engine: the tip, and a press elsewhere closes it
    await expect(page.locator('section.hline .tip:not([hidden])')).toContainText('Daily light integral');
    await page.locator('h1').click();
    await expect(page.locator('section.hline .tip:not([hidden])')).toHaveCount(0);
    return;
  }
  await expect(page.locator('dialog[open] #term-sheet-words')).toContainText('Daily light integral');
  await expect(page.locator('section.hline .tip:not([hidden])')).toHaveCount(0);
  await page.mouse.click(195, 20);
  await expect(page.locator('dialog[open]')).toHaveCount(0);
});

test('r103d 5: every word of art in the cards is a tip, named and reachable by Tab', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  const words = (await page.locator('button.tw').allTextContents()).map((w) => w.trim()); // the climate note's are in a folded section
  for (const w of ['DLI', 'a typical spot in the range', 'cells', '10th–90th percentile span']) expect(words, w).toContain(w);
  { const cold = await openSix(page, 'cold'); await expect(cold.locator('button.tw', { hasText: /cold floor/i }).first()).toBeVisible(); await closeSix(page, 'cold'); } // round 358: in its sheet
  for (const b of await page.locator('button.tw').all()) expect(await b.getAttribute('tabindex')).not.toBe('-1');
});

test('r103d 6: every fixture page\'s title says what it holds, within 60 characters before the site\'s name', async ({ page }) => {
  for (const [slug, want] of [
    // Round 114 (SPECIES 18 d, the owner's call 1): a page with a hardiness zone or its daily extremes says so. Round 178
    // (the review hand-off's 69.12): "habitat" before the zone, within about 60 characters.
    ['copiapoa-cinerea', 'Copiapoa cinerea: habitat hardiness zone and climate'],
    ['welwitschia-mirabilis', 'Welwitschia mirabilis: native range and photographs'],
    ['refusia-testii', 'Refusia testii: native range'],
    ['hesperocyparis-lusitanica', 'Hesperocyparis lusitanica (Mexican cypress): native range']
  ] as const) {
    await page.goto(`/species/${slug}`);
    await ready(page);
    // Round 188 (the review hand-off's 73.6, 73.8): " · Cultifolio" only where the whole fits in 60.
    await expect(page, slug).toHaveTitle(want.length + ' · Cultifolio'.length <= 60 ? `${want} · Cultifolio` : want);
    await expect(page.locator('meta[property="og:title"]'), slug).toHaveAttribute('content', want);
    expect(want.length).toBeLessThanOrEqual(60);
  }
});
