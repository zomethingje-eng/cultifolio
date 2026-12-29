/**
 * Round 280 (the layout-shift audit, reports\2026-12-15-layout-shift-audit.md): what arrives after the first paint moves
 * no control a reader presses. Each case holds the late source back on purpose (the browser's database opened 1.5 s
 * late, its storage answers 1.8 s late), so the late arrival happens on every run, never by the machine's speed: the
 * controls are measured while it is awaited and again once every read is done, and none may have moved.
 *
 * - The header's Sync link (audit 4): with the device's hint, its room is held, so the search box and More stay put.
 * - The front page's "Your species" line (audit 9): held from the hint, so the search box stays put.
 * - A species page the grower grows (audit 10): "Add another" keeps the width of "Add one to my plants", and the
 *   chip line its height, so the verbs and the photograph stay put.
 * - /settings' passcode (audit 1): the way-back line says it is reading, in held room; the fields and the button stay
 *   put, and a press before the read is said, not lost.
 *
 * On cc5af178 (round 268): FAILED (the Sync link arrived and moved the search box and More; "Your species" arrived over
 * the search box; "Add another" was narrower than "Add one to my plants" and moved Sow seed; the way-back line vanished
 * under the passcode fields once the backup was read).
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { openSix } from './helpers/six';

test.use({ serviceWorkers: 'block' });

/** The database opened 1.5 s late, and the storage answers 1.8 s late, from the next page on. */
async function holdLate(page: Page) {
  await page.addInitScript(() => {
    const open = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (this: IDBFactory, ...a: [string, number?]) {
      const req = open.apply(this, a);
      let held = true;
      req.addEventListener('success', (e) => {
        if (!held) return;
        e.stopImmediatePropagation();
        setTimeout(() => { held = false; req.dispatchEvent(new Event('success')); }, 1500);
      });
      return req;
    };
    const S = (globalThis as unknown as { StorageManager?: { prototype: Record<string, unknown> } }).StorageManager;
    for (const name of ['estimate', 'persisted']) {
      const real = S?.prototype[name] as ((...a: unknown[]) => Promise<unknown>) | undefined;
      if (!S || typeof real !== 'function') continue;
      S.prototype[name] = function (this: unknown, ...a: unknown[]) {
        const answer = real.apply(this, a);
        return new Promise((res, rej) => setTimeout(() => answer.then(res, rej), 1800));
      };
    }
  });
}

/** Each selector's first visible element: its left and top on the page. */
const where = (page: Page, sels: string[]) => page.evaluate((sels) => {
  const out: Record<string, string> = {};
  for (const s of sels) {
    const el = [...document.querySelectorAll(s)].find((e) => { const r = e.getBoundingClientRect(); return r.width || r.height; });
    if (!el) { out[s] = 'none'; continue; }
    const r = el.getBoundingClientRect();
    out[s] = `${Math.round(r.left + scrollX)},${Math.round(r.top + scrollY)} ${Math.round(r.width)}`;
  }
  return out;
}, sels);

/** Measured once the page has drawn and its fonts are in, with the collection not yet open. */
async function before(page: Page, sels: string[]) {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  expect(await page.evaluate(() => document.documentElement.dataset.collection ?? null), 'measured before the collection opens').toBeNull();
  return where(page, sels);
}

/** Measured once the collection is open and every read the page says it is doing is done. */
async function after(page: Page, sels: string[]) {
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await expect(page.locator('main')).not.toContainText(/Reading (whether|what|this browser)/, { timeout: 20_000 });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  return where(page, sels);
}

const PLANT: Row[] = Object.entries({ acc: '2026-0001', taxonName: 'Copiapoa cinerea', taxonKey: 5384013, status: 'growing', nameKind: 'species' }).map(([f, v]) => ['accession', 'p1', f, v] as Row);

