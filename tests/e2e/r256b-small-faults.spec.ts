/**
 * r256b: round 256, the UX hand-off's rounds 93 (ten small faults), 95 (browse's list on a phone) and 98 (the hemisphere
 * before the months), as drawn.
 *
 * 1. (93.1) A species page's Table view at 390 px: the page is no wider than the screen; the table's sentence is the
 *    paragraph it is described by.
 * 2. (93.2) The line under the figures has no link whose whole text is "How".
 * 3. (93.3) A species with no habitat climate: the band under "Its habitat" holds why, and no empty band follows it.
 * 4. (93.4, 95.5) Browse's list at 1280 px: the table inside its column, nine columns; at 390 px a row is three lines
 *    (at most 170 px for a name on one line), Compare at least 44 x 44, and a species with no habitat climate says the
 *    climate cell's words once in its run.
 * 5. (93.5, 93.6, 93.8, 93.9, 93.10) The example collection: the batches table's headers aligned as their cells; a log
 *    row's Edit and Remove level, Remove a word, at 390 and 1280 px; Today's two clauses parted by " · "; at 390 px no
 *    title cut beside the Example pill and the tile reads "· you"; "Add a plant" in My plants' head.
 * 6. (93.7, 98) The report form from memory: the foot as sentences with nothing chosen; the hemisphere asked after the
 *    coldest night and before the months; Preview with none chosen brings it into view.
 *
 * On 7f636624: 1 FAILED (560 px wide); 2 FAILED ("How"); 3 FAILED (the fold in the white band); 4 FAILED (1316 px, nine
 * labelled lines); 5 FAILED (the × 35 px under Edit, and the rest); 6 FAILED ("to choose above", the hemisphere last).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { seedWait } from './helpers/pace';
import { allOpen } from './helpers/folds';

// Round 265: this test reads the long page; every section starts open (helpers/folds.ts).
test.beforeEach(async ({ context }) => allOpen(context));

test.use({ locale: 'en-GB', serviceWorkers: 'block' });

async function example(page: Page) {
  await page.goto('/plants'); await ready(page);
  await page.click('#try-sample');
  await expect(page.locator('html[data-demo]')).toBeAttached({ timeout: 20_000 });
  await expect(page.locator('.rows > *')).toHaveCount(12, { timeout: seedWait() });
}
const wide = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

test('r256b 1: Table view at 390 px keeps the page to the screen; the sentence describes the table', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await page.locator('#year-panel').getByRole('button', { name: 'Table' }).first().click();
  await expect(page.locator('table.bymonth')).toBeVisible();
  expect(await wide(page)).toBeLessThanOrEqual(390);
  await expect(page.locator('table.bymonth')).toHaveAttribute('aria-describedby', 'bymonth-what');
  await expect(page.locator('#bymonth-what')).toBeVisible();
});

test('r256b 2: no link under the figures is "How" alone', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const links = await page.locator('.hrec a').allTextContents();
  expect(links.length).toBeGreaterThan(0);
  for (const t of links) expect(t.trim()).not.toBe('How');
});

test('r256b 3: no habitat climate: the band holds why, and no empty band follows', async ({ page }) => {
  await page.goto('/species/welwitschia-mirabilis'); await ready(page); // pending in the fixture
  const band = page.locator('#s-act-habitat');
  await expect(band.locator('details#s-climate')).toHaveCount(1);
  await expect(page.locator('section.sband.b-plain:has(details#s-climate)')).toHaveCount(0);
});

test('r256b 4: browse\'s list: inside its column at 1280 px; three lines a species at 390 px @phone', async ({ page }) => {
  const phone = page.viewportSize()!.width < 700;
  if (!phone) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/browse?view=list'); await ready(page);
    const t = (await page.locator('table.list').boundingBox())!;
    const col = (await page.locator('.listwrap').boundingBox())!;
    expect(t.x + t.width).toBeLessThanOrEqual(col.x + col.width + 1);
    await expect(page.locator('table.list thead th')).toHaveCount(9);
    await expect(page.locator('table.list .run').first()).toBeHidden();
    expect(await wide(page)).toBeLessThanOrEqual(1280);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/browse?view=list'); await ready(page);
  const rows = page.locator('table.list tbody tr');
  expect(await rows.count()).toBeGreaterThan(0);
  for (const r of await rows.all()) {
    const name = (await r.locator('th > a').boundingBox())!;
    const b = (await r.boundingBox())!;
    if (name.height < 30) expect(b.height, await r.locator('th > a').innerText()).toBeLessThanOrEqual(170);
    const c = (await r.locator('.cmp a, .cmp button').first().boundingBox())!;
    expect(Math.min(c.width, c.height)).toBeGreaterThanOrEqual(44);
    await expect(r.locator('td').first()).toBeHidden();
  }
  const none = rows.filter({ hasText: 'habitat climate ' });
  if (await none.count()) {
    const run = await none.first().locator('.figs').first().innerText();
    const words = run.match(/^habitat climate ([a-z ]+?)(?: · |$)/)![1];
    expect(run.split(words).length - 1, run).toBe(1);
  }
  expect(await wide(page)).toBeLessThanOrEqual(390);
});

test('r256b 5: the example collection: headers, log controls, Today, the phone bar and Add a plant', async ({ page }) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await example(page);
  // 93.10 at 1280 and, below, at 390: Add a plant in the head.
  await expect(page.locator('.phead a[href="/plants/new"]', { hasText: 'Add a plant' })).toBeVisible();
  // 93.6
  await page.goto('/plants/2025-0003'); await ready(page);
  // The row's three boxes read in one frame, once two frames in a row agree: read one call apart, the example's log was
  // still being laid out and the boxes came from different layouts (192 px apart, Firefox, gate e).
  const level = async () => {
    const row = page.locator('.tl .tlrow:has(.rm)').first();
    await expect(row.locator('.rm')).toHaveText('Remove');
    const read = () => row.evaluate((r) => {
      const box = (s: string) => { const e = r.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width }; };
      return { ed: box('.ed'), rm: box('.rm')!, d: box('.d')! };
    });
    await expect.poll(async () => JSON.stringify(await read()) === JSON.stringify(await read())).toBe(true);
    const { ed, rm, d } = await read();
    if (ed) expect(Math.abs(ed.y - rm.y)).toBeLessThanOrEqual(4);
    expect(rm.x).toBeGreaterThan(d.x + d.w); // not under the date
  };
  await level();
  // 93.5
  await page.goto('/propagation'); await ready(page);
  const tbl = page.locator('table.wx').first();
  if (await tbl.locator('tbody tr').count()) {
    const heads = await tbl.locator('thead th').evaluateAll((ths) => ths.map((t) => getComputedStyle(t).textAlign));
    const cells = await tbl.locator('tbody tr').first().locator('td').evaluateAll((tds) => tds.map((t) => getComputedStyle(t).textAlign));
    expect(heads.map((h) => (h === 'start' ? 'left' : h))).toEqual(cells.map((c) => (c === 'start' ? 'left' : c)));
  }
  // 93.8
  await page.goto('/today'); await ready(page);
  const more = page.locator('#habitat-months-more');
  if (await more.count()) {
    const p = await more.locator('xpath=..').innerText();
    if (/no habitat month/.test(p)) expect(p).toMatch(/species · (one has|\d+ have) no habitat month to show/);
  }
  // 93.9 and 93.10 at 390
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/plants/2025-0003'); await ready(page);
  await level();
  const crumb = page.locator('#topbar .crumb ol');
  if (await crumb.count()) expect((await crumb.boundingBox())?.width ?? 0).toBeLessThanOrEqual(1);
  await expect(page.locator('#example-chip')).toBeVisible();
  const avg = page.locator('#water-avg');
  if (await avg.count()) expect((await avg.textContent())!.replace(/ /g, ' ')).toMatch(/^ · you average/);
  await page.goto('/plants'); await ready(page);
  const add = page.locator('.phead a[href="/plants/new"]', { hasText: 'Add a plant' });
  await expect(add).toBeVisible();
});

test('r256b 6: the report form: the foot as sentences; the hemisphere before the months; Preview takes you to it', async ({ page }) => {
  await page.goto('/guides/write?species=welwitschia-mirabilis'); await ready(page);
  const foot = page.locator('form p.foot');
  if (!(await page.getByRole('radio', { name: 'Northern' }).isChecked()) && !(await page.getByRole('radio', { name: 'Southern' }).isChecked())) {
    const t = (await foot.innerText()).trim();
    expect(t).toMatch(/^Still to choose: where it grows, how it is now, your hemisphere\. Open to reuse with credit \(CC BY 4\.0\)\.$/);
  }
  const order = await page.evaluate(() => {
    const all = [...document.querySelectorAll('#r-winter-words, #r-hemi, #m-cold')].map((e) => e.id);
    return all;
  });
  expect(order).toEqual(['r-hemi', 'r-winter-words', 'm-cold']); // asked before the winter and the row that holds the cold night (round 458: the dry months are in the winter's words)
  if (!(await page.getByRole('radio', { name: 'Northern' }).isChecked()) && !(await page.getByRole('radio', { name: 'Southern' }).isChecked())) {
    await page.evaluate(() => scrollTo(0, 0));
    await page.locator('#m-setting').selectOption('windowsill'); // where it grows is asked first (round 458)
    await page.locator('#r-preview').click();
    await expect(page.locator('#r-msg')).toHaveText('Say how it is now.');
    await expect(page.locator('#r-now')).toBeInViewport();
    await page.locator('#r-now-alive').check();
    await page.locator('#r-preview').click();
    await expect(page.locator('#r-msg')).toHaveText('Say which hemisphere you grow in.');
    await expect(page.locator('#r-hemi')).toBeInViewport();
  }
  await page.getByRole('radio', { name: 'Northern' }).click();
  await page.locator('#m-setting').selectOption('windowsill');
  await page.locator('#r-now-alive').check();
  await expect(foot).toContainText('Windowsill, northern hemisphere, from memory. Open to reuse with credit (CC BY 4.0).');
});
