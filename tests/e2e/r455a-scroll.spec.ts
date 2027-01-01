/**
 * Round 455 (docs/REVIEW-ROUND-455.md; an outside check of how the site scrolls, 31 December 2026), in the browser. Proves:
 *
 * 1. On a phone, the "From growers" and "Cultivation" chips, and an address of either section, lead to the quiet line that
 *    stands for a section with nothing in it, under no bar, and the chip stays marked.
 * 2. The page behind an open sheet stays where it is: End, PageDown and the wheel move nothing, and closing keeps the place.
 * 3. Back closes a sheet and keeps the place; the next Back leaves the page.
 * 4. Two filters ticked in the filter sheet are kept when Back closes it, and when its own button does; the next Back leaves.
 * 5. Back closes the region map over the filter sheet, then the sheet.
 * 6. A link in a sheet to a place on the page lands there, and Back from it is the page as it was.
 * 7. Closing "+" keeps the place, by Escape and by its button; Back closes it.
 * 8. "/" and Tab into the top bar move no page.
 * 9. Compare, three plants swiped to the end on a phone: every row's label is whole at the left, and the strip of names
 *    reaches the table's edge.
 * 10. "How the rule decides" lands with its heading in sight, under no bar.
 * 11. A chip pressed by keyboard brings its section to the top of the window, and folding that section leaves its chip marked.
 *
 * A press on the bar is a press where it is drawn: `click()` first scrolls what it presses clear of the page's scroll
 * padding, which moves the page by itself.
 *
 * The photograph is one in the middle of the window: focus given back to a link under the bar moves the page by design (r62a).
 *
 * On 0f03ea2f: 1 to 5 and 7 to 11 FAILED; 6 passes there too, and is kept because the sheet's own step in the history now comes between.
 */
