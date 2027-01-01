/**
 * Round 450 (the owner's asks of 30 December 2026). Proves:
 *
 * 1. The More menu opens as five rows, all shown on a phone without scrolling; one group is open at a time; Tab meets the
 *    rows and an open group's links and nothing that is closed; the group holding the page being read is marked.
 * 2. "More ways to find a plant" on the front page lists the same ways as the menu, lies over the page so that nothing
 *    moves, and goes at Escape and at a press outside it.
 * 3. A species page on a phone: "What it is" begins within 400 px of the figures' end (it was 990); Add and the other verbs on one row; the comparison
 *    is a small button that opens the box where it stands, and is open on the next page. What the site is and Sow seed are in
 *    Cultivation.
 * 4. A wide screen's species page keeps the box open with its heading a heading, and has no small button.
 * 5. With scripts off, a menu's group and the comparison's button still open.
 *
 * 6. "Pick on a map" opens the map of regions at once, from the front page and from the menu, on a phone and a wide screen.
 *
 * On 62580788 all but 4 FAILED (4 holds that a wide screen is as it was): nineteen links in the menu, no "More ways", and the box, the lines on what the site is and
 * "none for this plant yet" between the figures and "What it is".
 */
import { test, expect, type Page } from '@playwright/test';
import { NO_STATE } from './helpers/folds';
import { menuGroup } from './helpers/menu';
import { servePhotos } from './r62w-shapes';

test.use({ serviceWorkers: 'block', locale: 'en-GB', storageState: NO_STATE });
test.beforeEach(async ({ page }) => { await servePhotos(page); });
const ready = (p: Page) => p.locator('html[data-ready]').waitFor({ state: 'attached' });
const PAGE = '/species/copiapoa-cinerea';
const top = (p: Page, sel: string) => p.locator(sel).first().evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY));

test('r450a 1: five rows, one group open at a time, and the page being read marked', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/browse'); await ready(page);
  await page.locator('#tabbar button.moretab').click();
  const rows = page.locator('#menu > a, #menu > details > summary');
  await expect(rows).toHaveText(['Find a plant', 'Your plants', 'Growers', 'Settings', 'About']);
  await expect(page.locator('#menu details[open]')).toHaveCount(0);
  await expect(rows.last()).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#menu summary.on')).toHaveText(['Find a plant']);
  // Tab: the close button, then the five rows, then round again.
  const at = () => page.evaluate(() => (document.activeElement as HTMLElement).textContent!.trim());
  await page.locator('#menu .menuhead button').focus();
  const seen: string[] = [];
  for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); seen.push(await at()); }
  expect(seen).toEqual(['Find a plant', 'Your plants', 'Growers', 'Settings', 'About', '×']);
  await menuGroup(page, 'Find a plant');
  await expect(page.locator('#menu a[aria-current="page"]')).toHaveText('Browse with filters');
  await menuGroup(page, 'Your plants');
  await expect(page.locator('#menu details[open] > summary')).toHaveText(['Your plants']);
  await page.locator('#menu a[href="/today"]').click();
  await expect(page).toHaveURL(/\/today$/);
  await expect(page.locator('#menu')).toHaveCount(0);
});

for (const [w, h] of [[390, 844], [1280, 800]] as const)
  test(`r450a 2: More ways to find a plant, over the page (${w} px)`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/'); await ready(page);
    const d = page.locator('#front-ways'), press = d.locator('summary'), list = d.locator('li a');
    await expect(press).toHaveText('More ways to find a plant');
    await expect(press).toBeInViewport({ ratio: 1 });
    await expect(list.first()).toBeHidden();
    const before = await top(page, '#front-proof');
    await press.click();
    await expect(list.first()).toBeVisible();
    expect(await top(page, '#front-proof'), 'nothing under it moved').toBe(before);
    const hrefs = await list.evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    for (const x of ['/browse', '/browse#map', '/houseplants', '/group', '/genus', '/family', '/region', '/views', '/compare', '/random']) expect(hrefs).toContain(x);
    // Each is on top where it is drawn, and a finger's height.
    for (const b of await list.evaluateAll((as) => as.map((a) => { a.scrollIntoView({ block: 'center' }); const r = a.getBoundingClientRect(); return { own: a.contains(document.elementFromPoint(r.left + 20, r.top + r.height / 2)), h: r.height }; }))) { expect(b.own).toBe(true); expect(b.h).toBeGreaterThanOrEqual(44); }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    await page.keyboard.press('Escape');
    await expect(list.first()).toBeHidden();
    await press.click(); await expect(list.first()).toBeVisible();
    await page.locator('#front-h').click({ position: { x: 2, y: 2 } }).catch(() => {});
    await expect(list.first()).toBeHidden();
  });

