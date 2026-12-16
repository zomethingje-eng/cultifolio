/**
 * Round 270 (UX-5 4.3): the species page on a desktop, from 900 px, in two columns. Proves, on Copiapoa cinerea:
 * 1. At 1,280 px: the left column, 400 px wide, holds the photograph (260 px tall), the six three by two in the phone's
 *    tile (the reviewer's reply 6), the compare row and the index; the right column opens with the name card (the
 *    reviewer's reply 7), then "What it is". The six start under the photograph and end on a 1,280 x 720 first screen.
 *    The name is still read before the six (the source's order). The index lists the sections, each a link with its
 *    one fact ("record ..."); the old row of section tabs is not shown.
 * 2. Cultivation, From growers, Photographs, Related, Names & registers and Literature are rows: closed from the first
 *    frame with their line, opened in place by their heading, and opened by the index's link. The year, how cold and where
 *    it grows wild stay open.
 * 3. "How cold it gets" shows four figures (the lowest night, the cold floor, the zone and band, frost), and the year's
 *    month figures sit in twelve columns under the chart's own months.
 * 4. Nothing in either column moves from the first frame (the photographs load; D15: every late source held). With the
 *    name card at the right the compare row rose onto the first screen, and 4 caught it falling 216 px as the six's
 *    panel links (shown until the page is ready, for a reader with no script) went: FAILED in all three engines on the
 *    first build of reply 7's layout ("#compare-row 1093 -> 877"). They are hidden from the first frame where script
 *    runs; 9 holds that a reader without script still has them.
 *    Then on the PC's WebKit only, 35 px more (912 -> 877): a font gap of WebKit on Windows, which no reader meets (the
 *    test says why); there the web fonts are fetched first.
 * 5. The index stays in the window as the page scrolls (CSS alone); the photograph and the six above it scroll away.
 * 6. At 800 px: one column as before, no index, the section tabs, every section open, no month columns.
 * 7. Every link in the index goes to something shown: a section with nothing in it is its quiet line from 900 px, as on a
 *    phone (From growers, Cultivation, Literature), and the index links that line, not the hidden section.
 * 8. On a page whose name card is about 90 px taller (Arctostaphylos coloradensis, a real page kept in
 *    fixtures/dossiers/layout/), the six start at the same distance under the photograph and end on a 1,280 x 720
 *    first screen: their place does not rest on a short name.
 * On f0f27277 (round 269): one column at every width, no index, every section open from 701 px, three tiles in
 * "How cold it gets" with no cold floor, no month columns: every test here FAILED. Test 7 was
 * added after the round's first run, where From growers with no guide or report was a closed row on an empty section.
 * Tests 1, 5 and 8 as they stand were written for reply 7. On reply 6's layout (the name card in the left column) the
 * six ended at 898 px on Copiapoa cinerea and at 1,033 on Arctostaphylos coloradensis, measured in Chromium: 1's name
 * card at the left and 8's 135 px FAILED there.
 */
import { test, expect, type Page } from '@playwright/test';
import { positionsFromStart, positionMoves } from './helpers/positions';

