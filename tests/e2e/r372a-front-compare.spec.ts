/**
 * r372a (round 372; Design's reply 9, the reviewer's reply 82): the front page's card and Compare's heads, on the test corpus.
 * 1. On a wide screen the year's sentence stands beside the photograph, under the name, and the day is whole on one line.
 * 2. "How we know" says the records are the ones read. 3. On a phone a plant with no photograph shows its letter whole on Compare.
 * 4. The photograph's licence is a link, with its version.
 * 5. A species page's sheet says why its cold figures are read where they are, that the page keeps the place, and since when.
 * On baabca86: every test FAILED (the sentence under the photograph, "22 / December"; "published records"; the letter cut in half).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';
import { openSix } from './helpers/six';
import { servePhotos } from './r62w-shapes';

test('r372a 1: the sentence beside the photograph, the day on one line', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await servePhotos(page);
  await page.goto('/'); await ready(page);
  const b = await page.evaluate(() => Object.fromEntries(['a.ph', 'h2', '.now', '.day', '.yc svg'].map((s) => { const e = document.querySelector(`#front-today ${s}`)!, r = e.getBoundingClientRect(); return [s, { x: r.x, y: r.y, r: r.right, b: r.bottom, line: parseFloat(getComputedStyle(e).lineHeight) }]; })));
  expect(b['.now'].x).toBeGreaterThanOrEqual(b['a.ph'].r);
  expect(b['.now'].y).toBeGreaterThanOrEqual(b.h2.b);
  expect(b['.yc svg'].y).toBeGreaterThanOrEqual(b['.now'].b);
  expect(b['.day'].b - b['.day'].y).toBeLessThan(26);
});

test('r372a 2: the records are said to be the ones read', async ({ page }) => {
  await page.goto('/'); await ready(page);
  const know = (await page.locator('#front-today .know').textContent())!;
  expect(know).toMatch(/How we know: (?:[\d,]+ published records? read|Published records) → [\d,]+ records kept/);
});

test('r372a 4: the photograph\'s licence is linked, with its version', async ({ page }) => {
  await servePhotos(page);
  await page.goto('/'); await ready(page);
  const a = page.locator('#today-photo-licence');
  await expect(a).toHaveText(/^CC(?: BY(?:-SA)? 4\.0|0)$/);
  await expect(a).toHaveAttribute('href', /^https:\/\/creativecommons\.org\/(?:licenses\/by(?:-sa)?\/4\.0|publicdomain\/zero\/1\.0)\/$/);
});

test('r372a 3: Compare shows a missing photograph\'s letter whole @phone-only', async ({ page }) => {
  await servePhotos(page);
  await page.goto('/compare?s=copiapoa-cinerea,copiapoa-humilis'); await ready(page);
  const at = await page.locator('.head .hero .ini').evaluateAll((xs) => xs.map((x) => { const i = x.getBoundingClientRect(), h = x.closest('.hero')!.getBoundingClientRect(); return [i.top - h.top, h.bottom - i.bottom]; }));
  expect(at.length).toBeGreaterThan(0);
  for (const [top, foot] of at) { expect(top).toBeGreaterThanOrEqual(0); expect(foot).toBeGreaterThanOrEqual(0); expect(Math.abs(top - foot)).toBeLessThan(4); }
});

test('r372a 5: the cold sheet says why that place, that it is kept, and since when', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const step = (await openSix(page, 'cold')).locator('ol.steps li', { hasText: 'One typical spot' }).first();
  await expect(step).toHaveCount(1);
  const text = (await step.textContent())!;
  expect(text).toMatch(/close to the middle of all the places where the plant grows wild\. The page keeps this place while it still fits, so the figures do not jump when a few records are added\. (?:[\d,]+ other places? (?:is|are) as close to the middle\. .*by several degrees\. )?(?:This page has read it since \d+ \w+ \d{4} or earlier; it then rested on [\d,]+ records?|Chosen on \d+ \w+ \d{4}, on [\d,]+ records?(?:, and kept since)?)\.$/);
  expect(text).not.toContain('..');
});