/** A grower: one plant, and the device's hints written by a page that has opened the collection with it. */
async function grower(page: Page) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, PLANT, Date.now() - 86_400_000, 'r280aaaaaaaaa001');
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('a.accrow')).toHaveCount(1, { timeout: 20_000 });
  await expect.poll(() => page.evaluate(() => [localStorage.getItem('cultifolio.syncLink'), localStorage.getItem('cultifolio.hasMine')])).toEqual(['1', '1']);
}

for (const width of [1280, 390]) {
  test(`r280a 1: the header's Sync link and the front page's line hold their room (${width} px)`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 900 });
    await grower(page);
    await holdLate(page);
    await page.goto('/'); await ready(page);
    const sels = ['#topbar a.iconbtn.sync', '#topbar .menubtn', '#site-search', '#search', '#front-mine'];
    const b = await before(page, sels);
    const a = await after(page, sels);
    await expect(page.locator('#topbar a.iconbtn.sync')).toBeVisible();
    await expect(page.locator('#front-mine')).toContainText('1 you grow');
    for (const s of sels) if (b[s] !== 'none') expect(a[s], s).toBe(b[s]);
    expect(b['#search'], 'the search box drawn before the collection opens').not.toBe('none');
  });

  test(`r280a 2: a species the grower grows holds its verbs and photograph still (${width} px)`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 900 });
    await grower(page);
    // The page learns, once the collection is open, that this device grows it (cultifolio.grows); from then on it holds the chip's line.
    await page.goto('/species/copiapoa-cinerea'); await ready(page);
    await expect(page.locator('#you-grow')).toBeVisible({ timeout: 20_000 });
    await expect.poll(() => page.evaluate(() => localStorage.getItem('cultifolio.grows'))).toBe('copiapoa-cinerea');
    await holdLate(page);
    await page.goto('/species/copiapoa-cinerea'); await ready(page);
    const sels = [':is(#top-add, .acts) a.btn.pri', ':is(#top-add, .acts) .acts2 a.btn[href*="/propagation/new"]', 'h1', '.spcrumb']; // round 379: the one drawn, under the six on a phone
    const b = await before(page, sels);
    const a = await after(page, sels);
    await expect(page.locator('#top-add a.btn.pri, .acts a.btn.pri').filter({ visible: true })).toHaveText('Add another');
    await expect(page.locator('#you-grow')).toBeVisible();
    for (const s of sels.filter((x) => x !== '.spcrumb')) expect(a[s], s).toBe(b[s]);
  });
}

test('r280a 3: /settings says it is reading the way back, holds its room, and a press meanwhile is said, not lost', async ({ page }) => {
  test.setTimeout(90_000);
  await grower(page);
  await holdLate(page);
  await page.goto('/settings'); await ready(page);
  await expect(page.locator('#lock-wayreading')).toBeVisible();
  const sels = ['#lock-pass1', '#lock-pass2', '#lock-set'];
  const b = await before(page, sels);
  await expect(page.locator('#lock-set')).toHaveAttribute('aria-disabled', 'true');
  const a = await after(page, sels);
  await expect(page.locator('#lock-wayback')).toBeVisible(); // no sync, no backup: the line says what to do
  for (const s of sels) expect(a[s], s).toBe(b[s]);
});

test('r280a 4: "How cold it gets" leads with the lowest night, its year and the years read; the hottest day is in the Heat panel', async ({ page }) => {
  // The owner's note of 15 December (Welwitschia mirabilis on a phone): the section named for the cold showed the hottest day
  // and no lowest temperature as a figure. On cc5af178: FAILED (no #low-night; "Hottest day in 100" among the tiles).
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const hard = page.locator('#hardiness');
  const low = hard.locator('#low-night');
  await expect(low.locator('.tl')).toHaveText('Lowest night on record');
  await expect(low.locator('.tv')).toHaveText(/^−?\d+\.\d °[CF]$/);
  await expect(low.locator('.ty')).toHaveText(/^in (19|20)\d\d, of \d+ years$/);
  await expect(hard).not.toContainText('Hottest day in 100');
  await expect(await openSix(page, 'heat')).toContainText('The hottest day in 100');
});