import { test, expect, type Locator, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { servePhotos } from './r62w-shapes';
import { NO_STATE } from './helpers/folds';

test.use({ serviceWorkers: 'block', viewport: { width: 500, height: 850 } });
const QUIET = '/species/refusia-testii', NO_CLIMATE = '/species/hesperocyparis-lusitanica', FULL = '/species/copiapoa-cinerea', PHOTOS = '/species/welwitschia-mirabilis';
const y = (page: Page) => page.evaluate(() => Math.round(scrollY));
const top = (l: Locator) => l.evaluate((e) => Math.round(e.getBoundingClientRect().top));
const press = async (page: Page, l: Locator) => { const b = (await l.boundingBox())!; await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
const back = (page: Page) => page.evaluate(() => history.back());
const sheet = (page: Page) => page.locator('dialog[open]');
/** The page scrolled to a place, and standing there. */
const at = async (page: Page, to: number) => { await page.evaluate((v) => scrollTo(0, v), to); await expect.poll(() => y(page)).toBeGreaterThan(to / 2); return y(page); };
/** The page is still for a quarter of a second: a scroll that should not come has had its time. */
const still = (page: Page) => page.evaluate(() => new Promise<void>((done) => { let was = scrollY, n = 0; const f = () => { n = scrollY === was ? n + 1 : 0; was = scrollY; if (n > 15) done(); else requestAnimationFrame(f); }; f(); }));
const inSight = (l: Locator) => l.evaluate((e) => { const r = e.getBoundingClientRect(), x = document.elementFromPoint(r.x + 8, r.y + 4); return r.top >= 0 && r.bottom <= innerHeight && !!x && (e.contains(x) || x.contains(e)); });

test.describe('sections closed, as a first visit has them', () => {
  test.use({ storageState: NO_STATE });

  test('r455a 1: a chip and an address lead to the line that stands for an empty section', async ({ page }) => {
    for (const [path, id, line] of [[NO_CLIMATE, 's-cultivation', '#cultivation-quiet'], [QUIET, 's-growers', '#growers-quiet']]) {
      await page.goto(path); await ready(page);
      // Round 457: in a run on one server r191b and r193b post reports to this page, and then its Cultivation is no empty section.
      // Round 458: the guides come after the page, so the line can stand for a moment before the section takes its stead: both are waited for.
      if (line === '#cultivation-quiet') {
        await page.waitForLoadState('networkidle');
        if (!(await page.locator(line).count())) { await expect(page.locator('.cfold:not(.quiet) #s-cultivation')).toBeAttached(); continue; }
      }
      await expect(page.locator(line)).toBeVisible();
      const chip = page.locator(`nav.tabs a[href="#${id}"]`);
      await chip.focus();
      await page.keyboard.press('Enter');
      await expect.poll(() => inSight(page.locator(line)), line).toBe(true);
      await still(page);
      expect(await top(page.locator(line)), line).toBeLessThan(400);
      await expect(chip).toHaveClass(/\bon\b/);
      await page.goto('about:blank');
      await page.goto(`${path}#${id}`); await ready(page);
      await expect.poll(() => inSight(page.locator(line)), `${line} by its address`).toBe(true);
      await page.mouse.wheel(0, 1); // no press holds the mark now: the place alone says it
      await still(page);
      await expect(chip).toHaveClass(/\bon\b/);
    }
  });
});

const photo = (page: Page) => page.locator('#s-photos a.ph, [data-fold="s-photos"] a.ph').first();
test('r455a 2: the page behind a sheet stays still', async ({ page }) => {
  await servePhotos(page);
  const kinds: Array<[string, () => Promise<void>]> = [
    [PHOTOS, async () => { await photo(page).evaluate((e) => (e as HTMLElement).focus({ preventScroll: true })); await page.keyboard.press('Enter'); }],
    ['/browse?view=list', () => press(page, page.locator('.phonebar .filters'))],
    [FULL, async () => { const b = page.locator('button#six-btn-air'); await b.evaluate((e) => (e as HTMLElement).focus({ preventScroll: true })); await page.keyboard.press('Enter'); }]
  ];
  for (const [path, open] of kinds) {
    await page.goto(path); await ready(page);
    if (path === PHOTOS) await photo(page).evaluate((e) => e.scrollIntoView({ block: 'center' }));
    else await at(page, 120);
    await still(page);
    const was = await y(page);
    await open();
    await expect(sheet(page)).toBeVisible();
    await page.locator('dialog[open] button[aria-label=Close]').focus();
    for (const k of ['End', 'PageDown', 'PageDown']) { await page.keyboard.press(k); await still(page); }
    await page.mouse.move(250, 12); // over the dimmed page
    await page.mouse.wheel(0, 600);
    await still(page);
    expect(await y(page), `${path}, behind`).toBe(was);
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toHaveCount(0);
    await still(page);
    expect(await y(page), `${path}, closed`).toBe(was);
  }
});

test('r455a 3: Back closes a sheet, and the next leaves', async ({ page }) => {
  await page.goto('/genus/Copiapoa'); await ready(page);
  await page.goto(FULL); await ready(page);
  const was = await at(page, 120);
  await page.locator('button#six-btn-air').evaluate((e) => (e as HTMLElement).focus({ preventScroll: true }));
  for (const close of [() => back(page), () => page.keyboard.press('Escape'), () => back(page)]) {
    await page.keyboard.press('Enter');
    await expect(sheet(page)).toBeVisible();
    await expect.poll(() => page.evaluate(() => (history.state as Record<string, { layers?: string[] }>)?.['sveltekit:states']?.layers?.length)).toBe(1);
    await close();
    await expect(sheet(page)).toHaveCount(0);
    await expect(page.locator('body')).not.toHaveAttribute('data-sveltekit-replacestate');
    await still(page);
    expect(new URL(page.url()).pathname).toBe(FULL);
    expect(await y(page)).toBe(was);
    await expect(page.locator('button#six-btn-air')).toBeFocused();
  }
  await back(page);
  await expect(page).toHaveURL(/\/genus\/copiapoa$/i);
});

const ticks = (page: Page) => page.locator('dialog[open] #bv-rail input[type=checkbox][name=life]');
test('r455a 4: filters ticked in the sheet are kept when Back closes it', async ({ page }) => {
  for (const close of [() => back(page), () => page.locator('#bv-show').click()]) {
    await page.goto('/about'); await ready(page);
    await page.goto('/browse?view=list'); await ready(page);
    await press(page, page.locator('.phonebar .filters'));
    await expect(sheet(page)).toBeVisible();
    await ticks(page).nth(0).click();
    await expect(page).toHaveURL(/life=/);
    const one = page.url();
    await ticks(page).nth(1).click(); // life forms are any of them: the second widens the first
    await expect.poll(() => page.url()).not.toBe(one);
    const two = page.url();
    await expect(sheet(page)).toBeVisible();
    await expect.poll(() => page.locator('body').getAttribute('data-sveltekit-replacestate')).not.toBeNull(); // the sheet's step is back
    await close();
    await expect(sheet(page)).toHaveCount(0);
    await still(page);
    expect(page.url()).toBe(two);
    await expect(page.locator('.phonebar .filters')).toHaveText('Filters (1)'); // one filter, of two values
    await back(page);
    await expect(page).toHaveURL(/\/about$/);
  }
});

test('r455a 5: Back closes the region map, then the filter sheet under it', async ({ page }) => {
  await page.goto('/about'); await ready(page);
  await page.goto('/browse?view=list'); await ready(page);
  await press(page, page.locator('.phonebar .filters'));
  await page.locator('dialog[open]').getByRole('button', { name: 'Pick regions on a map' }).click();
  await expect(page.locator('dialog.picker[open]')).toBeVisible();
  await back(page);
  await expect(page.locator('dialog.picker[open]')).toHaveCount(0);
  await expect(page.locator('dialog.sheet[open]')).toBeVisible();
  await back(page);
  await expect(sheet(page)).toHaveCount(0);
  await expect(page).toHaveURL(/\/browse\?view=list$/);
  await back(page);
  await expect(page).toHaveURL(/\/about$/);
});

test('r455a 6: a link in a sheet lands on the page, and Back returns', async ({ page }) => {
  await page.goto('/about'); await ready(page);
  await page.goto(FULL); await ready(page);
  const was = await at(page, 120);
  await page.locator('button#six-btn-ground').evaluate((e) => (e as HTMLElement).focus({ preventScroll: true }));
  await page.keyboard.press('Enter');
  await page.locator('dialog[open]').getByRole('link', { name: /Where it grows wild/ }).click();
  await expect(sheet(page)).toHaveCount(0);
  await expect(page).toHaveURL(/#ground$/);
  await expect.poll(() => page.locator('#ground').evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight / 2; })).toBe(true);
  await back(page);
  await expect(page).toHaveURL(new RegExp(`${FULL}$`));
  await expect.poll(() => y(page)).toBe(was);
  await back(page);
  await expect(page).toHaveURL(/\/about$/);
});

test('r455a 7: closing "+" keeps the place, and Back closes it', async ({ page }) => {
  await page.goto('/about'); await ready(page);
  await page.goto('/about/questions'); await ready(page);
  const was = await at(page, 900), ways = page.locator('#addways');
  for (const close of [() => page.keyboard.press('Escape'), () => press(page, ways.getByRole('button', { name: 'Close' })), () => back(page)]) {
    await press(page, page.locator('#topbar a.addbtn'));
    await expect(ways).toBeVisible();
    await close();
    await expect(ways).toHaveCount(0);
    await still(page);
    expect(await y(page)).toBe(was);
    expect(new URL(page.url()).pathname).toBe('/about/questions');
  }
  await back(page);
  await expect(page).toHaveURL(/\/about$/);
});

test('r455a 8: "/" and Tab into the top bar move no page', async ({ page, browserName }) => {
  for (const width of [500, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/about/questions'); await ready(page);
    const was = await at(page, 900);
    if (width > 960) {
      await page.keyboard.press('/');
      await expect(page.locator('#topbar .site-search input')).toBeFocused();
      await still(page);
      expect(await y(page), '"/"').toBe(was);
      await page.keyboard.press('Escape');
    }
    if (browserName === 'webkit') continue; // Tab passes over links there unless the reader sets it
    await page.locator('#topbar a').first().evaluate((e) => (e as HTMLElement).focus({ preventScroll: true }));
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement?.closest('#topbar'))).toBe(true);
      await still(page);
      expect(await y(page), `Tab ${i + 1} at ${width} px, on ${await page.evaluate(() => document.activeElement?.textContent?.trim())}`).toBe(was);
    }
  }
});

