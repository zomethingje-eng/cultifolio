/**
 * Round 210 (docs/REVIEW-ROUND-210.md; the review hand-off's 80, "Growing it" as four comparisons, mocks 4a and 4b), on
 * Copiapoa cinerea's page in the test corpus, as served. Proves:
 *
 * 1. The section: four panels, two across on a desktop and one above another on a phone; the closing line; the four
 *    rule-read cards under one fold below them, each with its sentences, and each card's account still in "How this
 *    section is made" (nothing the section held is lost).
 * 2. Outdoors with no site: set in place, without leaving the page; one square asked; the panel's sentences are the year
 *    panel's own for the same site, and its link turns that comparison on. With it on, the reader's figures are printed:
 *    the read-out, the slider's words, a "Yours" column in the table, its caption's source, the legend (80.3).
 * 3. A plant in a greenhouse held at 5 °C: the panel names the space and the plant, the like-for-like sentence first, the
 *    figure in the heavier weight; on the charts, the table and the CSV hold a "Yours, held" column of the space's figure.
 * 4. A windowsill with nothing set: "Coldest it gets" and Set, here; its coldest night then drawn on Temperature across the
 *    habitat's three coolest months only (80.4); its page opened from the year panel to set its light comes back after Save.
 * 5. No panel says the plant needs, tolerates, is hardy or will do anything.
 *
 * On 6752374: every test FAILED (no #growing-panels; the year panel printed only the habitat's figures, and linked the
 * space's page in its view mode with no way back).
 */
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { expectLens } from './helpers/lens';
import { allOpen } from './helpers/folds';

// Round 265: this file reads the long species page; on a phone every section starts open (helpers/folds.ts).
test.beforeEach(async ({ context }) => allOpen(context));

test.use({ serviceWorkers: 'block', locale: 'en-GB' });
const SLUG = '/species/copiapoa-cinerea';
const DAY = 86_400_000;
const NEVER = /\b(needs?|tolerates?|hardy|will)\b/i;
const space = (id: string, f: Record<string, unknown>): Row[] => Object.entries(f).map(([k, v]) => ['location', id, k, v] as Row);
const plant = (id: string, f: Record<string, unknown>): Row[] => Object.entries(f).map(([k, v]) => ['accession', id, k, v] as Row);
async function seed(page: Page, rows: Row[]) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, rows, Date.now() - 5 * DAY, 'r210bbbbbbbbb001');
}
/** A tile whose every cell has nights of 3 °C in November to March and 10 °C otherwise, days 12 °C, 50 mm of rain a month (r126b's). */
function tile(): Buffer {
  const b = Buffer.alloc(20 * 20 * 36 * 2);
  for (let c = 0; c < 400; c++) for (let m = 0; m < 12; m++) {
    const at = c * 72;
    b.writeInt16LE(120, at + m * 2);
    b.writeInt16LE([0, 1, 2, 10, 11].includes(m) ? 30 : 100, at + (12 + m) * 2);
    b.writeInt16LE(50, at + (24 + m) * 2);
  }
  return gzipSync(b);
}
const panels = (page: Page) => page.locator('#growing-panels');

test('r210b 1: four panels, the closing line, and the cards under one fold with nothing lost @phone', async ({ page }) => {
  await page.goto(SLUG); await ready(page);
  const p = panels(page);
  await expect(p.locator('section.panel h3')).toHaveText(['Outdoors at your location', 'In your greenhouse', 'On your windowsill', 'Under your lights']);
  await expect(page.locator('#growing-closing')).toHaveText('It compares. It does not say what the plant will do. Your figures stay on this device unless you turn on sync.');
  const boxes = await p.locator('section.panel').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ x: Math.round(r.x), y: Math.round(r.y) })));
  const phone = (page.viewportSize()?.width ?? 1280) < 701;
  if (phone) expect(new Set(boxes.map((b) => b.x)).size, 'one above another').toBe(1);
  else { expect(boxes[0].y).toBe(boxes[1].y); expect(boxes[2].y).toBe(boxes[3].y); expect(boxes[2].y).toBeGreaterThan(boxes[0].y); }
  // The cards: below the panels, in one closed fold, each with its sentences.
  const fold = page.locator('details#year-by-rule');
  await expect(fold).not.toHaveAttribute('open', '');
  expect(await fold.evaluate((f, g) => !!(g!.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING), await page.locator('#growing-closing').elementHandle())).toBe(true);
  await fold.locator('> summary').click();
  const cards = fold.locator('details.cult.acc');
  await expect(cards.locator('> summary .t')).toHaveText(['Seasons', 'Rain', 'Light', 'Warmth and air']);
  for (const t of await fold.locator('.body.sheet p').allTextContents()) expect(t.trim().length).toBeGreaterThan(20);
  // Each card's account is in "How this section is made", as before.
  const how = page.locator('details.howmade .whybody');
  for (const title of ['Seasons', 'Rain', 'Light']) await expect(how).toContainText(title);
  await expect(how).toContainText('The four comparisons.');
});

