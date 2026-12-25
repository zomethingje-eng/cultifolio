/**
 * Round 219 (docs/REVIEW-ROUND-219.md; the review hand-off's round 84, keys and screen readers), in the browser. Proves:
 *
 * 1. After adding a plant by keyboard, Tab leaves the toast and does not come back to it, and the toast times out (84.2);
 *    Escape from the page hides a toast with an action.
 * 2. The '+' sheet at a phone's width is a modal dialog (84.12): the page behind is inert, Tab stays in it, Escape and its
 *    Close button close it, and focus goes back to '+'.
 * 3. "On this page" moves the keyboard's place to the section's heading (84.3).
 * 4. At 400% zoom (320 x 256) the top bar does not push the page sideways, with a collection open (84.9).
 * 5. The month table has a row heading per month and says what each range is (84.4); the compare page gives its figures
 *    in a table and names each line at its end (84.11).
 * 6. Add with no name says what is missing and puts the cursor in the name (84.21).
 * 7. "/" goes to the search unless turned off in Settings (84.25).
 * 8. Names start with what is shown (84.22): the units switch, a gallery link; the 404's second search and /about/data's
 *    table region have names of their own; the plants list is a list (84.24); the night line is dashed; the lows chart's
 *    name is short.
 * 9. Without script, the buttons that need it are not shown (84.26).
 * 10. A phone's photo viewer has Previous and Next buttons (84.10).
 *
 * On 58b80db (in a worktree made for it): FAILED (see the record: each test's first failing line).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready, addPlant } from './helpers/smoke';
import { addAndWait } from './helpers/added';
import { NO_STATE } from './helpers/folds';

test.use({ serviceWorkers: 'block' });
test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => { try { localStorage.setItem('cultifolio.persistAfterFirst', '1'); sessionStorage.setItem('cultifolio.backupNudgeHidden', '1'); } catch { /* fine */ } });
});

const inToast = (page: Page) => page.evaluate(() => !!document.activeElement?.closest('.toastregion, .toast'));
const ADD = '/plants/new?species=Copiapoa%20cinerea&key=5384013';

test('r219b 1: after adding a plant by keyboard, Tab leaves the toast for good and it times out; Escape hides one', async ({ page }) => {
  await page.clock.install();
  await page.goto(ADD);
  await ready(page);
  const add = page.getByRole('button', { name: /^Add/ });
  await expect(add).toBeEnabled(); // once the form has read the collection and the address's name
  await add.focus();
  await addAndWait(page, () => page.keyboard.press('Enter'));
  await ready(page);
  const toast = page.locator('.toast');
  await expect(toast).toBeVisible();
  let left = false;
  const back: number[] = [];
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press('Tab');
    const here = await inToast(page);
    if (!here && (await page.evaluate(() => document.activeElement !== document.body))) left = true;
    else if (here && left) back.push(i);
  }
  expect(left).toBe(true);
  expect(back).toEqual([]); // once out, Tab went on down the page and never came round to the toast again
  await page.clock.fastForward(40_000);
  await expect(toast).toBeHidden();

  // Escape from the page, not from inside the toast, hides a toast with an action.
  await page.goto(ADD);
  await ready(page);
  await addPlant(page);
  await expect(toast).toBeVisible();
  await page.locator('h1').first().click();
  await page.keyboard.press('Escape');
  await expect(toast).toBeHidden();
});