test('r455a 9: Compare keeps its labels and its strip of names through the swipe', async ({ page }) => {
  for (const width of [390, 500]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/compare?s=copiapoa-cinerea,copiapoa-humilis,welwitschia-mirabilis'); await ready(page);
    const t = page.locator('.cmp');
    expect(await t.evaluate((e) => e.scrollWidth - e.clientWidth), 'there is a third plant to swipe to').toBeGreaterThan(60);
    await t.evaluate((e) => { scrollTo(0, e.getBoundingClientRect().top + scrollY + 500); e.scrollLeft = e.scrollWidth; });
    await expect(page.locator('.pinnames')).toHaveClass(/\bon\b/);
    await still(page);
    const got = await page.evaluate(() => {
      const c = document.querySelector('.cmp')!, box = c.getBoundingClientRect(), cell = [...document.querySelectorAll('.cmp .row .cell')].map((e) => Math.round(e.getBoundingClientRect().right));
      return { left: Math.round(box.left), labels: [...new Set([...c.querySelectorAll('.row > .rowlab')].map((e) => Math.round(e.getBoundingClientRect().left)))], cells: Math.max(...cell), strip: Math.round(document.querySelector('.pinrow')!.getBoundingClientRect().right), names: [...document.querySelectorAll('.pinrow span')].map((e) => Math.round(e.getBoundingClientRect().left)), heads: [...document.querySelectorAll('.cmp .head .cell')].map((e) => Math.round(e.getBoundingClientRect().left)), wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    expect(got.labels, `labels at ${width} px`).toEqual([got.left]);
    expect(Math.abs(got.strip - got.cells), `the strip ends at ${got.strip}, the table at ${got.cells}`).toBeLessThanOrEqual(1);
    got.names.forEach((n, i) => expect(Math.abs(n - got.heads[i])).toBeLessThanOrEqual(1));
    expect(got.wide).toBeLessThanOrEqual(0);
  }
});

test('r455a 10: "How the rule decides" lands with its heading in sight', async ({ page }) => {
  await page.goto(PHOTOS); await ready(page);
  await page.getByRole('link', { name: 'How the rule decides' }).filter({ visible: true }).first().focus();
  await page.keyboard.press('Enter');
  const head = page.locator('details#s-climate > summary');
  await expect(page.locator('details#s-climate')).toHaveAttribute('open', '');
  await still(page);
  expect(await inSight(head)).toBe(true);
});

test('r455a 11: a chip by keyboard brings its section to the top, and folding it leaves the chip marked', async ({ page }) => {
  await page.goto(FULL); await ready(page);
  await expect(page.locator('#s-related')).toBeAttached();
  const chip = page.locator('nav.tabs a[href="#s-related"]'), row = page.locator('details:has(#s-related) > summary');
  await chip.focus();
  await page.keyboard.press('Enter');
  await still(page);
  expect(await top(row), 'under the bars, not low on the screen').toBeLessThan(200);
  await expect(chip).toHaveClass(/\bon\b/);
  // By its address, where no press holds the mark.
  await page.goto('about:blank');
  await page.goto(`${FULL}#s-related`); await ready(page);
  await expect(chip).toHaveClass(/\bon\b/);
  await row.evaluate((e) => (e as HTMLElement).focus({ preventScroll: true }));
  await page.keyboard.press('Enter');
  await expect(page.locator('details:has(#s-related)')).not.toHaveAttribute('open', /.*/);
  await still(page);
  await page.mouse.wheel(0, 1);
  await still(page);
  await expect(chip).toHaveClass(/\bon\b/);
});
