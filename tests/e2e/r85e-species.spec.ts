/**
 * Round eighty-five, agent E: the species page in the browser. Each fails on r85base; how is said beside it.
 *
 * 1. B3, P3: on the short phones the reviews name (320 by 568, 320 by 700, 375 by 667, and 390 by 664), the habitat's four
 *    figures are on the first screen, above the tab bar, after the one primary action and before the secondary ones; the
 *    optional names and the classification fold into one line that opens. r85base: the line under the bar at 320 by 568.
 * 2. P4, B4, A16g: "Figures ›" and the DLI help take a finger's 44 by 44 px, and their line keeps its height. r85base: 51 by 19.
 * 3. W1, P1, C1, A1: an old name's line says whose verdict it is, never "the GBIF backbone accepts this species as".
 * 4. W5, A16e: the figures by month are twelve rows, the table whole on a desktop and on paper; print asks for the
 *    gallery's photographs. r85base: five rows of twelve months, cut at the scroll box.
 * 5. P6: at 200% text the chart's ticks do not meet and its labels are not cut at the left. r85base: overlapping.
 * 6. A20: with scripts off a phone shows the chart drawn for a phone, its words at least 9 px. r85base: 4.6 px.
 * 7. W13, S9: a page without GBIF's records says "not asked" where its records would be, and "Not compared". (The fixture
 *    has no such page; the words are the unit tests'.)
 */
import { test, expect, type Page } from '@playwright/test';
import { NO_STATE } from './helpers/folds';

test.use({ serviceWorkers: 'block' });
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const quiet = (p: Page) => p.route(/img\.cultifolio\.com|inaturalist|wikimedia|staticflickr|api\.gbif\.org/, (r) => (r.request().resourceType() === 'image' ? r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }) : r.abort()));
const ready = (p: Page) => p.locator('html[data-ready]').waitFor({ state: 'attached' });

for (const [width, height] of [[320, 568], [320, 700], [375, 667], [390, 664]]) {
  test(`r85e 1: at ${width} by ${height} the habitat's figures begin on the first screen, before the brief and the actions @phone-only`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('cultifolio.stanceSeen', '1')); // round 358: a reader who has read what the site is
    await page.setViewportSize({ width, height });
    await quiet(page);
    await page.goto('/species/copiapoa-cinerea');
    await ready(page);
    const line = page.locator('section.hline');
    await expect(line).toBeVisible();
    const bar = (await page.locator('#tabbar').boundingBox())!;
    // Round 156 (the look hand-off's 50): on a phone the photograph, the name and the chips, then the six as tiles, their
    // first row on the first screen; "Habitat in brief" and the actions follow them.
    const first = (await page.locator('dl.six > .card').first().boundingBox())!;
    // Round 379 (Design's reply 14): the quoted sentence stands over them, about 60 px. On these short phones how the page knows
    // begins above the bar and the tiles just under it (rounds 156 to 378: the tiles above it, or within 100 px at 320 by 568).
    if (height > 600) expect((await page.locator('#how-we-know').boundingBox())!.y).toBeLessThan(bar.y);
    expect(first.y, JSON.stringify({ first, bar })).toBeLessThan(bar.y + (height > 600 ? 20 : 145));
    const l = (await page.locator('dl.six').boundingBox())!;
    const br = (await page.locator('section.brief').boundingBox())!;
    expect(br.y).toBeGreaterThanOrEqual(l.y + l.height - 1);
    const add = (await page.locator('#top-add .btn.pri').boundingBox())!;
    expect(add.y).toBeGreaterThan(l.y + l.height);
    expect(add.y).toBeLessThan(br.y); // round 358 (Design's screen 04): the actions, then the brief; round 379: Add straight after the six
    // The family is in the trail over the name; the rest of the names and the facts are in "What it is".
    await expect(page.locator('.spcrumb')).toContainText('Cactaceae');
  });
}

test('r85e 2: each of the six is a control the size of its card under a finger, 44 px and more @phone-only', async ({ page }) => {
  await quiet(page);
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  // Round 156: "Figures ›" left the head; each card opens its own panel, and the whole card is its button.
  const card = page.locator('dl.six > .card').first();
  await card.scrollIntoViewIfNeeded(); // round 358: under what the site is, on a first visit
  const b = (await card.boundingBox())!;
  expect(b.width).toBeGreaterThanOrEqual(44);
  expect(b.height).toBeGreaterThanOrEqual(44);
  const hit = await page.evaluate(([x, y]) => (document.elementFromPoint(x, y) as HTMLElement | null)?.closest('.card')?.querySelector('button.open')?.textContent ?? null, [b.x + b.width / 2, b.y + b.height - 6]);
  expect(hit).toMatch(/^Cold\b/);
  await page.mouse.click(b.x + b.width / 2, b.y + b.height - 6);
  await expect(page.locator('dialog[open] #six-cold')).toBeVisible(); // round 358: its sheet
});

