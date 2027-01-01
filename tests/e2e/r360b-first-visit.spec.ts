/**
 * Round 360 (Design's hand-off of 22 December 2026, stage 2; the reviewer's replies 73 and 75): the front page's first
 * visit, as served, on the test corpus (nothing there is counted in cultivation, so today's plant is the strip's: Copiapoa
 * cinerea, the one record that holds every part). Proves:
 *
 * 1. The first screens: at 390 x 844 the headline, the search, the examples and today's plant's photograph stand above the tab bar
 *    (round 379: the proof numbers until then, which follow the plant now); at 1,280 x 800 the headline, the search and the whole exhibit.
 * 2. Today's plant says what its own page says: its three figures and its year, each held to the page's record; the month
 *    and the day are today's in UTC; every link goes to its page.
 * 3. The order down the page, and the jump links on a phone, each to a section that is there.
 * 4. Nine doors, each to a page that answers, a target of 44 px or more on a phone; the shorter lines on a phone, the whole
 *    ones on a desktop, never both.
 * 5. With scripts off the page's words, figures and links are all there, and the way into the example is a link.
 * 6. Nothing moves after the first paint, and no width from 320 px scrolls sideways.
 * 7. "Check it yourself": the plant's data answers as JSON and holds the figure shown; Corrections is there.
 * 8. The footer says the site's own addresses serve the page's parts, and does not say it on a filtered list; nothing the
 *    front page asks for goes to another site.
 *
 * On 9874a642: every test FAILED (no #front-proof, #front-today or #front-do; no such footer line).
 */
import { test, expect, type Page } from '@playwright/test';
import { servePhotos } from './r62w-shapes';
import { NO_STATE } from './helpers/folds';

test.use({ locale: 'en-GB', serviceWorkers: 'block' });
test.beforeEach(async ({ page }) => { await servePhotos(page); });
async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }
const box = async (p: Page, sel: string) => (await p.locator(sel).first().boundingBox())!;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

test('r360b 1: the first screens hold what they are for @phone', async ({ page }) => {
  const phone = page.viewportSize()!.width < 700;
  await page.setViewportSize(phone ? { width: 390, height: 844 } : { width: 1280, height: 800 });
  await page.goto('/'); await ready(page);
  await page.evaluate(() => document.fonts.ready);
  const foot = phone ? (await box(page, '#tabbar')).y : 800;
  for (const sel of phone ? ['#front-h', '.frontsearch', '.tries', '#front-today a.ph'] : ['#front-h', '.frontsearch', '#front-today']) {
    const b = await box(page, sel);
    expect(b.y + b.height, sel).toBeLessThanOrEqual(foot);
  }
  if (!phone) {
    const e = await box(page, '#front-today'), s = await box(page, '.frontsearch');
    expect(e.x).toBeGreaterThanOrEqual(s.x + s.width); // beside the search, not under it
  }
});

test('r360b 2: today\'s plant says what its own page\'s record says @phone', async ({ page, request }) => {
  await page.goto('/'); await ready(page);
  const ex = page.locator('#front-today');
  const href = (await ex.locator('.open a').getAttribute('href'))!;
  expect(href).toMatch(/^\/species\/[a-z0-9-]+$/);
  for (const a of ['h2 a', 'a.ph']) await expect(ex.locator(a)).toHaveAttribute('href', href);
  const json = (await page.locator('.check a').first().getAttribute('href'))!;
  const d = await (await request.get(json)).json();
  const now = new Date();
  const m = now.getUTCMonth();
  await expect(ex.locator('.kick')).toHaveText(`Today's plant · ${now.getUTCDate()} ${MONTHS[m]}`);
  const num = async (li: string) => parseFloat((await ex.locator(`${li} b`).innerText()).replace(/[,\s]/g, '').replace('−', '-'));
  expect(await num('li.heat')).toBeCloseTo(d.climate.months[m].tmax, 1);
  expect(await num('li.cold')).toBeCloseTo(d.climate.extremes.minAbs, 1);
  await expect(ex.locator('li.heat b')).toContainText(`a typical ${MONTHS[m]} day's high`);
  await expect(ex.locator('li.heat span')).toHaveText(`median across the ${d.climate.cells} grid cells it grows wild in · CHELSA, 1981 to 2010`);
  await expect(ex.locator('.know')).toContainText(`${d.climate.records} wild spots kept inside Kew's native range, in ${d.climate.cells} grid cells`);
  // Its record does not count the records read, so no number is said for them.
  expect(d.occurrences.funnel).toBeUndefined();
  await expect(ex.locator('.know')).toContainText('How we know: Published records →');
  await expect(ex.locator('.yc path')).toHaveCount(2);
  // A line on the season or the month, never one without the other's words missing.
  await expect(ex.locator('.now')).toHaveText(/\S.*\.$/);
});

test('r360b 3: the order down the page, and the jump links @phone-only', async ({ page }) => {
  await page.goto('/'); await ready(page);
  const tops = await page.evaluate(() => ['#front-h', '#search', '.tries', '#front-today', '#front-proof', '#front-say-h', '#front-do', '#front-growers', '#front-how', '.steps', '.beyond', '#front-plants', '#front-browse-h', '#front-last'].map((s) => Math.round(document.querySelector(s)!.getBoundingClientRect().top + scrollY)));
  expect([...tops].sort((a, b) => a - b)).toEqual(tops);
  const jumps = page.locator('nav.jump a');
  await expect(jumps).toHaveText(['What you can do', 'The evidence', 'An example']);
  for (const a of await jumps.all()) await expect(page.locator((await a.getAttribute('href'))!)).toHaveCount(1);
});

