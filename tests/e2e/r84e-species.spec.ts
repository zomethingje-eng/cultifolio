/**
 * Round eighty-four, agent E: the species page in the browser.
 *
 * 1. The climate chart at 360 and 320 px is drawn at its shown width, its labels at least 10 px tall (P1). FAILED on
 *    r84base: 4.9 and 4.3 px.
 * 2. On a desktop the four habitat figures fill their row (W3). FAILED on r84base: four of six 153 px tracks.
 * 3. On a phone the habitat in four figures is on the first screen, above the photographs (the owner's decision 3).
 *    FAILED on r84base: none.
 * 4. Paper opens the cultivation sheets, with a script and without one, and the screen is as it was after (W10, A11).
 *    FAILED on r84base: closed.
 * 5. Each map is tied to its caption (B8); "Where this page came from" shows that it opens (W7). FAILED on r84base.
 * 6. With scripts off, the unit switch that cannot work is not shown (A13). FAILED on r84base: shown, pressed.
 * 7. "Not checked" once per source on a page of refusals (A10). FAILED on r84base: the climate's three times.
 */
import { test, expect, type Page } from '@playwright/test';
import { NO_STATE } from './helpers/folds';
import { openSix, closeSix } from './helpers/six';

test.use({ serviceWorkers: 'block' });
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const quiet = (p: Page) => p.route(/img\.cultifolio\.com|inaturalist|wikimedia|staticflickr|api\.gbif\.org/, (r) => (r.request().resourceType() === 'image' ? r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }) : r.abort()));
const ready = (p: Page) => p.locator('html[data-ready]').waitFor({ state: 'attached' });

for (const width of [360, 320]) {
  test(`r84e 1: the climate chart at ${width} px is drawn at its width, its labels readable`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await quiet(page);
    await page.goto('/species/copiapoa-cinerea');
    await ready(page);
    const svg = page.locator('figure.climo svg');
    await svg.scrollIntoViewIfNeeded();
    // Drawn again at the measured width once the page has its scripts: the viewBox's width is the shown width less 20.
    await expect.poll(async () => svg.evaluate((s) => (s as SVGSVGElement).viewBox.baseVal.width)).toBeLessThan(width);
    const heights = await page.locator('figure.climo svg text.tick, figure.climo svg text.month, figure.climo svg text.extlab').evaluateAll((xs) => xs.map((x) => x.getBoundingClientRect().height));
    expect(heights.length).toBeGreaterThan(10);
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(10); // r84base: 4.9 px at 360, 4.3 at 320
    // The extremes' labels stay inside the chart.
    const box = await svg.boundingBox();
    for (const r of await page.locator('figure.climo svg text.extlab').evaluateAll((xs) => xs.map((x) => x.getBoundingClientRect().left))) expect(r).toBeGreaterThanOrEqual(box!.x);
  });
}

test('r84e 2: on a desktop the six habitat figures stand three by two, the year\'s reading under the chart', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await quiet(page);
  await page.goto('/species/copiapoa-cinerea');
  // Round 106: "Habitat in short" is the page's one row of the four figures (round 103: four in a row from 641 px); the
  // glance table and its season card are gone, the season's reading said under the chart.
  const cards = page.locator('section.hline dl > div');
  await expect(cards).toHaveCount(6);
  // Round 270 (UX-5 4.3): in the left column, 400 px, three by two (rounds 103 to 269: one row of six from 1,100 px).
  const boxes = await cards.evaluateAll((xs) => xs.map((x) => x.getBoundingClientRect()));
  const tops = [...new Set(boxes.map((b) => Math.round(b.top)))];
  expect(tops).toHaveLength(2);
  for (const row of [boxes.slice(0, 3), boxes.slice(3)]) {
    expect(new Set(row.map((b) => Math.round(b.top))).size).toBe(1);
    for (let i = 1; i < row.length; i++) expect(row[i].left).toBeGreaterThanOrEqual(row[i - 1].right - 1);
  }
  await expect(page.locator('.glance, .gcards, .gseason')).toHaveCount(0);
  await expect(page.locator('#year-lines')).toBeVisible();
});

test('r84e 3: on a phone the six habitat figures are on the first screen, before the brief @phone-only', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('cultifolio.stanceSeen', '1')); // round 358: a reader who has read what the site is
  await quiet(page);
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const line = page.locator('section.hline');
  await expect(line).toBeVisible();
  await expect(line.locator('dt')).toHaveText([/^Cold\b/, /^Heat\b/, /^Rain\b/, /^Light\b/, /^Air\b/, /^Ground\b/]); // round 114
  // Round 156 (the look hand-off's 50): each card's face, its line and its source; the cold floor's sentence in its panel.
  await expect(line.locator('dd').first()).toContainText('Average coldest night of the year'); // round 358's words; round 178 (69): the card leads with the mean, the cold floor in its sheet
  await expect(line.locator('dd').first()).toContainText('NASA POWER');
  await expect(await openSix(page, 'cold')).toContainText('1 night in 100 is colder');
  await closeSix(page, 'cold');
  // On a phone the six as tiles are on the first screen, before "Habitat in brief".
  const top = (await page.locator('dl.six').boundingBox())!.y;
  expect(top).toBeLessThan((await page.locator('#tabbar').boundingBox())!.y);
  expect(top).toBeLessThan((await page.locator('section.brief').boundingBox())!.y);
  // On a desktop it is shown too since round 103: the cards begin under the first screen there (y 753 at 1024 × 768 on
  // cultifolio.com); r103d holds it on a desktop's first screen.
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(line).toBeVisible();
});