test("r85e 3: an old name's line says whose verdict it is, never that GBIF's backbone accepts the heading", async ({ page }) => {
  await quiet(page);
  await page.goto('/species/copiapoa-cinerea?was=Echinocactus%20cinereus');
  const line = page.locator('#was-synonym');
  await expect(line).toBeVisible();
  await expect(line).not.toContainText('accepts this species as'); // r85base: "is a synonym: the GBIF backbone accepts this species as Copiapoa cinerea"
  await expect(line).toContainText("Echinocactus cinereus is an older name of this species in GBIF's backbone, which files it under Copiapoa cinerea. Kew's World Checklist does not list it among this species' synonyms.");
  await expect(line.locator('i')).toHaveText('Copiapoa cinerea');
  // A page without a GBIF key: Kew's verdict, as before.
  await page.goto('/species/hesperocyparis-lusitanica?was=Cupressus%20lusitanica');
  await expect(page.locator('#was-synonym')).toContainText("Kew's World Checklist files it under Hesperocyparis lusitanica");
});

test('r85e 4: the figures by month are twelve rows, whole on a desktop and on paper; print asks for the gallery', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await quiet(page);
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  const yp = page.locator('#year-panel');
  await yp.getByRole('button', { name: 'Table', exact: true }).click(); // round 118: the year panel's Table
  await yp.getByRole('button', { name: 'Its months', exact: true }).click();
  const rows = yp.locator('table.wx tbody tr');
  await expect(rows).toHaveCount(12); // r85base: 5
  await expect(rows.first().locator('th[scope="row"]')).toHaveText('Jan'); // round 219 (84.4): the month is its row's header
  await expect(yp.locator('table.wx thead th')).toHaveText(['Month', 'Day °C', 'Night °C', 'Day to night °C', 'Rain mm', 'Light, DLI', 'Humidity, %', 'Dryness of the air, kPa', 'Wind m/s', 'Day h']); // round 118: SPECIES 19's columns
  const fits = () => yp.locator('.scroll-x').evaluate((e) => e.scrollWidth <= e.clientWidth + 1);
  expect(await fits()).toBe(true); // r85base: 1,430 px in 980
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  expect(await fits()).toBe(true);
  expect(await page.locator('article.species img[loading="lazy"]').count()).toBe(0); // each photograph asked for before the sheet
});

test('r85e 5: at 200% text the chart\'s ticks do not meet and its labels are not cut at the left @phone', async ({ page }) => {
  await quiet(page);
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  const fig = page.locator('figure.climo');
  await fig.scrollIntoViewIfNeeded();
  await expect.poll(() => fig.locator('svg').count()).toBe(1);
  // Each panel's ticks, top to bottom, do not overlap one another, and none starts left of the chart.
  await expect.poll(async () => fig.locator('svg').evaluate((svg) => {
    const box = svg.getBoundingClientRect();
    const ticks = [...svg.querySelectorAll('text.tick')].map((t) => t.getBoundingClientRect());
    let meet = 0;
    for (let i = 1; i < ticks.length; i++) { const a = ticks[i - 1], b = ticks[i]; if (Math.abs(a.left - b.left) < 40 && a.top < b.bottom && b.top < a.bottom) meet++; }
    const cut = ticks.filter((t) => t.left < box.left - 0.5).length;
    const small = Math.min(...ticks.map((t) => t.height));
    return { meet, cut, readable: small >= 12 };
  })).toEqual({ meet: 0, cut: 0, readable: true });
});

test('r85e 6: with scripts off a phone shows the chart drawn for a phone, its words readable', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, storageState: NO_STATE, viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block', locale: 'en-GB' });
  const page = await ctx.newPage();
  await page.goto('/species/copiapoa-cinerea');
  await page.locator('#one-chart-fold > summary').click(); // round 118: folded under the year panel; a <details> opens with scripts off
  const svg = page.locator('figure.climo svg:visible');
  await expect(svg).toHaveCount(1);
  await expect(svg).toHaveClass(/narrow/);
  const small = await svg.evaluate((s) => Math.min(...[...s.querySelectorAll('text.tick, text.month')].map((t) => t.getBoundingClientRect().height)));
  expect(small).toBeGreaterThanOrEqual(9); // r85base: 4.6 px, the 720-unit chart shrunk
  await ctx.close();
});
