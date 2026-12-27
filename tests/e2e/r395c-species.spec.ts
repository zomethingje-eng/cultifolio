/**
 * Round 395 (docs/REVIEW-ROUND-395.md; the outside reviews of 24 December 2026), in the browser, on Maihueniopsis
 * domeykoensis (4 records, a zone stored by its build) and Copiapoa cinerea. Proves:
 *
 * 1. A page of 4 records names no zone and no RHS band: under its name, in "How cold it gets", in its text, its head and its
 *    structured data. Where the zone stood it says "4 records: too few for a zone"; the temperatures stay, with "from 4
 *    records". Its map's Mediterranean biome is set against its desert climate. With scripts off the same.
 * 2. A link inside a figure's sheet to a place on the page closes the sheet and lands there, the focus with it; a sheet
 *    opened again starts at its top.
 * 3. On a phone the month table's heading row and its months both stay in sight as it is scrolled, with the habitat's month
 *    under the reader's, and the fade at its right edge does not move with it; the one chart opens in the same months as the panel above it, and the climate class names the hemisphere.
 * 4. The index beside a wide page is in the page's order as drawn, and marks the section under the bar at each heading.
 * 5. Outdoors asks for the reader's own coldest night where the location's averages are compared, and answers with it.
 *
 * On af98cffc: 1 FAILED ("10b"), 2 FAILED (the sheet stayed open over the page), 3 FAILED (the heading row scrolled out of sight;
 * the one chart in the habitat's months), 4 FAILED (The year marked at How cold it gets), 5 FAILED (no such button).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';
import { allOpen, NO_STATE } from './helpers/folds';
import { growsIn } from './helpers/hemisphere';
import { openSix } from './helpers/six';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });
const FEW = '/species/maihueniopsis-domeykoensis', FULL = '/species/copiapoa-cinerea';
const ZONE = /USDA zone \d|zone \d+[ab]\b|RHS H\d|\bH\d[abc]?\b/;

test('r395c 1: four records name no zone, and keep every temperature @phone', async ({ page, browser, baseURL }) => {
  const html = await (await page.request.get(FEW)).text();
  expect(html.replace(/<script(?![^>]*ld\+json)[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ')).not.toMatch(ZONE);
  expect(html).toMatch(/<meta name="description" content="[^"]*4 wild spots: too few for a zone/);
  await page.goto(FEW); await ready(page);
  await expect(page.locator('.idcard')).toContainText('4 wild spots: too few for a zone');
  await expect(page.locator('dl.six .m-cold')).toContainText('from 4 wild spots');
  await page.locator('#hard-t').scrollIntoViewIfNeeded();
  if (!(await page.locator('#zone-few').isVisible())) await page.locator('#hard-t').click();
  await expect(page.locator('#zone-few')).toContainText('4 wild spots: too few for a zone');
  await expect(page.locator('#zone-few-why a')).toHaveAttribute('href', '/about/how#zone-few');
  await expect(page.locator('#hardiness')).toContainText('Lowest night on record');
  await expect(page.locator('main')).not.toContainText(ZONE);
  await expect(page.locator('#eco-desert')).toHaveText("The map draws these places as Mediterranean. The climate read here is a desert's.");
  const ctx = await browser.newContext({ javaScriptEnabled: false, storageState: NO_STATE, baseURL });
  const off = await ctx.newPage();
  await off.goto(FEW);
  await expect(off.locator('.idcard')).toContainText('4 wild spots: too few for a zone');
  await expect(off.locator('main')).not.toContainText(ZONE);
  await ctx.close();
  await page.goto(FULL); await ready(page); // a page of many records keeps its zone
  await expect(page.locator('main')).toContainText(ZONE);
  await expect(page.locator('main')).not.toContainText('too few for a zone');
});

test('r395c 2: a link in a figure\'s sheet closes it and lands on its place; a sheet opens at its top @phone', async ({ page }) => {
  await page.goto(FULL); await ready(page);
  await openSix(page, 'ground');
  const link = page.locator('dialog[open] a[href^="#"]').first();
  const id = (await link.getAttribute('href'))!.slice(1);
  await link.click();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.locator(`#${id}`)).toBeInViewport();
  expect(new URL(page.url()).hash).toBe(`#${id}`);
  expect(await page.evaluate((i) => { const t = document.getElementById(i)!, a = document.activeElement; return !!a && a !== document.body && (t === a || t.contains(a)); }, id), 'the focus is there').toBe(true);
  await openSix(page, 'cold');
  const top = () => page.locator('dialog[open] .panel').evaluate((e) => e.scrollTop);
  await page.locator('dialog[open] .panel').evaluate((e) => { e.scrollTop = 400; });
  await expect.poll(top).toBeGreaterThan(0);
  await page.keyboard.press('Escape');
  await openSix(page, 'cold');
  expect(await top()).toBe(0);
});

test('r395c 3: one calendar, and the headings of the month table in sight as it is scrolled @phone', async ({ page, context }) => {
  await allOpen(context); await growsIn(context, 'n');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(FULL); await ready(page);
  const yp = page.locator('#year-panel');
  await yp.getByRole('button', { name: 'Table', exact: true }).click();
  const first = yp.locator('table.bymonth tbody th').first();
  await expect(first).toHaveText('Jan, Jul there');
  const box = yp.locator('.scroll-x', { has: page.locator('table.bymonth') });
  const left = () => first.evaluate((e) => Math.round(e.getBoundingClientRect().left));
  const was = await left();
  await box.evaluate((e) => { e.scrollLeft = 200; });
  await expect.poll(() => box.evaluate((e) => e.scrollLeft)).toBeGreaterThan(100);
  // Design's reply 18: the box slides, never the page, and it stops with whole columns beside the months, at its end too.
  const cut = () => box.evaluate((e) => {
    const ths = [...e.querySelectorAll('thead th')].map((t) => t.getBoundingClientRect()), edge = ths[0].right;
    return ths.slice(1).filter((t) => t.left < edge - 1.5 && t.right > edge + 1.5).length;
  });
  await expect.poll(cut).toBe(0);
  await box.evaluate((e) => { e.scrollLeft = e.scrollWidth; });
  await expect.poll(cut).toBe(0);
  expect(await page.evaluate(() => { window.scrollTo(300, window.scrollY); const x = window.scrollX; window.scrollTo(0, window.scrollY); return x; }), 'the page slides sideways').toBe(0);
  expect(Math.abs((await left()) - was)).toBeLessThanOrEqual(1);
  // Down to December: the heading row is still at the top of the box, over the figures, and the box is within the window.
  await box.evaluate((e) => { e.scrollTop = e.scrollHeight; e.scrollIntoView({ block: 'end' }); });
  const at = await box.evaluate((e) => { const b = e.getBoundingClientRect(), h = e.querySelector('thead th:nth-child(4)')!.getBoundingClientRect(), d = e.querySelector('tbody tr:last-child')!.getBoundingClientRect(), top = document.elementFromPoint(b.left + 200, h.top + h.height / 2); return { off: Math.round(h.top - b.top), head: !!top?.closest('thead'), dec: d.bottom <= b.bottom + 1, tall: b.height, win: innerHeight }; });
  expect(at).toMatchObject({ off: 0, head: true, dec: true });
  expect(at.tall).toBeLessThan(at.win - 150);
  await page.locator('#one-chart-fold > summary').click();
  await expect(page.locator('figure.climo .cal')).toHaveText("Your months, northern hemisphere: the habitat's moved by six");
  await page.locator('#climate-class-fold > summary').click();
  await expect(page.locator('#climate-class')).toContainText('southern hemisphere');
});

test('r395c 4: the index is in the page\'s order and marks the section at the bar', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(FULL); await ready(page);
  const hrefs = await page.locator('nav.sindex a').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
  const tops = await page.evaluate((hs) => hs.map((h) => document.querySelector(h)!.getBoundingClientRect().top), hrefs);
  expect(tops, hrefs.join(' ')).toEqual([...tops].sort((a, b) => a - b));
  const heads: Array<[string, string]> = [['hard-t', '#hardiness'], ['s-climate', '#s-climate'], ['s-habitat', '#s-habitat']];
  for (const [id, href] of heads) {
    await page.evaluate((i) => document.getElementById(i)!.scrollIntoView(), id);
    await expect(page.locator('nav.sindex a.on')).toHaveAttribute('href', href);
  }
  // A press on the index shows the section with its heading, not the lines under it.
  await page.locator('nav.sindex a[href="#hardiness"]').click();
  await expect(page.locator('#hard-t')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('nav.sindex a.on')).toHaveAttribute('href', '#hardiness');
});

test('r395c 5: your own coldest night outdoors, asked for and answered in the box @phone', async ({ page }) => {
  await page.route('**/api/site-climate**', (r) => r.fulfill({ status: 503, body: '' }));
  await page.goto(FEW); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await page.locator('#set-beside [data-kind=outdoors]').click();
  await page.locator('#where-cold input').fill('-4');
  await page.locator('#where-cold button[type=submit]').click();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.locator('#set-beside-answer')).toHaveText(/^Your garden's coldest night, −4\s°C, is .* than the average coldest night of the year where it grows wild \([^)]*, from 4 wild spots\)/);
  await expect(page.locator('.toast')).toContainText('Saved: Garden, coldest −4.0 °C.');
  await expect(page.locator('#set-beside [data-kind=outdoors]')).toHaveAttribute('aria-pressed', 'true');
});

test('r395c 6: the page never slides sideways, with a scrollbar in the window', async ({ page }) => {
  // Round 396: the photograph, the tabs and the bands were as wide as the window, its scrollbar with it, and the page slid 8 px
  // in a narrow window or a zoomed one (47006675: 8 at 390, 860 and 900). A phone has no such scrollbar.
  for (const width of [320, 390, 700, 860, 900, 1100, 1160, 1161, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(FEW); await ready(page);
    expect(await page.evaluate(() => { window.scrollTo(300, 0); const x = window.scrollX; window.scrollTo(0, 0); return x; }), `${width} px`).toBe(0);
  }
});