test('r84e 4: paper opens the cultivation sheets, by the script and by the sheet alone, and the screen is as it was after', async ({ page }) => {
  await quiet(page);
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  const sheets = page.locator('details.acc');
  expect(await sheets.count()).toBeGreaterThan(2);
  // The print sheet alone (no script event): the bodies take room on paper.
  await page.emulateMedia({ media: 'print' });
  // Only an engine with `::details-content` (Chromium 131, Safari 18.4) can open a closed <details> from a style sheet;
  // Firefox prints through the event below (the merge: the owner's PC runs this spec in every engine).
  if (await page.evaluate(() => CSS.supports('selector(::details-content)'))) {
    const shown = await sheets.evaluateAll((xs) => xs.map((x) => x.querySelector('.body')!.getBoundingClientRect().height));
    for (const h of shown) expect(h).toBeGreaterThan(10); // r84base: 0, closed
  }
  await expect(page.locator('.lead .acts').first()).toBeHidden();
  await expect(page.locator('nav.tabs')).toBeHidden();
  // The script: opened for the print, closed after it.
  await page.evaluate(() => dispatchEvent(new Event('beforeprint')));
  expect(await sheets.evaluateAll((xs) => xs.every((x) => (x as HTMLDetailsElement).open))).toBe(true);
  for (const f of await page.locator('details.figures').all()) await expect(f).toHaveAttribute('open', ''); // round 106: the climate class's fold too
  await page.evaluate(() => dispatchEvent(new Event('afterprint')));
  await page.emulateMedia({ media: 'screen' });
  // Round 106: the first card is open at rest, and stays so; print closes only what it opened.
  expect(await sheets.evaluateAll((xs) => xs.map((x) => (x as HTMLDetailsElement).open))).toEqual([true, ...Array(await sheets.count() - 1).fill(false)]);
});

test('r84e 5: each map is described by its caption; the record of sources shows that it opens', async ({ page }) => {
  await quiet(page);
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  for (const [svg, words] of [['svg.map-world', 'Native range'], ['svg.map-region', 'Openly licensed records']] as const) {
    const id = await page.locator(`.mapbox ${svg}`).getAttribute('aria-describedby');
    expect(id).toBeTruthy();
    await expect(page.locator(`#${id}`)).toContainText(words);
  }
  const summary = page.locator('details.prov > summary');
  expect(await summary.evaluate((s) => getComputedStyle(s, '::before').content)).toMatch(/›/);
  await expect(summary.locator('.op')).toHaveText('open');
  await summary.click();
  await expect(summary.locator('.op')).toBeHidden();
});

test('r84e 6: with scripts off the unit switch is shown and works as a form (round 214; hidden from round 84 to 213)', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, storageState: NO_STATE });
  const page = await ctx.newPage();
  await page.goto('/species/copiapoa-cinerea');
  // Round 214 (the owner's rule of 6 December 2026, b): the switch is a form sent to /api/units, so it is shown and
  // works with scripts off (r84base: visible, "°C" pressed, doing nothing; rounds 84 to 213: hidden). The six's own
  // switch is pressed in r214b 5; this one returns to the year panel.
  const sw = page.locator('.htap form.useg');
  await expect(sw).toBeVisible();
  await expect(sw.locator('button[value="metric"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(sw.locator('input[name="back"]')).toHaveValue('/species/copiapoa-cinerea');
  const yp = page.locator('#year-panel form.useg');
  if (await yp.count()) await expect(yp.locator('input[name="back"]')).toHaveValue('/species/copiapoa-cinerea#year-panel');
  await expect(page.locator('section.hline dl > div').first()).toBeVisible();
  await expect(page.locator('.climo .mym')).toBeHidden(); // round 106: "Show in my months" needs scripts too
  await ctx.close();
});

test('r84e 7: on a page of refusals each source says "not checked" once', async ({ page }) => {
  await quiet(page);
  await page.goto('/species/refusia-testii');
  await ready(page);
  const text = await page.locator('article.species').innerText();
  // The climate's refusal: the mark under the name; the sheet and the climate section say what follows, not the word again.
  expect(text.match(/Climate not checked/g)?.length).toBe(1);
  expect(text.match(/not checked/gi)?.length).toBeLessThanOrEqual(4); // climate, photographs, the genus's summary, the records; r84base: 6
  // Round eighty-five (A16g): one word for one state, the mark's; the sections say what follows.
  await expect(page.locator('#climate-refused')).toContainText('No habitat climate shown.');
  await expect(page.locator('[data-fold="s-cultivation"] .note-slot')).toContainText('No sheet: there is no habitat climate to read one from');
  expect(text).not.toMatch(/not read\b/);
});