test('r210b 2: Outdoors is set in place; its sentences are the year panel\'s, and the charts print yours', async ({ page }) => {
  const asked: string[] = [];
  await page.route('**/api/site-climate?**', (r) => { asked.push(new URL(r.request().url()).search); return r.fulfill({ status: 200, contentType: 'application/gzip', body: tile() }); });
  await page.goto(SLUG); await ready(page);
  const out = page.locator('#growing-outdoors');
  await expect(out).toContainText('No location set on this device');
  expect(asked).toEqual([]);
  const at = page.url();
  await out.locator('#gp-lat').fill('51.48');
  await out.locator('#gp-lon').fill('-0.29');
  await out.locator('#gp-set-site').click();
  await expect(out.locator('p[data-k=nights] b')).toHaveText("Your coldest month's average night, 3.0 °C:");
  expect(page.url()).toBe(at); // without leaving the page
  expect(asked).toEqual(['?sq=51,-1']);
  const mine = await out.locator('p[data-k]').evaluateAll((ps) => ps.map((p) => [p.getAttribute('data-k'), p.textContent?.trim()]));
  await out.getByRole('button', { name: /Month by month on the year/ }).click();
  await expectLens(page, 'Outdoors');
  for (const [k, text] of mine) await expect(page.locator(`#lens-${k}`)).toHaveText(text!);
  expect(asked).toEqual(['?sq=51,-1']); // the year panel read the same answer
  // Yours, printed: the read-out, the slider's words, the legend.
  await expect(page.locator('#year-readout')).toContainText(/nights .*· yours (3\.0|10\.0)\s°C/);
  await expect(page.locator('#year-panel .charts')).toHaveAttribute('aria-valuetext', /nights .* \(yours (3\.0|10\.0)\s°C\)/);
  await expect(page.locator('#yours-key')).toContainText("your location's days");
  await page.locator('#year-panel').getByRole('button', { name: 'Table', exact: true }).click();
  const head = page.locator('#year-panel table.bymonth thead th');
  await expect(head.filter({ hasText: 'Yours, night' })).toHaveCount(1);
  await expect(head.filter({ hasText: 'Yours, rain' })).toHaveCount(1);
  await expect(page.locator('#yours-caption')).toContainText('CHELSA V2.1, 1981–2010, the 0.05° cell your location falls in'); // round 268's words
  const nightCol = await page.locator('#year-panel table.bymonth tbody tr').evaluateAll((rows) => rows.map((r) => r.querySelectorAll('td.ycol')[1]?.textContent));
  expect(nightCol).toEqual(['3', '3', '3', '10', '10', '10', '10', '10', '10', '10', '3', '3']); // the site's months, January first
});