test('r219b 2: at a phone\'s width the + sheet holds Tab, makes the page inert, and closes by Escape or Close', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/plants');
  await ready(page);
  const plus = page.locator('#topbar a.addbtn');
  await plus.click();
  const sheet = page.locator('#addways');
  await expect(sheet).toBeVisible();
  await expect(sheet).toHaveAttribute('aria-modal', 'true');
  await expect(page.locator('main')).toHaveAttribute('inert', '');
  await expect(page.locator('#topbar')).toHaveAttribute('inert', '');
  await expect(sheet.locator('a').first()).toBeFocused();
  for (let i = 0; i < 9; i++) {
    await page.keyboard.press(i % 3 === 2 ? 'Shift+Tab' : 'Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('#addways'))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(plus).toBeFocused();
  await expect(page.locator('main')).not.toHaveAttribute('inert', '');
  await plus.click();
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(sheet).toHaveCount(0);
  await expect(plus).toBeFocused();
});

test('r219b 3: an "On this page" link takes the keyboard to the section\'s heading', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  // Round 270 (UX-5 4.3): from 900 px the index of sections at the left is the page's "On this page"; under it, the row.
  const nav = (page.viewportSize()?.width ?? 1280) >= 900 ? 'nav.sindex' : 'nav.tabs[aria-label="Sections"]';
  const link = page.locator(`${nav} a[href="#s-cultivation"]`);
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#s-cultivation$/);
  await expect.poll(() => page.evaluate(() => { const a = document.activeElement; return !!a && /^H[23]$/.test(a.tagName) && !!(a.id === 's-cultivation' || a.closest('#s-cultivation')); })).toBe(true);
  await page.keyboard.press('Tab');
  expect(await page.evaluate((n) => !!document.activeElement?.closest(n), nav)).toBe(false); // on into the section, not the next link in the row
});

test('r219b 4: at 400% zoom (320 x 256) no page scrolls sideways, with a collection open', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto(ADD);
  await ready(page);
  await addPlant(page);
  const plant = new URL(page.url()).pathname;
  await page.setViewportSize({ width: 320, height: 256 });
  for (const p of ['/', '/plants', plant, '/species/copiapoa-cinerea', '/about/how']) {
    await page.goto(p);
    await ready(page);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over, p).toBeLessThanOrEqual(0);
  }
});

test('r219b 5: the month table heads each row with its month and says what a range is; compare gives its figures in a table', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  const t = page.locator('table.bymonth');
  await expect(t.locator('tbody th[scope="row"]')).toHaveCount(12);
  // Round 256: what a cell holds is the paragraph the table is described by (a caption as wide as the table was cut at a
  // phone's edge); the caption names the table.
  await expect(t).toHaveAttribute('aria-describedby', 'bymonth-what');
  await expect(page.locator('#bymonth-what')).toContainText('the 10th to 90th percentile across them');
  await expect(t.locator('caption')).toHaveText('Habitat climate by month');
  const pp = t.locator('.pp').first();
  if (await pp.count()) expect(await pp.textContent()).toContain('10th to 90th percentile');

  await page.goto('/compare?s=copiapoa-cinerea,copiapoa-humilis');
  await ready(page);
  await page.locator('details.figs > summary').first().click(); // round 396: the figures drawn are folded under their chart
  const tbl = page.getByRole('region', { name: 'The year, overlaid: the figures' }).locator('table');
  await expect(tbl.locator('tbody tr')).toHaveCount(12);
  await expect(tbl.locator('caption')).toContainText('CHELSA');
  await expect(tbl.locator('thead th')).toHaveCount(5); // the month, then each species' high and low
});

test('r219b 6: Add with no name says what is missing and puts the cursor in the name', async ({ page }) => {
  await page.goto('/plants/new');
  await ready(page);
  const add = page.getByRole('button', { name: /^Add/ }).first();
  await expect(add).toBeEnabled();
  await add.click();
  await expect(page.getByRole('alert').filter({ hasText: 'Type a name first' })).toBeVisible();
  await expect(page.locator('#species-name')).toBeFocused();
  await expect(page).toHaveURL(/\/plants\/new$/);
  await page.locator('#species-name').fill('Copiapoa cinerea');
  await expect(page.getByRole('alert').filter({ hasText: 'Type a name first' })).toHaveCount(0);
});

test('r219b 7: "/" goes to the search, and not once turned off in Settings', async ({ page }) => {
  await page.goto('/plants');
  await ready(page);
  await page.locator('h1').first().click();
  await page.keyboard.press('/');
  await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).toBe('INPUT');
  await page.goto('/settings');
  await ready(page);
  const box = page.locator('#pref-slash');
  await expect(box).toBeChecked();
  await box.uncheck();
  await page.goto('/plants');
  await ready(page);
  await page.locator('h1').first().click();
  // A listener added after the app's sees the key once the app has had it, and whether the app took it.
  await page.evaluate(() => window.addEventListener('keydown', (e) => { if (e.key === '/') (window as unknown as { r219: boolean }).r219 = e.defaultPrevented; }, { once: true }));
  await page.keyboard.press('/');
  await expect.poll(() => page.evaluate(() => (window as unknown as { r219?: boolean }).r219)).toBe(false);
  expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe('INPUT');
});

