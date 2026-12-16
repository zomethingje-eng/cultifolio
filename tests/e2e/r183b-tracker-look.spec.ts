/**
 * r183b: the tracker's look, drawn (round 183; the review hand-off's 76, its page components).
 *
 * 1. In the example at 390 by 844, after a move inside the app, the bar is one line ("Example collection. Nothing here is
 *    kept." and Leave), My plants has no third line about the example, its spaces are a select on the view switch's row,
 *    and the first plant starts higher than before the round (76.6, 76.12). Both figures are in the record.
 * 2. A plant's menu is three groups with hairlines, Delete in the warning colour; on a phone the whole menu is above the
 *    tab bar (76.10, 76.19).
 * 3. The small chart on a plant's page has a key: habitat days, habitat nights, this space held at its figure, and the
 *    months (76.9, 76.11).
 * 4. On a desktop, a plant with the species' photograph and none of its own shows it in a 320 px square beside the name,
 *    not stretched across the page (76.3).
 * 5. The first-run card: "Add a plant" ("Add your first plant" since round 274) filled as every primary action is
 *    (the ink until round 268, the accent since), and "Show the example collection" a site button with a 1 px
 *    solid edge, not the browser's 2 px outset (76.4, 76.8, 76.15).
 *
 * On 91563a7: 1 FAILED (the bar was the whole paragraph with two buttons on every page, My plants said "kept nowhere" a
 * third time, the spaces were a row of chips, the first plant lower: the figure is in docs/REVIEW-ROUND-183.md); 2 FAILED
 * (no separator, Delete in the ink, the last three items under the tab bar on a phone); 3 FAILED (no key); 4 FAILED (the
 * photograph 1,080 px wide over the card); 5 FAILED (the accent's green, and a 2 px outset grey button).
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready, addPlant } from './helpers/smoke';
import { allowWrites, seedWait, SEED_REQUESTS, WEBKIT_MS_PER_REQUEST } from './helpers/pace';

test.use({ serviceWorkers: 'block' });
const DAY = 86_400_000;
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
/** Where the first plant row started at 390 by 844 in the example after one move, on 91563a7 (measured 4 December 2026; 437 with the round). */
const BEFORE_Y = 635;
const plant = (id: string, no: string, loc: string | null): Row[] =>
  Object.entries({ acc: no, taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', ...(loc ? { locationId: loc } : {}) }).map(([f, v]) => ['accession', id, f, v] as Row);
async function seed(page: Page) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, [
    ['location', 'gh', 'name', 'Glasshouse'], ['location', 'gh', 'type', 'greenhouse'], ['location', 'gh', 'floorC', 5], ['location', 'gh', 'floorHeld', true],
    ['location', 'b2', 'name', 'Bench 2'], ['location', 'b2', 'type', 'bench'], ['location', 'b2', 'parentId', 'gh'],
    ...plant('p1', '2026-0001', 'b2')
  ], Date.now() - 5 * DAY, 'r183bbbbbbbbb001');
}

test('r183b 1: in the example on a phone, one line of bar, the spaces a select, and the first plant higher @phone', async ({ page }) => {
  test.setTimeout(150_000);
  allowWrites(2 * SEED_REQUESTS * WEBKIT_MS_PER_REQUEST);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/plants'); await ready(page);
  await page.click('#try-sample');
  await expect(page.locator('html[data-demo]')).toBeAttached({ timeout: 20_000 });
  await expect(page.locator('.rows > *')).toHaveCount(12, { timeout: seedWait() });
  await expect(page.locator('#demobar')).toContainText('An example collection,'); // the first page says it whole
  await page.locator('#tabbar a[href="/today"]').click();
  await expect(page).toHaveURL(/\/today/);
  await page.locator('#tabbar a[href="/plants"]').click();
  await expect(page).toHaveURL(/\/plants$/);
  await expect(page.locator('.rows > *')).toHaveCount(12, { timeout: seedWait() });
  const bar = page.locator('#demobar');
  await expect(bar).toHaveText(/^\s*Example collection\. Nothing here is kept\.\s*Leave\s*$/);
  const lb = (await page.locator('#demo-leave').boundingBox())!, bb = (await bar.boundingBox())!;
  expect(bb.height).toBeLessThanOrEqual(50 + 8); // round 256 (93.9.2): as before, and the 4 px above and below that keep Leave inside the bar
  for (const [inner, outer] of [[lb.x - bb.x, 'left'], [bb.x + bb.width - lb.x - lb.width, 'right'], [lb.y - bb.y, 'top'], [bb.y + bb.height - lb.y - lb.height, 'bottom']] as const) expect(inner, `Leave inside the bar, ${outer}`).toBeGreaterThanOrEqual(4);
  await expect(page.getByRole('button', { name: 'Leave the example' })).toBeVisible();
  await expect(page.locator('#storage-notice')).toHaveCount(0);
  await expect(page.locator('#plants-space')).toBeVisible();
  const row = await page.locator('.listbar').boundingBox();
  for (const sel of ['#plants-space', '.listbar .viewsw', '#plants-sort']) { // round 274: the sort joined the row, Select went to the list's foot
    const b = (await page.locator(sel).boundingBox())!;
    expect(Math.abs(b.y + b.height / 2 - (row!.y + row!.height / 2)), sel).toBeLessThanOrEqual(4); // one row
  }
  const y = (await page.locator('.rows > *').first().boundingBox())!.y + (await page.evaluate(() => scrollY));
  test.info().annotations.push({ type: 'first plant y', description: String(Math.round(y)) });
  console.log(`r183b 1: the first plant starts at y ${Math.round(y)} (before: ${BEFORE_Y})`);
  expect(y).toBeLessThan(BEFORE_Y);
});

