/**
 * Round 405, in the browser: what layout and pressing prove.
 *
 * 1. /changes opens with its two short lists, the newest month alone is open, and an address that names a round in a folded
 *    month opens it, on arrival and from a link on the page.
 * 2. The rain sheet's first line says whose rain it is.
 * 3. In the example, the page is no wider than its window at 1200, 1280 and 1366 px (it ran 35 px past).
 * 4. The table's headings go with the rows while several are selected.
 * 5. The import's three samples stand apart, and a sentence beside a label on the Edit form is not in capitals.
 * 6. The side index marks the section being read once the one above has left the window.
 *
 * On a0e3518d, read from its code and not run there: each fails.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { openSix, closeSix } from './helpers/six';
import { allOpen } from './helpers/folds';
import { seedWait } from './helpers/pace';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });

async function example(page: Page) {
  await page.goto('/plants'); await ready(page);
  await page.click('#try-sample');
  await expect(page.locator('html[data-demo]')).toBeAttached({ timeout: 20_000 });
  await expect(page.locator('.rows > *')).toHaveCount(12, { timeout: seedWait() });
}

test('r405d 1: /changes, short lists first, months folded, a round\'s address opens its month @phone', async ({ page }) => {
  await page.goto('/changes'); await ready(page);
  await expect(page.locator('h1, h2').filter({ visible: true }).nth(1)).toHaveText('Do you need to check something?');
  await expect(page.locator('details.month[open]')).toHaveCount(1);
  await expect(page.locator('details.month').first()).toHaveAttribute('open', '');
  await page.goto('/changes#round-91'); await ready(page);
  await expect(page.locator('#round-91 h3')).toBeInViewport();
  await page.goto('/changes'); await ready(page);
  await page.locator('details.month').first().evaluate((d: HTMLDetailsElement) => { d.open = false; });
  await page.locator('.short a[href="#round-392"]').first().click();
  await expect(page.locator('#round-392 h3')).toBeInViewport();
});

test('r405d 2: the rain sheet begins with whose rain it is @phone', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const sheet = await openSix(page, 'rain');
  // The first paragraph after the sheet's own head.
  await expect(sheet.locator('p:not(.shead)').first()).toHaveText('Rain where it grows wild, not a measure for a pot.');
  await closeSix(page, 'rain');
  await expect(page.locator('section.hline .hfrom')).toContainText("The rain is the habitat's, not a measure for a pot.");
});

test('r405d 3 and 4: the example\'s top bar fits, and the headings go while selecting', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  await example(page);
  for (const width of [1200, 1280, 1366]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ['', '/species/copiapoa-cinerea']) {
      if (path) { await page.goto(path); await ready(page); await expect(page.locator('html[data-demo]')).toBeAttached(); }
      expect(await page.evaluate(() => { const b = document.querySelector('#topbar')!; return Math.max(document.documentElement.scrollWidth - innerWidth, b.scrollWidth - b.clientWidth); }), `${width} ${path}`).toBeLessThanOrEqual(0);
    }
    await page.goto('/plants'); await ready(page);
  }
  await expect(page.locator('.rowhead')).toBeVisible();
  await page.locator('#select-several').click();
  await expect(page.locator('#select-toggle')).toHaveText('Done selecting');
  await expect(page.locator('.rowhead')).toBeHidden();
});

test('r405d 5: samples apart in the import, and no sentence in capitals on the Edit form', async ({ page }) => {
  await page.goto('/plants/import'); await ready(page);
  await page.click('#imp-mode-csv');
  await page.locator('#imp-file').setInputFiles({ name: 'p.csv', mimeType: 'text/csv', buffer: Buffer.from('Number,Name\nA1,Copiapoa cinerea\nA2,Copiapoa humilis\nA3,Hoodia gordonii\n') });
  const eg = page.locator('#map-eg-name > span');
  await expect(eg).toHaveCount(3);
  expect(await eg.evaluateAll((s) => s.map((e) => getComputedStyle(e, '::before').content))).toEqual(['none', '"· "', '"· "']);
  await example(page);
  await page.locator('.rows a[href^="/plants/"]').first().click();
  await page.waitForURL(/\/plants\/[^/]+$/); await ready(page);
  await page.locator('.idcard .cardmenu > button').click();
  await page.locator('#card-menu').getByRole('menuitem', { name: 'Edit', exact: true }).click();
  const hints = page.locator('.editform label .hint');
  await expect(hints.first()).toBeAttached();
  expect(new Set(await hints.evaluateAll((s) => s.map((e) => getComputedStyle(e).textTransform)))).toEqual(new Set(['none']));
});

test('r405d 6: the index marks the section being read', async ({ page, context }) => {
  await allOpen(context);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const hrefs = await page.locator('nav.sindex a').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
  let tried = 0;
  for (const [i, href] of hrefs.entries()) {
    if (!i) continue;
    // The section's heading 220 px down the window, the one above gone from it.
    const ok = await page.evaluate(([a, b]) => {
      const el = document.querySelector(b)!; window.scrollTo({ top: scrollY + el.getBoundingClientRect().top - 220, behavior: 'instant' });
      return document.querySelector(a)!.getBoundingClientRect().top < 0 && Math.abs(el.getBoundingClientRect().top - 220) < 3 && innerHeight + scrollY < document.documentElement.scrollHeight - 2;
    }, [hrefs[i - 1], href]);
    if (!ok) continue;
    tried++;
    await expect(page.locator('nav.sindex a.on'), href).toHaveAttribute('href', href);
  }
  expect(tried).toBeGreaterThan(2);
});
