/**
 * Round 396 (the outside reviews of 24 December 2026). Proves, in the browser:
 * 1. the search box's rows name their sources, on a phone too; Back keeps the words typed; a line that said the last words
 *    matched nothing goes as soon as others are typed;
 * 2. an older name two species share says so, and Enter opens the list, not the first of them;
 * 3. "Look up a plant" puts the cursor in the search box, and is a link to it without scripts; the clause on growers'
 *    reports stands while there are none;
 * 4. the front page's headline clears the plant's card at every width from 900 to 1,200 px;
 * 5. Settings takes a town first, answers under it with its region, country and hemisphere, and says whose months are read;
 * 6. Compare has the height, the records and the rain by month, and three plants still slide nothing at 390 px;
 * 7. the about pages' row fades at its edge, wherever it is scrolled.
 * On af98cffc FAILED, read from its code: no source in the rows, the box emptied on choosing a row, Enter on the first of
 * two; the first door led to the day's plant; the headline 32 px under the card at 1,020 px; the coordinates first; no
 * such rows or chart; the fade drawn inside the row, moving with it.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { NO_STATE } from './helpers/folds';

const hit = (slug: string, name: string, more = {}) => ({ key: `k${slug.length}`, slug, name, family: 'Cactaceae', climate: 'ok', low: 4.4, rain: 1166, yr: 'winter', photos: 3, ...more });
// The service worker asks once it controls the page, past the page's own route: the context's is met by both.
async function answers(page: Page, by: (q: string) => object[]) {
  await page.context().route('**/api/suggest?**', (r) => r.fulfill({ json: [] }));
  await page.context().route('**/api/search?**', (r) => r.fulfill({ json: by(new URL(r.request().url()).searchParams.get('q') ?? '') }));
}

test('r396c 1: the rows name their sources, Back keeps the words, and a stale "no match" goes @phone', async ({ page }) => {
  await answers(page, (q) => (q === 'zzzz' ? [] : [hit('copiapoa-cinerea', 'Copiapoa cinerea')]));
  await page.goto('/'); await ready(page);
  const box = page.locator('#search');
  await box.fill('zzzz');
  await expect(page.locator('#search-note')).toContainText('No name in the reference matches “zzzz”');
  let release: () => void = () => {};
  const held = new Promise<void>((r) => (release = r));
  await page.context().route('**/api/search?q=copi**', async (r) => { await held; await r.fulfill({ json: [hit('copiapoa-cinerea', 'Copiapoa cinerea')] }); });
  await box.fill('copi');
  await expect(page.locator('#search-note')).toHaveText(''); // before the answer to the new words has come
  release();
  const row = page.locator('#search-s0');
  await expect(row.locator('.sub')).toContainText(/record low .* of rain a year/);
  await expect(page.locator('.frontsearch .foot .srcs')).toHaveText('Lows NASA POWER · rain CHELSA');
  await expect(page.locator('.frontsearch .foot .srcs')).toBeVisible();
  await row.click();
  await expect(page).toHaveURL(/\/species\/copiapoa-cinerea/);
  await page.goBack();
  await expect(page.locator('#search')).toHaveValue('copi');
  await page.locator('#search').focus();
  await expect(page.locator('#search-s0')).toBeVisible();
});

test('r396c 2: an older name of two species: the box says so, and Enter opens the list', async ({ page }) => {
  await answers(page, () => [hit('maxillaria-aggregata', 'Maxillaria aggregata', { syn: ['Dendrobium aggregatum'] }), hit('dendrobium-lindleyi', 'Dendrobium lindleyi', { syn: ['Dendrobium aggregatum'] })]);
  await page.goto('/'); await ready(page);
  await page.locator('#search').fill('Dendrobium aggregatum');
  await expect(page.locator('#search-note')).toHaveText('“Dendrobium aggregatum” is an older name of more than one species here. Choose the one you mean.');
  await page.locator('#search').press('Enter');
  await expect(page).toHaveURL(/\/search\?q=Dendrobium%20aggregatum$/);
});

test('r396c 3: "Look up a plant" is the search box; growers\' reports are said to be opening @phone', async ({ page, browser, baseURL }) => {
  await page.goto('/'); await ready(page);
  await page.locator('#front-look-up').click();
  await expect(page.locator('#search')).toBeFocused();
  await expect(page.locator('#search')).toBeInViewport();
  const none = await page.locator('#front-growers').getByText('Reports are just opening. None published yet.').count();
  await expect(page.locator('.under .free', { hasText: "No grower's report is published yet." })).toHaveCount(none);
  const ctx = await browser.newContext({ baseURL, javaScriptEnabled: false, storageState: NO_STATE });
  try {
    const p = await ctx.newPage();
    await p.goto('/');
    await expect(p.locator('#front-look-up')).toHaveAttribute('href', '#search');
  } finally { await ctx.close(); }
});