test('r210b 3: a greenhouse held at 5 °C: the panel, and a "Yours, held" column in the table and the CSV', async ({ page }) => {
  await seed(page, [...space('gh', { name: 'Glasshouse', type: 'greenhouse', floorC: 5, floorHeld: true }), ...plant('p1', { acc: '2026-0210', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', locationId: 'gh' })]);
  await page.goto(SLUG); await ready(page);
  const gh = page.locator('#growing-greenhouse');
  await expect(gh.locator('.pwho')).toHaveText('Glasshouse · where your 2026-0210 is kept');
  await expect(gh.locator('p[data-k]').first().locator('b')).toHaveText('Held at 5.0 °C:');
  await expect(gh).toContainText('Light under glass is not estimated.');
  await gh.getByRole('button', { name: /Month by month on the year/ }).click();
  await expectLens(page, 'Greenhouse');
  for (const p of await gh.locator('p[data-k]').evaluateAll((ps) => ps.map((p) => [p.getAttribute('data-k'), p.textContent?.trim()]))) await expect(page.locator(`#lens-${p[0]}`)).toHaveText(p[1]!);
  await page.locator('#year-panel').getByRole('button', { name: 'Table', exact: true }).click();
  await expect(page.locator('#year-panel table.bymonth thead th.ycol')).toHaveText(['Yours, held °C']);
  expect(await page.locator('#year-panel table.bymonth tbody td.ycol').allTextContents()).toEqual(Array(12).fill('5'));
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#year-panel').getByRole('button', { name: 'CSV', exact: true }).click()]);
  const csv = readFileSync((await dl.path())!, 'utf8').trim().split('\n');
  expect(csv[0]).toContain("yours: Glasshouse's own figure, the temperature it is held at");
  expect(csv[1].endsWith(',"Yours, held °C"')).toBe(true);
  for (const line of csv.slice(2)) expect(line.split(',').pop()).toBe('5');
});

test('r210b 4: a windowsill set here; its night drawn over its winter months only; its page comes back after Save @phone', async ({ page }) => {
  await seed(page, space('ws', { name: 'Kitchen sill', type: 'windowsill' }));
  await page.goto(SLUG); await ready(page);
  const ws = page.locator('#growing-windowsill');
  await expect(ws.locator('.pwho')).toHaveText('Kitchen sill · nothing set yet');
  await ws.locator('#gp-cold').fill('8');
  await ws.locator('#gp-set-cold').click();
  await expect(ws.locator('p[data-k=year]')).toContainText('Its coldest night, 8.0 °C:');
  await ws.getByRole('button', { name: /Month by month on the year/ }).click();
  await expectLens(page, 'Windowsill');
  await expect(page.locator('#year-panel line.sill')).toHaveCount(3);
  await expect(page.locator('#yours-key')).toContainText('over its winter months: the coldest at Kitchen sill');
  // Its light is set on its page, opened in its form, and Save comes back to the charts.
  const link = page.locator('#lens-ask a');
  await expect(link).toHaveAttribute('href', '/places/ws?edit=1&back=%2Fspecies%2Fcopiapoa-cinerea%23year-panel');
  await link.click();
  await page.locator('#e-ppfd').fill('296');
  await page.locator('#e-hours').fill('8');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page).toHaveURL(/\/species\/copiapoa-cinerea#year-panel$/);
  await ready(page);
  await expect(page.locator('#growing-windowsill p[data-k=light]')).toContainText('296 µmol/m²/s for 8 h is 8.5 mol/m²/day');
});

test('r210b 5: no panel says the plant needs, tolerates, is hardy or will do anything', async ({ page }) => {
  await page.route('**/api/site-climate?**', (r) => r.fulfill({ status: 200, contentType: 'application/gzip', body: tile() }));
  await seed(page, [...space('gh', { name: 'Glasshouse', type: 'greenhouse', floorC: 5, floorHeld: true }), ...space('ws', { name: 'Kitchen sill', type: 'windowsill', ppfd: 296, lightHours: 8, floorC: 15 }), ...space('sh', { name: 'Shelf 1', type: 'shelf', ppfd: 300, lightHours: 14 })]);
  await page.goto('/settings'); await ready(page);
  await page.locator('#site-coords > summary').click(); // the coordinates are in a fold since round 396
  await page.fill('#site-lat', '51.48'); await page.fill('#site-lon', '-0.29');
  await page.getByRole('button', { name: 'Save location', exact: true }).click(); // 'Save site' until round 225 (84.16)
  await page.goto(SLUG); await ready(page);
  await expect(page.locator('#growing-outdoors p[data-k=nights]')).toBeVisible();
  await expect(page.locator('#growing-lights p[data-k=lamp]')).toBeVisible();
  for (const t of await panels(page).locator('section.panel').allInnerTexts()) expect(t).not.toMatch(NEVER);
});
