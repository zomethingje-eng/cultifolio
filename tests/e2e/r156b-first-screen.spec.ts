/**
 * Round 156 (the look hand-off's 50): the species page's first screen, and round 160 (its 54) on a page without a climate.
 *
 * Proves: at 1280 × 900 the photograph's box, the name, "Habitat in brief" and the six cards are on the first screen; at
 * 390 × 844 the photograph's box, the name, the chips and the six tiles are; the photograph's box is laid out before the
 * photograph arrives; the HTML sent without script holds the brief, the six cards and each card's panel, closed; "Fog and
 * dew are not measured." is outside any fold at both widths, and "Soil pH and texture: not read yet." (since round 186, the
 * review hand-off's 71.16) in the Ground panel, off the first screen; a card opens its
 * panel, one at a time, by pointer and by keyboard, and says its state; °F chosen from the first screen's switch shows °F
 * in the brief, the cards and the year; no records chip, and no Köppen chip on a phone; no dash stands for a figure on a
 * page with no climate.
 *
 * On d4e6736: the six were a strip under the actions, below the first screen at 1280 × 900; no card had a panel; the
 * first screen had no units switch; a page with no climate drew six dashes. FAILED.
 *
 * Round 270 (UX-5 4.3, as the reviewer's reply 7 and 8 have it): from 900 px two columns; at 1280 × 900 the first screen
 * holds the photograph (260 px), the name beside it at the head of the right column, "What it is" under the name, and
 * all six under the photograph in the phone's tile (1 and 1b). On f0f27277 (one
 * column) the new 1 FAILED ("What it is" under the six); on round 270's first build, with the desktop's tile, the six's
 * second row ended at 1,120 px and 1 FAILED.
 *
 * Round 221, fixed after merge6's gate f (docs/REVIEW-ROUND-221.md): 1 again with the species on the wanted list (1b), the
 * widest the verbs under the brief get ("On your wanted list ✓" and "See the list ›"). On aa981e9 (WebKit, no retry,
 * three runs): 1 FAILED 3 of 3 and 1b 2 of 3, the six ending at 933 px of 900; 1b passed 3 of 3 in Chromium (877).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { openSix, closeSix } from './helpers/six';

test.use({ serviceWorkers: 'block' });
const PAGE = '/species/copiapoa-cinerea';
const bottomOf = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => e.getBoundingClientRect().bottom);

test('r156b 1: the first screen at 1280 × 900 holds the photograph, the name, the comparison and the six cards', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(PAGE); await ready(page);
  // Round 270 (UX-5 4.3, the reviewer's reply 7 and 8): the left column, 400 px, holds the photograph (260 px) and the six
  // three by two in the phone's tile under it; the name heads the right column, beside the photograph, and "What it is"
  // follows it (rounds 156 to 269: the brief and all six, the photograph at the name's left).
  for (const sel of ['.top > .hero', 'h1.sci', '#set-beside h2', 'dl.six']) expect(await bottomOf(page, sel), sel).toBeLessThanOrEqual(900);
  const hero = (await page.locator('.top > .hero').boundingBox())!;
  const name = (await page.locator('h1.sci').boundingBox())!;
  expect(name.x, 'the name beside the photograph').toBeGreaterThan(hero.x + hero.width);
  expect(name.y, 'the name at the photograph\'s height').toBeLessThan(hero.y + hero.height);
  expect((await page.locator('dl.six').boundingBox())!.y, 'the six under the photograph').toBeGreaterThanOrEqual(hero.y + hero.height);
  await expect(page.locator('dl.six > .card')).toHaveCount(6);
  expect(await page.locator('.top > .hero').evaluate((e) => e.getBoundingClientRect().height)).toBeGreaterThanOrEqual(260);
  await expect(page.locator('.chip-rec')).toHaveCount(0);
});

test('r156b 1b: with the species on the wanted list, the six cards are still on the first screen at 1280 × 900', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(PAGE); await ready(page);
  await page.getByRole('button', { name: 'Add to wanted' }).click();
  await expect(page.getByRole('button', { name: 'On your wanted list ✓' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('link', { name: 'See the list ›' })).toBeVisible();
  // Round 270: the verbs stand under the brief in the right column; the six, at the left, do not move with them.
  for (const sel of ['h1.sci', '#set-beside h2', 'dl.six']) expect(await bottomOf(page, sel), sel).toBeLessThanOrEqual(900);
});

test('r156b 2: the first screen at 390 × 844 holds the photograph, the name, how the page knows and the first two figures, 4 px clear of the tab bar', async ({ page }) => {
  // Round 320: the fixture's photograph never loads here; its failed hero is drawn as the loaded one (the box and its
  // credit's room), so this measures the page a reader with the photograph sees. Round 329 (reviewer reply 38): the Heat
  // card says "warmest month, daily high", the front-page pair's words, and takes two lines in every engine, so the whole
  // six clear the tab bar again in Chromium too, by 4 px or more; the hero's height is left alone. Round 320's loosening
  // (the first row alone in Chromium) is gone.
  await page.setViewportSize({ width: 390, height: 844 });
  // Round 358 (Design's screen 04): the six two across, each saying in full what it is, and what the site is over them until
  // "Got it"; so for a reader who has pressed it, the first two of the six (rounds 156 to 357: all six).
  await page.addInitScript(() => localStorage.setItem('cultifolio.stanceSeen', '1'));
  await page.goto(PAGE); await ready(page);
  const tabTop = await page.locator('#tabbar').evaluate((e) => e.getBoundingClientRect().top);
  for (const sel of ['.top > .hero', 'h1.sci', '#how-we-know']) expect(await bottomOf(page, sel), sel).toBeLessThanOrEqual(tabTop);
  // Round 379 (Design's reply 14): the quoted sentence stands over them, so of the first two cards the figure and what it is
  // clear the bar; the card's last line, its source, may stand under it.
  for (const n of [0, 1]) for (const part of ['.fig', '.what']) expect(await page.locator('dl.six > .card').nth(n).locator(part).first().evaluate((e) => e.getBoundingClientRect().bottom), `card ${n + 1}, ${part}, 4 px clear`).toBeLessThanOrEqual(tabTop - 4);
  const h = await page.locator('.top > .hero').evaluate((e) => e.getBoundingClientRect().height);
  expect(h).toBeGreaterThanOrEqual(200);
  await expect(page.locator('.chip-kop')).toBeHidden();
  await expect(page.locator('dl.six > .card')).toHaveCount(6);
});

test('r156b 3: without script the HTML holds the brief, the six cards and each panel, closed', async ({ request }) => {
  const html = await (await request.get(PAGE)).text();
  expect(html).toContain('id="brief-h"');
  for (const k of ['cold', 'heat', 'rain', 'light', 'air', 'ground']) {
    const tag = new RegExp(`<details[^>]*id="six-${k}"[^>]*>`).exec(html)?.[0] ?? '';
    expect(tag, k).not.toBe('');
    expect(tag, k).not.toMatch(/\sopen/);
  }
});

test('r156b 4: the "not measured" and "not read" lines are outside any fold at both widths', async ({ page }) => {
  for (const w of [1280, 390]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto(PAGE); await ready(page);
    for (const t of ['Fog, dew and shade are not measured.']) { // round 269: the trust line's last sentence (was "Fog and dew are not measured.", under the rain card)
      const el = page.locator('section.hline .hrec').filter({ hasText: t }).filter({ visible: true }).first();
      await expect(el, `${w}: ${t}`).toBeVisible();
      expect(await el.evaluate((e) => !!e.closest('details')), `${w}: ${t}`).toBe(false);
    }
    await expect(await openSix(page, 'ground')).not.toContainText('Soil'); // round 252: the soil is not planned, and not said
    await closeSix(page, 'ground');
  }
});

test('r156b 5: a card opens the sheet that says where its figure comes from, by pointer and by keyboard; Escape and the cross give the focus back', async ({ page }) => {
  // Round 358 (stage 1 of the first-visit rework): a sheet; rounds 156 to 357 opened a panel under the row, one at a time.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(PAGE); await ready(page);
  const cold = await openSix(page, 'cold');
  await expect(page.getByRole('dialog', { name: 'Where this figure comes from' })).toBeVisible();
  await expect(cold.locator('ol.steps > li')).toHaveCount(4);
  await expect(cold).toContainText('read 20');
  await expect(cold).toContainText('A fact about a place. Not a tested limit for the plant.');
  await closeSix(page, 'cold');
  await page.locator('#six-btn-heat').focus(); await page.keyboard.press('Enter');
  await expect(page.locator('dialog[open] #six-heat')).toBeVisible();
  await page.locator('dialog[open]').getByRole('button', { name: /close/i }).click();
  await expect(page.locator('#six-heat')).toHaveCount(0);
  await expect(page.locator('#six-btn-heat')).toBeFocused();
});

test('r156b 6: °F from the first screen shows °F in the brief, the cards and the year', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(PAGE); await ready(page);
  await page.locator('section.hline').getByRole('button', { name: /Fahrenheit/ }).click();
  await expect(page.locator('section.brief')).toContainText('°F');
  await expect(page.locator('dl.six')).toContainText('°F');
  await expect(page.locator('#year-panel')).toContainText('°F');
  await page.locator('section.hline').getByRole('button', { name: /Celsius/ }).click();
  await expect(page.locator('dl.six')).toContainText('°C');
});

test('r156b 7: a page with no habitat climate draws no dash for a figure, and says so once', async ({ page }) => {
  await page.goto('/species/welwitschia-mirabilis'); await ready(page); // pending in the fixture
  await expect(page.locator('dl.six')).toHaveCount(0);
  await expect(page.locator('section.hline')).toContainText('The six habitat figures are not shown for this species.');
  expect(await page.locator('main').evaluate((m) => [...m.querySelectorAll('b, dd, .fig')].filter((e) => e.textContent?.trim() === '–').length)).toBe(0);
});

test('r156b 8: a page with no photograph leads with its native range, captioned (round 160)', async ({ page }) => {
  for (const w of [1280, 390]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto('/species/copiapoa-humilis'); await ready(page); // a climate and no photograph in the fixture
    await expect(page.locator('.top > .leadmap svg.map')).toBeVisible();
    await expect(page.locator('#leadmap-caption')).toContainText('No openly licensed photograph on file');
    await expect(page.locator('.phthumb, .top .ph')).toHaveCount(0); // no letter in a box on a species page
  }
});