test('r450a 3: a species page on a phone, the plant before the reader\'s own', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(PAGE); await ready(page);
  const end = await page.locator('.top > .sixw').evaluate((e) => Math.round(e.getBoundingClientRect().bottom + scrollY));
  const card = await page.locator('#growers-card').evaluateAll((es) => es.reduce((n, e) => n + (e as HTMLElement).offsetHeight + 20, 0)); // drawn only where another test of the run posted a report
  expect((await top(page, 'section.whatsec, details[data-fold="s-summary"]')) - end - card).toBeLessThanOrEqual(400);
  for (const s of ['#stance', '#growers-card.none']) await expect(page.locator(s)).toBeHidden();
  const ys = await page.locator('#top-add .btn').evaluateAll((es) => es.filter((e) => (e as HTMLElement).offsetHeight).map((e) => { const r = e.getBoundingClientRect(); return Math.round(r.top + r.height / 2); }));
  expect(ys.length).toBe(4);
  expect(Math.max(...ys) - Math.min(...ys), 'one row').toBeLessThanOrEqual(4);
  await expect(page.locator('#top-add .btn.pri')).toHaveText('Add to my plants');
  // The comparison: a small button; pressed, the box where it stands.
  const box = page.locator('#set-beside'), press = box.locator('summary');
  await expect(box.locator('.kind').first()).toBeHidden();
  expect((await press.boundingBox())!.height).toBeLessThanOrEqual(44);
  const y = await top(page, '#set-beside');
  await press.click();
  await expect(box.locator('.kind')).toHaveText(['Outdoors', 'Greenhouse', 'Windowsill', 'Under lights']);
  await expect(box.locator('.kind').first()).toBeVisible();
  expect(await top(page, '#set-beside')).toBe(y);
  // Opened once, it is open on the next page; closed, it stays closed.
  await page.goto('/species/copiapoa-humilis'); await ready(page);
  await expect(box.locator('.kind').first()).toBeVisible();
  await press.click();
  await expect(box.locator('.kind').first()).toBeHidden();
  await page.goto(PAGE); await ready(page);
  await expect(box.locator('.kind').first()).toBeHidden();
  // In Cultivation: what the site is, and Sow seed.
  await page.locator('details[data-fold="s-cultivation"] > summary').click();
  await expect(page.locator('.what2')).toContainText('Any growing advice here comes from growers and named sources, never generated.');
  await expect(page.locator('#cult-sow').getByRole('link', { name: 'Sow seed' })).toBeVisible();
});

test('r450a 4: a wide screen keeps the box open, its heading a heading', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(PAGE); await ready(page);
  await expect(page.locator('#set-beside .kind').first()).toBeVisible();
  await page.locator('#set-beside h2').click();
  await expect(page.locator('#set-beside .kind').first()).toBeVisible();
  await expect(page.locator('#stance')).toBeVisible();
  await expect(page.locator('.what2')).toBeHidden();
  await expect(page.locator('.lead .acts .acts2 > .btn').first()).toHaveText('Sow seed');
});

test('r450a 5: with scripts off, the menu\'s groups and the comparison still open', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, storageState: NO_STATE, serviceWorkers: 'block', baseURL, viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  try {
    await p.goto('/about'); // JavaScript off, on purpose
    const det = p.locator('details.tabdet');
    await det.locator('> summary').click();
    const groups = det.locator('details.mgroup');
    await groups.first().locator('summary').click();
    await expect(det.locator('a[href="/browse"]')).toBeVisible();
    await det.locator('a[href="/browse"]').click();
    await expect(p).toHaveURL(/\/browse$/);
    await p.goto(PAGE); // JavaScript off, on purpose
    await expect(p.locator('#set-beside .kind').first()).toBeVisible(); // no script closes it
  } finally { await ctx.close(); }
});

for (const [w, h] of [[390, 844], [1280, 800]] as const)
  test(`r450a 6: "Pick on a map" opens the map of regions at once (${w} px)`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/'); await ready(page);
    await page.locator('#front-ways summary').click();
    await page.locator('#front-ways').getByRole('link', { name: 'Pick on a map' }).click();
    await expect(page).toHaveURL(/\/browse#map$/);
    const map = page.getByRole('dialog', { name: 'Where do they grow wild?' });
    await expect(map).toBeVisible();
    await expect(map.locator('.listcol')).toContainText('Southern Africa', { timeout: 20_000 });
    await map.getByRole('button', { name: 'Close the map' }).click();
    await expect(map).toBeHidden();
    await expect(page).toHaveURL(/\/browse$/);
    // From the same page, by the menu, again; and a choice there leads to its species, the map gone.
    await page.getByRole('button', { name: /^(Menu|More menu)$/ }).filter({ visible: true }).first().click();
    await menuGroup(page, 'Find a plant');
    await page.locator('#menu').getByRole('link', { name: 'Pick on a map' }).click();
    await expect(map).toBeVisible();
    await map.locator('a.go').click();
    await expect(map).toHaveCount(0);
    await expect(page).toHaveURL(/\/browse(\?.*)?$/);
  });