test("r183b 2: a plant's menu in three groups, Delete in the warning colour, all of it above the tab bar on a phone @phone", async ({ page }) => {
  await seed(page);
  await page.goto('/plants/2026-0001'); await ready(page);
  await page.locator('.idcard .cardmenu > button').click();
  const menu = page.locator('#card-menu');
  await expect(menu.locator('hr[role=separator]')).toHaveCount(2);
  const [bad, red] = await page.evaluate(() => [getComputedStyle(document.getElementById('menu-remove')!).color, (() => { const p = document.createElement('p'); p.style.color = 'var(--bad)'; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c; })()]);
  expect(bad).toBe(red);
  const tab = await page.locator('#tabbar').boundingBox();
  const last = (await page.locator('#menu-remove').boundingBox())!;
  const vh = page.viewportSize()!.height;
  if (tab && tab.y < vh) expect(last.y + last.height).toBeLessThanOrEqual(tab.y + 1); // on a phone: above the bar, unscrolled
  else expect(last.y + last.height).toBeLessThanOrEqual(vh);
});

test('r183b 3: the small chart has a key and its months', async ({ page }) => {
  await seed(page);
  await page.goto('/plants/2026-0001'); await ready(page);
  const key = page.locator('#cmp-key');
  await expect(key).toContainText('habitat days');
  await expect(key).toContainText('habitat nights');
  await expect(key).toContainText(/this space, held at 5(\.0)?\s°C/);
  await expect(key).toContainText('January to December');
  await expect(page.locator('#compare-card svg text')).toHaveCount(12);
});

test("r183b 4: on a desktop the species' photograph is a 320 px square beside the name", async ({ page }) => {
  test.skip(page.viewportSize()!.width < 900, 'a desktop width');
  await page.addInitScript(() => { try { localStorage.setItem('cultifolio.prefs', JSON.stringify({ referencePhotos: true })); sessionStorage.setItem('cultifolio.backupNudgeHidden', '1'); } catch { /* fine */ } });
  await page.route(/(img\.cultifolio\.com|inaturalist-open-data\.s3\.amazonaws\.com)\//, (r) => r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }));
  await page.goto('/plants/new?species=Copiapoa%20cinerea&key=5384013'); await ready(page);
  await addPlant(page);
  const img = page.locator('.hero img.spthumb');
  await expect(img).toBeVisible();
  const b = (await img.boundingBox())!;
  expect(Math.round(b.width)).toBe(320);
  expect(Math.round(b.height)).toBe(320);
  const card = (await page.locator('.idcard').boundingBox())!;
  expect(card.x).toBeGreaterThanOrEqual(b.x + b.width); // beside it, not over it
  expect(card.y).toBeLessThan(b.y + b.height);
  await expect(page.locator('.hero.sp .cred')).toHaveText('Species photograph · add your own'); // round 274b: the label over it,
  await expect(page.locator('.hero.sp #sp-credit')).toBeAttached(); // the credit on its line under it (rule 4)
});

test('r183b 5: the first-run card: a filled main action, and a site button for the example', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  // The card is drawn once the collection has opened, after the page is ready (the merge gate: read before it was there).
  // Round 274 (UX-5 6.1): the card's main action is the page's own "Add your first plant", the site's filled button.
  await expect(page.locator('#first-add')).toBeVisible();
  // Filled as every primary action is: round 268's look fills them with the accent, as board 29 draws this one.
  const [way, ink] = await page.evaluate(() => [getComputedStyle(document.querySelector('#first-add')!).backgroundColor, (() => { const p = document.createElement('p'); p.style.color = 'var(--accent)'; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c; })()]);
  expect(way).toBe(ink);
  const s = await page.locator('#try-sample').evaluate((e) => { const c = getComputedStyle(e); return { style: c.borderTopStyle, width: c.borderTopWidth, radius: parseFloat(c.borderTopLeftRadius) }; });
  expect(s.style).toBe('solid');
  expect(s.width).toBe('1px');
  expect(s.radius).toBeGreaterThan(0);
});