test('r396c 4: the headline clears the card beside it at every width', async ({ page }) => {
  await page.goto('/'); await ready(page);
  await expect(page.locator('#front-today')).toBeVisible();
  for (const width of [900, 999, 1000, 1030, 1057, 1099, 1100, 1200]) {
    await page.setViewportSize({ width, height: 800 });
    const gap = await page.evaluate(() => {
      const card = document.querySelector('#front-today')!.getBoundingClientRect();
      return card.left - Math.max(...[...document.querySelectorAll('#front-h span')].map((s) => { const r = document.createRange(); r.selectNodeContents(s); return r.getBoundingClientRect().right; }));
    });
    expect(gap, `${width} px`).toBeGreaterThan(8);
  }
});

test('r396c 5: Settings: the town first, its answer under it, and the hemisphere it gives @phone', async ({ page }) => {
  await page.route('**/api/forecast?**', (r) => r.abort());
  await page.route('**/api/place?**', (r) => r.fulfill({ json: { places: [{ name: 'Melbourne, Victoria, Australia', lat: -37.814, lon: 144.963 }], credit: 'Places from OpenStreetMap' } }));
  await page.goto('/settings#site'); await ready(page);
  await expect(page.locator('#site-lat')).toBeHidden();
  await expect(page.locator('#pref-hemi').getByRole('radio')).toHaveCount(3);
  await page.fill('#site-town-q', 'melbourne');
  await page.getByRole('button', { name: 'Find', exact: true }).click();
  await page.getByRole('button', { name: 'Melbourne, Victoria, Australia' }).click();
  await expect(page.locator('#site-said')).toHaveText('Saved on this device.');
  const set = page.locator('#site-set');
  await expect(set).toContainText('Set: Melbourne, Victoria, Australia (southern hemisphere)');
  const [town, said] = [(await page.locator('#site-town-q').boundingBox())!, (await page.locator('#site-said').boundingBox())!];
  expect(said.y - (town.y + town.height)).toBeLessThan(40);
  await expect(page.locator('#pref-hemi')).toContainText('Your months follow the southern hemisphere, read from this location.');
  await expect(page.locator('#pref-hemi').getByRole('radio')).toHaveCount(0);
  await page.reload(); await ready(page);
  await expect(set).toContainText('Melbourne, Victoria, Australia (southern hemisphere)');
  await page.locator('#pref-hemi').getByRole('button', { name: 'clear the location' }).click();
  await expect(page.locator('#pref-hemi').getByRole('radio')).toHaveCount(3);
  await expect(set).toHaveCount(0);
});

test('r396c 6: Compare: the height, the records, the rain by month, and nothing slides @phone', async ({ page }) => {
  await page.goto('/compare?s=copiapoa-humilis,welwitschia-mirabilis,copiapoa-cinerea'); await ready(page);
  const row = (name: string) => page.locator('.factrow', { hasText: name }).locator('.cell');
  await expect(row('Wild spots its climate is read from').first()).toHaveText(/^from \d+ wild spots?in \d+ grid cells?/);
  await expect(row('Elevation where it grows')).toHaveCount(3);
  await expect(page.locator('#cmp-not')).toHaveText('Fog, dew and shade are not measured.');
  await expect(page.locator('#cmp-rain svg text.endlab')).toHaveText(['C. humilis', 'C. cinerea']);
  // Design's reply 18: each chart's twelve months closed under it, both alike.
  await expect(page.locator('details.figs:not([open]) > summary')).toHaveText([/^The figures drawn/, /^The figures drawn/]);
  for (const k of [0, 1]) await page.locator('details.figs > summary').nth(k).click();
  await expect(page.locator('#cmp-rain-table')).toBeVisible();
  await expect(page.locator('#cmp-rain-table tbody tr')).toHaveCount(12);
  await expect(page.locator('#cmp-rain-table tbody tr').first().locator('td').first()).toHaveText(/^[\d.]+\s(mm|in)$/);
  for (const width of [390, 640]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => { window.scrollTo(300, 0); const x = window.scrollX; window.scrollTo(0, 0); return x; }), `${width} px`).toBe(0);
  }
});

test('r396c 7: the about pages\' row fades at its edge, and not across a link once scrolled', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/about/how'); await ready(page);
  const nav = page.locator('#about-pages');
  const mask = () => nav.evaluate((e) => { const s = getComputedStyle(e) as CSSStyleDeclaration & { webkitMaskImage?: string }; return { mask: s.maskImage || s.webkitMaskImage || 'none', inside: getComputedStyle(e, '::after').content }; });
  await nav.evaluate((e) => { e.scrollLeft = 60; });
  await expect.poll(async () => (await mask()).mask).toContain('linear-gradient');
  expect((await mask()).inside).toBe('none');
  await nav.evaluate((e) => { e.scrollLeft = e.scrollWidth; });
  await expect.poll(async () => (await mask()).mask).toBe('none');
});