test('r219b 8: names start with what is shown; landmarks named apart; the plants are a list; night dashed; a short chart name', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  await expect(page.getByRole('button', { name: /^°C · mm, Celsius and millimetres$/ }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: /^°F · in, Fahrenheit and inches$/ }).first()).toBeVisible();
  const ph = page.locator('a.ph').first();
  if (await ph.count()) {
    const credit = ((await ph.locator('.pcr').textContent()) ?? '').trim();
    const tag = (await ph.locator('.tag').count()) ? 'cultivated, ' : '';
    expect(await ph.getAttribute('aria-label')).toMatch(new RegExp('^' + (tag + credit).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  const night = page.locator('path.line.night').first();
  if (await night.count()) expect(await night.evaluate((e) => getComputedStyle(e).strokeDasharray)).not.toBe('none');
  const lows = page.locator('title#lows-title');
  if (await lows.count()) expect(((await lows.textContent()) ?? '').split(' ').length).toBeLessThan(14);

  await page.goto('/about/data');
  await ready(page);
  await expect(page.getByRole('region', { name: 'Licences', exact: true })).toHaveCount(1);
  await expect(page.getByRole('region', { name: 'The licences, part by part' })).toHaveCount(1);
  await expect(page.locator('a.under, a[href="#on-device"]')).toHaveCount(0); // on /about/how, below

  await page.goto('/about/privacy'); // round 260: the list it links into is Privacy's own page
  await ready(page);
  expect(await page.locator('a[href="#on-device"]').first().evaluate((e) => getComputedStyle(e).textDecorationLine)).toContain('underline');

  await page.goto('/no-such-page-r219');
  await ready(page);
  await expect(page.getByRole('search', { name: 'Search from this page' })).toHaveCount(1);

  await page.goto(ADD);
  await ready(page);
  await addPlant(page);
  await page.goto('/plants');
  await ready(page);
  await expect(page.locator('ul.rows > li.accline')).toHaveCount(1);
  await expect(page.getByRole('list').getByRole('listitem')).not.toHaveCount(0);
});

test('r219b 9: without script, the buttons that need it are not shown', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, storageState: NO_STATE, baseURL });
  const page = await ctx.newPage();
  try {
    await page.goto('/species/copiapoa-cinerea');
    const shown = await page.locator('button[type="button"]:not(.tw)').evaluateAll((bs) => bs.filter((b) => (b as HTMLElement).offsetParent !== null).length);
    expect(shown).toBe(0);
    await expect(page.locator('h1').first()).toBeVisible();
  } finally {
    await ctx.close();
  }
});

test('r219b 10: on a phone the photo viewer has Previous and Next buttons', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto(ADD);
  await ready(page);
  await addPlant(page);
  const jpeg = async (fill: string) => Buffer.from(await page.evaluate((f) => { const c = document.createElement('canvas'); c.width = 64; c.height = 48; const x = c.getContext('2d')!; x.fillStyle = f; x.fillRect(0, 0, 64, 48); return c.toDataURL('image/jpeg', 0.9).split(',')[1]; }, fill), 'base64');
  await page.locator('input[type=file][multiple]').first().setInputFiles([{ name: 'a.jpg', mimeType: 'image/jpeg', buffer: await jpeg('#3a7') }, { name: 'b.jpg', mimeType: 'image/jpeg', buffer: await jpeg('#a73') }]);
  await expect(page.locator('button.heroimg')).toBeVisible({ timeout: 15_000 });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('button.heroimg').click();
  const lb = page.locator('.lb');
  await expect(lb).toBeVisible();
  const next = lb.locator('[data-ctl="next-bar"]'), prev = lb.locator('[data-ctl="prev-bar"]');
  await expect(next).toBeVisible();
  await expect(prev).toBeVisible();
  const at = lb.locator('[aria-live="polite"]');
  const first = await at.textContent();
  await next.click();
  await expect(at).not.toHaveText(first ?? '');
  await prev.click();
  await expect(at).toHaveText(first ?? '');
});