// Nothing kept on the device: the suite's contexts start with every section recorded as opened (playwright.config.ts).
test.use({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 }, storageState: { cookies: [], origins: [] } });

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAQAAAADCAIAAAA7ljmRAAAAEElEQVR4nGNoWJAARww4OQBgthIBDttNdgAAAABJRU5ErkJggg==', 'base64');
const photosLoad = (page: Page) => page.route(/^https:\/\/(img\.cultifolio\.com|inaturalist-open-data\.s3\.amazonaws\.com|static\.inaturalist\.org|upload\.wikimedia\.org)\//, (r) => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
async function open(page: Page) {
  await photosLoad(page);
  await page.goto('/species/copiapoa-cinerea');
  await page.locator('html[data-ready]').waitFor({ state: 'attached', timeout: 60_000 });
}
const box = async (page: Page, sel: string) => (await page.locator(sel).first().boundingBox())!;
const ROWS = ['s-cultivation', 's-photos', 's-related', 's-registers'];

test('r270b 1: two columns at 1,280 px, the index at the left', async ({ page }) => {
  await open(page);
  const left = await box(page, '.spgrid > .top > .hero');
  expect(Math.round(left.width)).toBe(400);
  for (const s of ['.top > .sixw', '#compare-row', '.sindex']) expect(Math.round((await box(page, s)).x), s).toBe(Math.round(left.x));
  // The name card heads the right column, "What it is" under it.
  const card = await box(page, '.top > .idcard');
  expect(card.x).toBeGreaterThan(left.x + left.width + 40);
  expect(Math.abs(card.y - left.y)).toBeLessThanOrEqual(1);
  const what = await box(page, '#s-summary');
  expect(Math.round(what.x)).toBe(Math.round(card.x));
  expect(what.y).toBeGreaterThan(card.y + card.height);
  // The six under the photograph, all on a 1,280 x 720 screen; the name before them in the source.
  const six = await box(page, '.top dl.six');
  expect(six.y).toBeGreaterThan(left.y + left.height);
  expect(six.y + six.height).toBeLessThanOrEqual(720);
  expect(await page.locator('h1.sci').evaluate((h) => !!(h.compareDocumentPosition(document.querySelector('dl.six')!) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  // The six three by two.
  const xs = await page.locator('.spgrid > .top dl.six > div').evaluateAll((d) => [...new Set(d.map((e) => Math.round(e.getBoundingClientRect().left)))]);
  expect(xs).toHaveLength(3);
  // The reviewer's reply 6: the phone's tile (label, figure, short line, source by name; the long line and notes hidden),
  // the photograph 260 px, and all six on the first screen at 1,280 x 900.
  await expect(page.locator('.spgrid > .top dl.six .long').first()).toBeHidden();
  await expect(page.locator('.spgrid > .top dl.six .short').first()).toBeVisible();
  expect(Math.round((await box(page, '.spgrid > .top .phbox')).height)).toBe(260);
  for (const c of await page.locator('.spgrid > .top dl.six > .card').all()) { const b = (await c.boundingBox())!; expect(b.y + b.height).toBeLessThanOrEqual(900); expect(b.height).toBeLessThan(160); }
  const ix = page.locator('.sindex a');
  expect(await ix.count()).toBeGreaterThanOrEqual(8);
  await expect(page.locator('.sindex a[href="#hardiness"] .ixf')).toHaveText(/^record /);
  await expect(page.locator('.sindex a[href="#s-registers"] .ixf')).toHaveText(/registers?$/);
  await expect(page.locator('nav.tabs')).toBeHidden();
});

test('r270b 2: the rows are closed with their line, open in place, and open from the index', async ({ page }) => {
  await open(page);
  for (const id of ROWS) {
    const d = page.locator(`details[data-fold="${id}"]`);
    expect(await d.evaluate((e) => (e as HTMLDetailsElement).open), id).toBe(false);
    await expect(d.locator('.cline'), id).toBeVisible();
  }
  for (const id of ['s-summary', 's-climate', 's-cold', 's-habitat', 's-facts']) expect(await page.locator(`details[data-fold="${id}"]`).evaluate((e) => (e as HTMLDetailsElement).open), id).toBe(true);
  // Its heading opens it in place: the row does not move.
  const sum = page.locator('details[data-fold="s-registers"] > summary');
  await sum.scrollIntoViewIfNeeded();
  const before = await box(page, 'details[data-fold="s-registers"] > summary');
  await sum.click();
  expect(await page.locator('details[data-fold="s-registers"]').evaluate((e) => (e as HTMLDetailsElement).open)).toBe(true);
  expect(Math.abs((await box(page, 'details[data-fold="s-registers"] > summary')).y - before.y)).toBeLessThan(2);
  // The index's link opens the row it names and brings it into the window.
  await page.evaluate(() => scrollTo(0, 0));
  await page.locator('.sindex a[href="#s-photos"]').click();
  await expect.poll(() => page.locator('details[data-fold="s-photos"]').evaluate((e) => (e as HTMLDetailsElement).open)).toBe(true);
  await expect(page.locator('#s-photos')).toBeInViewport();
});

test('r270b 3: four figures for the cold, and the month figures under the chart\'s months', async ({ page }) => {
  await open(page);
  await expect(page.locator('#hardiness .htile')).toHaveCount(4);
  await expect(page.locator('#cold-floor')).toContainText('1 night in 100 is colder');
  const cols = page.locator('.charts svg.mcols');
  await expect(cols).toBeVisible();
  // Each month's figure sits at the x of the month above it (the chart's own axis at the foot).
  const xs = (sel: string) => page.locator(sel).evaluateAll((t) => t.map((e) => Math.round(e.getBoundingClientRect().left + e.getBoundingClientRect().width / 2)));
  const months = await xs('.charts svg.foot text');
  const days = await xs('.charts svg.mcols text.mw');
  expect(days).toHaveLength(12);
  days.forEach((x, k) => expect(Math.abs(x - months[k]), `month ${k + 1}`).toBeLessThanOrEqual(2));
});

test('r270b 4: nothing in either column moves from the first frame', async ({ page }) => {
  test.setTimeout(90_000);
  await photosLoad(page);
  const SELS = ['.sindex', '#compare-row', '#s-summary', '#hardiness', 'details[data-fold="s-photos"]', '#s-facts'];
  // Where Segoe UI is on the machine but its semibold face cannot be found by name (WebKit on Windows, which finds a
  // local() face by its family alone: r63u U1 lists the face as missing there), the six's semibold figures are set in
  // the system's Segoe UI Semibold, unscaled and about 6% wider, until the web font comes, and "2–35 DLI" takes two
  // lines (the compare row 912 -> 877 px). No reader's browser has that gap: Safari on a Mac and WebKit on Linux find
  // their faces by name, as Chromium and Firefox here do. There only, the web fonts are fetched once first, so their
  // arrival is not measured; the photographs are still held.
  const gap = await page.evaluate(async () => {
    const loads = async (src: string) => { try { await new FontFace('probe', src).load(); return true; } catch { return false; } };
    return (await loads("local('Segoe UI')")) && !(await loads("local('Segoe UI Semibold'), local('SegoeUI-Semibold')"));
  });
  if (gap) {
    await page.goto('/species/copiapoa-cinerea');
    await page.locator('html[data-ready]').waitFor({ state: 'attached', timeout: 60_000 });
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
  }
  await positionsFromStart(page, SELS);
  await page.goto('/species/copiapoa-cinerea');
  await page.locator('html[data-ready]').waitFor({ state: 'attached', timeout: 60_000 });
  // Every late source in: the fonts, and the photographs in the first screen's column; then two frames for the recorder.
  await page.waitForFunction(() => document.fonts.status === 'loaded' && [...document.querySelectorAll<HTMLImageElement>('.top img')].every((i) => i.complete));
  await page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  const { moves, frames } = await positionMoves(page);
  expect(frames, 'frames recorded').toBeGreaterThan(5);
  expect(moves.map((m) => `${m.sel} ${m.from.top} -> ${m.to.top}`)).toEqual([]);
});

test('r270b 5: the index stays in the window as the page scrolls; the column above it scrolls with the page', async ({ page }) => {
  await open(page);
  expect(await page.locator('.sindex').evaluate((e) => getComputedStyle(e).position)).toBe('sticky');
  // Far down the right column, the index is still in the window, under the bar; the photograph is not.
  await page.locator('#s-facts').scrollIntoViewIfNeeded();
  await expect(page.locator('.sindex')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.spgrid > .top .hero')).not.toBeInViewport();
  await expect(page.locator('.top dl.six')).not.toBeInViewport();
  expect(Math.round((await box(page, '.sindex')).y)).toBe(72);
});

test.describe('r270b 6: at 800 px', () => {
  test.use({ viewport: { width: 800, height: 900 } });
  test('one column, the tabs, every section open, no index or month columns', async ({ page }) => {
    await open(page);
    await expect(page.locator('.sindex')).toBeHidden();
    await expect(page.locator('nav.tabs')).toBeVisible();
    await expect(page.locator('.charts svg.mcols')).toBeHidden();
    for (const id of ROWS) expect(await page.locator(`details[data-fold="${id}"]`).evaluate((e) => (e as HTMLDetailsElement).open), id).toBe(true);
    const top = await box(page, '.spgrid > .top');
    expect((await box(page, '#s-summary')).y).toBeGreaterThan(top.y + top.height);
  });
});

test('r270b 7: every link in the index goes to something shown', async ({ page }) => {
  for (const slug of ['copiapoa-cinerea', 'welwitschia-mirabilis']) {
    await photosLoad(page);
    await page.goto(`/species/${slug}`);
    await page.locator('html[data-ready]').waitFor({ state: 'attached', timeout: 60_000 });
    const hrefs = await page.locator('nav.sindex a').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
    expect(hrefs.length, slug).toBeGreaterThan(5);
    for (const h of hrefs) await expect(page.locator(h), `${slug} ${h}`).toBeVisible();
  }
});

test('r270b 8: on a tall name card the six start and end where they do on a short one', async ({ page }) => {
  const at = async (slug: string) => {
    await photosLoad(page);
    await page.goto(`/species/${slug}`);
    await page.locator('html[data-ready]').waitFor({ state: 'attached', timeout: 60_000 });
    const hero = await box(page, '.spgrid > .top > .hero');
    const six = await box(page, '.top dl.six');
    return { card: (await box(page, '.top > .idcard')).height, gap: six.y - (hero.y + hero.height), end: six.y + six.height, sixH: six.height };
  };
  const short = await at('copiapoa-cinerea');
  const tall = await at('arctostaphylos-coloradensis');
  expect(tall.card - short.card, 'the name card taller').toBeGreaterThan(60);
  expect(Math.abs(tall.gap - short.gap), 'the six the same distance under the photograph').toBeLessThanOrEqual(1);
  expect(Math.abs(tall.sixH - short.sixH)).toBeLessThanOrEqual(1);
  // Its photograph's credit runs to two lines (cinerea's to one): the six end about 18 px lower, and still on the screen.
  for (const [k, v] of Object.entries({ short, tall })) expect(v.end, k).toBeLessThanOrEqual(720);
});

test.describe('r270b 9: with no script', () => {
  test.use({ javaScriptEnabled: false });
  test('the six\'s panel links are there for a reader without script', async ({ page }) => {
    await page.goto('/species/copiapoa-cinerea');
    await expect(page.locator('.top .sixpanel > summary').first()).toBeVisible();
  });
});