test('r360b 4: nine doors, each to a page that answers; one line each, by the width @phone', async ({ page, request }) => {
  await page.goto('/'); await ready(page);
  const phone = page.viewportSize()!.width < 900;
  const doors = page.locator('#front-do a.d');
  await expect(doors.locator('.dt')).toHaveText(['Look up a plant', 'See its year', 'Set it beside where you grow', 'Find plants by place or habitat', 'Compare plants', 'Keep a wanted list', 'Keep your own record', 'Today and frost watch', 'Propagation, labels, backup']);
  for (const a of await doors.all()) {
    const href = (await a.getAttribute('href'))!;
    expect((await request.get(href)).status(), href).toBe(200);
    await expect(a.locator('.short')).toBeVisible({ visible: phone });
    await expect(a.locator('.long')).toBeVisible({ visible: !phone });
    expect((await a.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  // Read by a screen reader as its title and its line; the small pictures are not.
  await expect(page.getByRole('link', { name: /^Keep a wanted list One tap on any plant\..*unless you turn on sync/ })).toHaveCount(1);
});

test('r360b 5: with scripts off, the words, the figures and the links are all there', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL, javaScriptEnabled: false, storageState: NO_STATE, locale: 'en-GB' });
  try {
    const p = await ctx.newPage();
    await p.goto('/');
    await expect(p.locator('#front-today li')).toHaveCount(3);
    await expect(p.locator('#front-do a.d')).toHaveCount(9);
    await expect(p.locator('#front-how h2')).toHaveText('Every figure sourced. Nothing about a plant generated by AI.');
    await expect(p.locator('#front-how blockquote')).toHaveText(/^“.+”$/);
    await expect(p.locator('#front-sentence')).toHaveText(/^In habitat, .+ years?\.$/);
    await expect(p.locator('#front-growers')).toContainText('Any growing advice here comes from growers and named sources, never generated.');
    await expect(p.locator('a#try-sample-home')).toHaveAttribute('href', '/plants?example=1');
  } finally { await ctx.close(); }
});

test('r360b 6: no sideways scroll from 320 px, and nothing moves as the fonts come @phone-only', async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  for (const width of [320, 360, 375, 390, 412, 430]) {
    const at: Record<string, number[]> = {}, free: Record<string, string> = {};
    // The line under the search says how many growers' reports there are, and other tests post some beside this one: where
    // the two readings had different lines, the first is taken again (round 411: one line more, 19 px, seen once).
    for (const fonts of ['web', 'fallback', 'web'] as const) {
      if (at[fonts] && free.web === free.fallback) continue;
      const ctx = await browser.newContext({ baseURL, viewport: { width, height: 844 }, locale: 'en-GB', serviceWorkers: 'block' });
      if (fonts === 'fallback') await ctx.route(/\.woff2(\?|$)/, (r) => r.abort());
      const p = await ctx.newPage();
      await servePhotos(p);
      await p.goto('/'); await ready(p);
      if (fonts === 'web') await p.evaluate(() => document.fonts.ready);
      expect(await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width} ${fonts}`).toBeLessThanOrEqual(0);
      at[fonts] = await p.evaluate(() => ['.frontsearch', '.tries', '#front-today'].map((s) => document.querySelector(s)!.getBoundingClientRect().top));
      free[fonts] = await p.locator('.free').innerText();
      await ctx.close();
    }
    // Round 379: the proof numbers stand under today's plant now, so their place is the whole card's height and is not read here.
    // The faces are scaled to the same width, not the same height: a few pixels, never a line.
    at.web.forEach((y, i) => expect(Math.abs(y - at.fallback[i]), `${width} px: ${JSON.stringify(at)}`).toBeLessThan(10));
  }
});

test('r360b 7: check it yourself', async ({ page, request }) => {
  await page.goto('/'); await ready(page);
  const links = page.locator('.check a');
  await expect(links).toHaveText(["This plant's data as JSON", 'The fixed sentence in the source code', 'Corrections']);
  const d = await (await request.get((await links.nth(0).getAttribute('href'))!)).json();
  const lows = (d.climate.extremes.lows.t as number[]);
  const shown = parseFloat((await page.locator('#front-mean-low').innerText()).replace('−', '-'));
  const step = Math.abs(Math.max(...lows)) > 100 ? 10 : 1; // the record keeps tenths
  expect(shown).toBeCloseTo(Math.round((lows.reduce((a, b) => a + b, 0) / lows.length / step) * 10) / 10, 0);
  expect((await request.get((await links.nth(2).getAttribute('href'))!)).status()).toBe(200);
});

test('r360b 8: the footer\'s line, and the page asks no other site', async ({ page }) => {
  const other = new Set<string>();
  page.on('request', (r) => { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol) && !/^(localhost|127\.0\.0\.1|(img\.)?cultifolio\.com)$/.test(u.hostname)) other.add(u.hostname); });
  const line = "This page's fonts, photographs and scripts all come from this site's own addresses.";
  await page.goto('/'); await ready(page);
  await expect(page.locator('footer.credits')).toContainText(`This site sets two cookies, for your units and your hemisphere. No analytics and no tracking cookies. ${line}`);
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.waitForLoadState('networkidle');
  expect([...other]).toEqual([]);
  await page.goto('/browse?f=cactaceae'); await ready(page);
  await expect(page.locator('footer.credits')).toContainText('No analytics and no tracking cookies.');
  await expect(page.locator('footer.credits')).not.toContainText(line);
});
