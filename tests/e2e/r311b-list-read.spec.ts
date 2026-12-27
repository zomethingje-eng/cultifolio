/**
 * Round 311 (the owner's D52): every list page that shows habitat figures says, in one line, their sources, the day or
 * span of days its rows' figures were read, and that each species page says its own day. Proves, on the fixture corpus
 * (Copiapoa cinerea and C. humilis hold an ok habitat climate, both read 20 September 2026, rd 262 in the fixture index;
 * the other three pages hold none, so they add no day and do not make the line "not held"):
 *
 * 1. Browse, a family, a genus, the search's results and the genus print sheet each draw the line once, in these words;
 *    the genus sheet no longer says the reference's build day in its place.
 * 2. On a species page only the strip whose tile prints a habitat figure has the line (round 319: the fixture's index now
 *    holds the figures, so one tile prints one; r311c holds, mounted, a strip's line over its own tiles alone).
 * 3. Today, with a plant due of a species that has a habitat climate, draws it under "How Today decides".
 * 4. Frost: with a forecast low below the habitat's record low (4.0 °C) and a plant of Copiapoa cinerea in no space,
 *    the frost list names the plant and draws the line under it.
 * 5. The labels page, its care notes on (as they open), draws the line for the picked plant's species.
 *
 * The interim form (rows from an index written before round 311 say the day read is not held, never a span) is held by
 * r311a, on the rule's own functions; the growers' tiles' sentence by r161a, which posts reports (Chromium only).
 *
 * On round 309 alone: 1 to 5 FAIL, as written (no #read-line, #near-read, #siblings-read or #frost-read on any page;
 * read from the code, not run).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { inject, type Row } from './helpers/inject';

test.use({ serviceWorkers: 'block' });

const LINE = 'Habitat figures: CHELSA · NASA POWER · read 20 September 2026 · each species page says its own day.';

test('r311b 1: browse, a family, a genus, the search and the genus sheet say the sources and the day read of their rows @phone', async ({ page }) => {
  for (const path of ['/browse', '/family/cactaceae', '/genus/copiapoa', '/search?q=copiapoa', '/genus/copiapoa/sheet']) {
    await page.goto(path); await ready(page);
    const line = page.locator('#read-line');
    await expect(line, path).toHaveCount(1);
    expect((await line.textContent())!.replace(/\s+/g, ' ').trim(), path).toBe(LINE);
  }
  // The genus sheet says the day read in place of the build day it said before (the coordinator's C5).
  await expect(page.locator('body')).not.toContainText(/as the reference built on|build day of the reference/);
});

test('r311b 2: a species page\'s strip says when its tiles\' figures were read only where a tile prints one', async ({ page }) => {
  // Round 319 brought the fixture index up to what a build writes (the coordinator's D76), so a tile on Copiapoa cinerea's
  // page now prints a habitat figure: the strip holding it has its line, over its own tiles, and the other strip has none.
  // Before, from the index kept by hand, no tile printed a figure and neither strip had a line.
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const strips = page.locator('.relstrip');
  expect(await strips.count()).toBe(2);
  await expect(page.locator('.relstrip :has(> .rfig)')).toHaveCount(1); // round 425: a tile's figures are a line each
  const lines = page.locator('#near-read, #siblings-read');
  await expect(lines).toHaveCount(1);
  await expect(lines).toContainText('read 20 September 2026');
  // The line is the strip's own (each strip's line is drawn after it: the near strip's first, the siblings' second).
  const withFigure = await strips.evaluateAll((all) => all.findIndex((s) => !!s.querySelector('.rfig')));
  await expect(page.locator(withFigure === 0 ? '#near-read' : '#siblings-read')).toHaveCount(1);
});

test('r311b 3: Today, with a plant due whose species has a habitat climate, says the sources and the day of the figures it reads', async ({ page }) => {
  // Today reads the sheets of the plants due (their habitat's dry season); a plant due is one past its rhythm.
  await withCinerea(page, 'r311baaaaaaaaa03');
  await page.goto('/today'); await ready(page);
  const line = page.locator('#read-line');
  await expect(line).toHaveCount(1, { timeout: 20_000 });
  expect((await line.textContent())!.replace(/\s+/g, ' ').trim()).toBe(LINE);
});

const DAY = 86_400_000;
/** A plant of Copiapoa cinerea in no space (so not known to be indoors), due for water, put on the device as r261a puts its plants. */
async function withCinerea(page: Page, writer: string) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  // Watered every 14 days, last 20 days ago: due on Today.
  const day = new Date(Date.now() - 20 * DAY); const d = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
  const rows: Row[] = [...Object.entries({ acc: '2026-0311', taxonName: 'Copiapoa cinerea', taxonKey: 5384013, status: 'growing', nameKind: 'species', waterDays: 14 }).map(([f, v]) => ['accession', 'c311', f, v] as Row), ['event', 'ev311', 'acc', 'c311'], ['event', 'ev311', 'd', d], ['event', 'ev311', 't', 'water']];
  await inject(page, rows, Date.now() - 60 * DAY, writer);
}

test('r311b 4: the frost list says the sources and the day of the record lows it lists', async ({ page }) => {
  const now = Date.now();
  const days = [1, 2].map((d) => { const date = new Date(now + d * DAY).toISOString().slice(0, 10); return { date, tmin: d === 1 ? -1.5 : 4, tmax: 9, precipMm: 0, steps: 24, tminAt: `${date}T05:00:00Z` }; });
  const body = { lat: 40.38, lon: -80.05, forecast: { source: 'met.no', fetched: new Date(now).toISOString(), days, hoursCovered: 48, offsetH: -5, firstFrost: days[0].date }, alerts: [], alertsStatus: 'none', risk: { level: 'frost', text: `Frost forecast: −1.5 °C (${days[0].date}, MET Norway).` }, attribution: ['Forecast data from MET Norway (CC BY 4.0)'] };
  await page.route(/\/api\/forecast/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }));
  await withCinerea(page, 'r311baaaaaaaaa04');
  await page.evaluate(() => localStorage.setItem('cultifolio.frost.site', JSON.stringify({ lat: 40.38, lon: -80.05, name: 'Home' })));
  await page.goto('/today'); await ready(page);
  await expect(page.locator('#frost-plants li', { hasText: '2026-0311' })).toHaveCount(1, { timeout: 20_000 });
  const line = page.locator('#frost-read');
  await expect(line).toHaveCount(1);
  expect((await line.textContent())!.replace(/\s+/g, ' ').trim()).toBe(LINE);
});

test('r311b 5: the labels page, with its care notes, says the sources and the day of the picked plant\'s habitat figures', async ({ page }) => {
  await withCinerea(page, 'r311baaaaaaaaa05');
  await page.goto('/labels'); await ready(page);
  await page.getByLabel('Habitat line').check(); // off until ticked since round 394
  const line = page.locator('.carenotes #read-line');
  await expect(line).toHaveCount(1, { timeout: 20_000 });
  expect((await line.textContent())!.replace(/\s+/g, ' ').trim()).toBe(LINE.replace(' · NASA POWER', ''));
});
