/**
 * Round 363 (Design's reply 2 and the reviewer's reply 76). Proves:
 *
 * 1. At 1,280 px each small chart's two scale figures stand apart, and the chart is tall enough to read.
 * 2. In the comparison box the links follow the sentence, and the note the links, with nothing under it (a band of room kept
 *    for the longest answer until round 379, which makes the box as tall as its answer: r379c).
 * 3. The search's examples on a phone are at most three everyday names and a place, on two rows; the genus is a desktop's.
 * 4. Every picture on the front page's doors of something the reader does not have says it is an example.
 *
 * On 27479a85: 1 FAILED (the figures overlapped, the chart 12 px tall), 2 FAILED (blank between the sentence and the
 * links), 3 FAILED (the genus shown, the place not), 4 FAILED (one of four was labelled).
 */
import { test, expect, type Page } from '@playwright/test';

async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }

test('r363a 1: the small charts\' scale figures stand apart', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await page.locator('#s-climate').first().scrollIntoViewIfNeeded();
  const boxes = page.locator('.small1 .sbox');
  await expect(boxes.first()).toBeVisible();
  const got = await boxes.evaluateAll((bs) => bs.map((b) => { const r = (s: string) => b.querySelector(s)!.getBoundingClientRect(); return { gap: r('.lo').top - r('.hi').bottom, h: r('svg').height }; }));
  expect(got.length).toBeGreaterThan(1); // the test plant's record holds two of the five
  for (const g of got) { expect(g.gap).toBeGreaterThanOrEqual(2); expect(g.h).toBeGreaterThanOrEqual(31); }
});

test('r363a 2: the box\'s lines follow each other, with no blank between or under them @phone', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('cultifolio.beside', '1'));
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  // Round 379: read once the collection has opened and holds nothing to compare; until then the mark kept its answer's room.
  await expect(page.locator('#set-beside .gh')).toHaveCount(0);
  const g = await page.locator('#set-beside').evaluate((e) => { const r = (s: string) => e.querySelector(s)!.getBoundingClientRect(); const a = r('.ans'), l = r('.shown'), c = r('.close'); return { al: l.top - a.bottom, lc: c.top - l.bottom, foot: e.getBoundingClientRect().bottom - c.bottom }; });
  expect(g.al).toBeLessThanOrEqual(8);
  expect(g.lc).toBeLessThanOrEqual(8);
  expect(g.foot, 'the box ends with its note').toBeLessThanOrEqual(20);
});

test('r363a 3: a phone\'s examples are everyday names and a place @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/'); await ready(page);
  const shown = await page.locator('.tries > a').evaluateAll((as) => as.filter((a) => (a as HTMLElement).offsetParent).map((a) => ({ place: a.classList.contains('place'), href: a.getAttribute('href')!, y: Math.round(a.getBoundingClientRect().top) })));
  expect(shown.length).toBeGreaterThan(0);
  expect(shown.length).toBeLessThanOrEqual(4);
  // The test plant's region has no page, so no place is offered there; where one is, a phone shows it.
  expect(await page.locator('.tries > a.place:not(:visible)').count()).toBe(0);
  expect(shown.filter((s) => !s.place).length).toBeLessThanOrEqual(3);
  expect(shown.some((s) => s.href.startsWith('/genus/'))).toBe(false);
  expect(new Set(shown.map((s) => s.y)).size).toBeLessThanOrEqual(2);
});

test('r363a 4: a door\'s picture of what the reader does not have says Example', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/'); await ready(page);
  for (const words of ['A windowsill whose coldest night', 'On your wanted list', 'plants in', 'Seed batch:']) {
    const pic = page.locator('#front-do .pic', { hasText: words });
    await expect(pic, words).toHaveCount(1);
    await expect(pic, words).toContainText('Example');
  }
});
