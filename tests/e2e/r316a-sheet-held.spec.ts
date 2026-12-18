/**
 * Round 316 (a gate retry on round 299, run 50143874565, firefox 3/3; docs/GATE-FAILURES.md): what the species sheet
 * decides on a plant's page (the name notices, the compare card, the month card, the habitat fold's lines) came above
 * the Log and the rows under it once the sheet answered, and the trace showed the compare card drawn above the Log in
 * the same few milliseconds as a click on the Log's line: the line moved under the pointer and the click was lost.
 *
 * The sheet is held back on purpose here (/api/sheets and /api/corpus wait for the test's word), so the late arrival
 * happens on every run, never by the machine's speed:
 * 1. Every row's line and the foot's link are measured once drawn with the sheet unanswered, then the sheet is let go;
 *    nothing may have moved, at 1280 and 390 px, for a plant whose page draws the card and the month card and for one
 *    whose species the reference does not hold (it draws none of them).
 * 2. A press on the Log's line made while the sheet's blocks arrive (down before, up after) opens the Log.
 * 3. A sheet that answers inside the ceiling draws its blocks in their place, above the Log, and nothing moves after.
 *
 * On 3f5bea0e (main, round 274b's page): 1 and 2 FAILED (the compare card and the month card arrived above the Log and
 * moved every row under them; the press's down and up fell on different lines and the Log stayed shut).
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { allowWrites } from './helpers/pace';
import { addAndWait } from './helpers/added';

test.use({ serviceWorkers: 'block' });

const rows = (id: string, f: Record<string, unknown>): Row[] => Object.entries(f).map(([k, v]) => ['accession', id, k, v] as Row);
const SPACE: Row[] = [['location', 'ws', 'name', 'Kitchen sill'], ['location', 'ws', 'type', 'windowsill']];
/** Its page draws the compare card (a space, and a sheet whose climate is read) and the month card. */
const WITH = rows('p1', { acc: '2026-0001', taxonName: 'Copiapoa cinerea', taxonKey: 5384013, status: 'growing', nameKind: 'species', locationId: 'ws', acquired: '2026-12-16' });
/** A name the reference does not hold: its page draws none of the sheet's blocks. */
const NONE = rows('p2', { acc: '2026-0002', taxonName: 'Plantago imaginaria', status: 'growing', nameKind: 'species', locationId: 'ws', acquired: '2026-12-16' });
/** A hybrid of two species, not a named hybrid: its page shows no species page or reference photograph, so its top holds no room. */
const HYB = rows('p3', { acc: '2026-0003', taxonName: 'Copiapoa cinerea × Copiapoa dealbata', status: 'growing', nameKind: 'hybrid', locationId: 'ws' });

/** Two plants and a space, written before the pages are opened. */
async function grower(page: Page) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, [...SPACE, ...WITH, ...NONE, ...HYB], Date.now() - 86_400_000, 'r316aaaaaaaaa001');
}

/** The sheet's two sources held until `let go` is called; `asked` once either was asked for. */
async function holdSheet(page: Page, ms: number | null = null) {
  let go!: () => void;
  const gate = new Promise<void>((r) => (go = r));
  let asked = false;
  for (const path of ['**/api/sheets**', '**/api/corpus**']) {
    await page.route(path, async (route) => {
      asked = true;
      if (ms == null) await gate; else await new Promise((r) => setTimeout(r, ms));
      await route.continue().catch(() => undefined);
    });
  }
  return { letGo: () => go(), asked: () => asked };
}

const ROWS = ['.idcard', '#water-now', '.quickbar [aria-label^="More for this plant"]', 'details#log > summary', 'details#plant-notes > summary', 'details#photos > summary', 'details#medium > summary', 'details#cold-nights > summary', 'details#provenance > summary', '#deacc-open'];

/** Each selector's left, top and height on the page, as drawn now (the name's block, `.idcard`, by its height too: round 316, D77). */
const where = (page: Page) => page.evaluate((sels) => {
  const out: Record<string, string> = {};
  for (const s of sels) {
    const el = document.querySelector(s);
    if (!el) { out[s] = 'none'; continue; }
    const r = el.getBoundingClientRect();
    out[s] = `${Math.round(r.left + scrollX)},${Math.round(r.top + scrollY)},h${Math.round(r.height)}`;
  }
  return out;
}, ROWS);
const frames = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

for (const width of [1280, 390]) {
  for (const [who, acc, draws] of [['a plant whose page draws the card', '2026-0001', true], ['a plant whose species has no sheet', '2026-0002', false]] as const) {
    test(`r316a 1: the sheet answering late moves no row, ${who} (${width} px)${width === 390 ? ' @phone' : ''}`, async ({ page }) => {
      test.setTimeout(90_000);
      await page.setViewportSize({ width, height: 900 });
      await grower(page);
      const sheet = await holdSheet(page);
      // Watched from the page's first script: under load the ceiling can pass before a look after the name would see it.
      await watchWait(page);
      await page.goto(`/plants/${acc}`); await ready(page);
      await expect(page.locator('h1.sci')).toBeVisible({ timeout: 20_000 });
      await expect(page.locator('details#log')).toBeAttached({ timeout: 20_000 });
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      await frames(page);
      expect(sheet.asked(), 'the sheet was asked for and is held').toBe(true);
      const before = await where(page);
      sheet.letGo();
      if (draws) await expect(page.locator('#compare-card')).toBeVisible({ timeout: 20_000 });
      await page.waitForLoadState('networkidle');
      await frames(page);
      expect(await where(page)).toEqual(before);
      // Held past the ceiling: the line said the page was reading meanwhile, and the card came at the foot, under every row.
      expect(await page.evaluate(() => document.documentElement.dataset.sawWait ?? ''), '"Reading the species sheet…" while the sheet was asked for').toBe('1');
      if (draws) {
        const card = (await page.locator('#compare-card').boundingBox())!;
        const foot = (await page.locator('#deacc-open').boundingBox())!;
        expect(card.y, 'the card at the foot, under every row').toBeGreaterThan(foot.y);
      }
    });
  }
}

test('r316a 2: a press on the Log made while the sheet\'s blocks arrive opens the Log', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await grower(page);
  const sheet = await holdSheet(page);
  await page.goto('/plants/2026-0001'); await ready(page);
  const line = page.locator('details#log > summary');
  await expect(line).toBeVisible({ timeout: 20_000 });
  await line.scrollIntoViewIfNeeded();
  await frames(page);
  const box = (await line.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  sheet.letGo();
  await expect(page.locator('#compare-card')).toBeVisible({ timeout: 20_000 });
  await frames(page);
  await page.mouse.up();
  await expect(page.locator('details#log')).toHaveAttribute('open', '');
});

test('r316a 3: a sheet inside the ceiling draws its blocks in place, above the Log, and nothing moves after', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await grower(page);
  // The server taken out of it (the coordinator, 17 December): under two workers' load a 150 ms delay on both sources and
  // a loaded server passed the ceiling. A first visit keeps the server's answers for the sheet's two sources; the visit
  // measured is answered from them at once, so only the page's own clock is in play.
  const kept = new Map<string, { status: number; contentType: string; body: Buffer }>();
  for (const path of ['**/api/sheets**', '**/api/corpus**']) {
    await page.route(path, async (route) => {
      const hit = kept.get(route.request().url());
      if (hit) return route.fulfill(hit);
      const r = await route.fetch();
      const got = { status: r.status(), contentType: r.headers()['content-type'] ?? 'application/json', body: await r.body() };
      kept.set(route.request().url(), got);
      await route.fulfill(got);
    });
  }
  await page.goto('/plants/2026-0001'); await ready(page);
  await expect(page.locator('#compare-card')).toBeVisible({ timeout: 20_000 });
  const asked = kept.size;
  await page.goto('/plants/2026-0001'); await ready(page);
  expect(kept.size, 'the measured visit asked only what the first visit kept').toBe(asked);
  await expect(page.locator('details#log')).toBeAttached({ timeout: 20_000 });
  await expect(page.locator('#compare-card')).toBeVisible();
  const card = (await page.locator('#compare-card').boundingBox())!;
  const log = (await page.locator('details#log > summary').boundingBox())!;
  expect(card.y, 'the card in its place, above the Log').toBeLessThan(log.y);
  await frames(page);
  const before = await where(page);
  await page.waitForLoadState('networkidle');
  await frames(page);
  expect(await where(page)).toEqual(before);
});

test('r316a 4: a hybrid\'s top holds no room: the verbs stand where they end from the first paint', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await grower(page);
  const sheet = await holdSheet(page);
  await page.goto('/plants/2026-0003'); await ready(page);
  await expect(page.locator('#water-now')).toBeVisible({ timeout: 20_000 });
  await frames(page);
  await expect(page.locator('.rpo.hold')).toHaveCount(0);
  await expect(page.locator('.skelbtn')).toHaveCount(0);
  await expect(page.locator('.hero.hold')).toHaveCount(0);
  const first = await page.locator('#water-now').boundingBox();
  sheet.letGo();
  await page.waitForLoadState('networkidle');
  await frames(page);
  expect(await page.locator('#water-now').boundingBox()).toEqual(first);
});

const photosOn = (page: Page) => page.addInitScript(() => { try { localStorage.setItem('cultifolio.prefs', JSON.stringify({ referencePhotos: true })); } catch { /* private mode */ } });
const TOP = ['.idcard', '#water-now', '.quickbar [aria-label^="More for this plant"]', 'details#log > summary'];
const tops = (page: Page) => page.evaluate((sels) => sels.map((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? `${Math.round(r.left)},${Math.round(r.top + scrollY)},h${Math.round(r.height)}` : 'none'; }), TOP);

for (const on of [false, true]) {
  test(`r316a 5: a name the reference lacks keeps its top's room, photographs ${on ? 'on' : 'off'}: nothing moves (390 px)`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 390, height: 844 });
    if (on) await photosOn(page);
    await grower(page);
    await holdSheet(page, 1500);
    await page.goto('/plants/2026-0002'); await ready(page);
    await expect(page.locator('details#log')).toBeAttached({ timeout: 20_000 });
    await frames(page);
    const before = await tops(page);
    await expect(on ? page.locator('#hero-kept') : page.locator('#name-not-in-reference')).toBeVisible({ timeout: 20_000 });
    await page.waitForLoadState('networkidle');
    await frames(page);
    expect(await tops(page)).toEqual(before);
    if (on) {
      await expect(page.locator('#hero-kept').locator('.keptline')).toHaveText('No species page under this name, so no reference photograph');
      await expect(page.getByRole('button', { name: 'No species page under this name, so no reference photograph · add your own' })).toHaveId('hero-kept'); // the whole room is the one control (reviewer reply 27)
      await expect(page.locator('#hero-kept .keptadd')).toHaveText('add your own');
      await expect(page.locator('#hero-kept button, #hero-kept a')).toHaveCount(0);
    }
  });
}

test('r316a 6: a reference photograph that fails to load keeps its room, with its line: nothing moves (390 px)', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await photosOn(page);
  await grower(page);
  await page.route((u) => /\.(webp|jpe?g|png|avif)(\?|$)/i.test(u.pathname) && !u.pathname.startsWith('/icons'), (r) => r.abort());
  await holdSheet(page, 1500);
  await page.goto('/plants/2026-0001'); await ready(page);
  await expect(page.locator('details#log')).toBeAttached({ timeout: 20_000 });
  await frames(page);
  const before = await tops(page);
  await expect(page.locator('#hero-kept').locator('.keptline')).toHaveText('The reference’s photograph did not load', { timeout: 20_000 });
  await expect(page.getByRole('button', { name: 'The reference’s photograph did not load · add your own' })).toHaveId('hero-kept'); // the whole room is the one control (reviewer reply 27)
  await expect(page.locator('#hero-kept .keptadd')).toHaveText('add your own');
  await expect(page.locator('#hero-kept button, #hero-kept a')).toHaveCount(0);
  await page.waitForLoadState('networkidle');
  await frames(page);
  expect(await tops(page)).toEqual(before);
});

/** Round 316 (D78): a plant added through the address a species page's add link opens (name and key), as smoke-2 adds one. */
async function addCinerea(page: Page) {
  await page.goto('/plants/new?species=Copiapoa%20cinerea&key=5384013'); await ready(page);
  const opt = await page.locator('#f-loc option', { hasText: 'Kitchen sill' }).getAttribute('value');
  await page.selectOption('#f-loc', opt!);
  await addAndWait(page, () => page.getByRole('button', { name: /^Add/ }).click());
}
const watchWait = (page: Page) => page.addInitScript(() => {
  new MutationObserver(() => { if (document.getElementById('sheet-wait')) document.documentElement.dataset.sawWait = '1'; }).observe(document, { childList: true, subtree: true });
});

test('r316a 7: on the usual add the sheet is already read: the payoff is drawn in its place at once, first under the verbs', async ({ page }) => {
  test.setTimeout(120_000);
  allowWrites(30_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await watchWait(page);
  await grower(page);
  await addCinerea(page);
  await expect(page.locator('#payoff h2')).toHaveText('Your plant against its habitat');
  expect(await page.evaluate(() => document.documentElement.dataset.sawWait ?? ''), 'nothing held: the add read the sheet').toBe('');
  await expect(page.locator('#payoff-room')).toHaveCount(0);
  const water = (await page.locator('#water-now').boundingBox())!;
  const pay = (await page.locator('#payoff').boundingBox())!;
  const log = (await page.locator('details#log > summary').boundingBox())!;
  expect(pay.y, 'under the verbs').toBeGreaterThan(water.y);
  expect(pay.y, 'above the Log').toBeLessThan(log.y);
});

for (const width of [390, 1280]) {
  test(`r316a 8: a sheet after the ceiling on the added visit: a one-line room in the payoff's place, the payoff at the foot, Water still (${width} px)`, async ({ page }) => {
    test.setTimeout(120_000);
    allowWrites(30_000);
    await page.setViewportSize({ width, height: 900 });
    await grower(page);
    // The add's own ask refused, so the sheet is not in memory; the plant page's ask answered after 1.5 s.
    await page.route('**/api/sheets**', async (route) => {
      if (page.url().includes('/plants/new')) return route.abort();
      await new Promise((r) => setTimeout(r, 1500));
      await route.continue().catch(() => undefined);
    });
    await addCinerea(page);
    const room = page.locator('#payoff-room');
    await expect(room).toHaveText('Reading the species sheet…', { timeout: 20_000 });
    await frames(page);
    const h0 = (await room.boundingBox())!.height;
    const w0 = await page.locator('#water-now').boundingBox();
    await expect(room).toHaveText('Against its habitat: at the foot of this page', { timeout: 20_000 });
    await frames(page);
    expect((await room.boundingBox())!.height, 'one line, before and after').toBe(h0);
    expect(h0).toBeLessThan(40);
    expect(await page.locator('#water-now').boundingBox()).toEqual(w0);
    const pay = (await page.locator('#payoff').boundingBox())!;
    expect(pay.y, 'the payoff at the foot').toBeGreaterThan((await page.locator('#deacc-open').boundingBox())!.y);
    await expect(room.locator('a')).toHaveAttribute('href', '#payoff');
  });
}

for (const on of [false, true]) {
  test(`r316a 9: a fresh load of a name the reference lacks, photographs ${on ? 'on' : 'off'}, as a grower sees it (390 px)`, async ({ page }, info) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 390, height: 844 });
    if (on) await photosOn(page);
    await grower(page);
    await page.goto('/plants/2026-0002'); await ready(page);
    await expect(page.locator('#name-not-in-reference')).toBeVisible({ timeout: 20_000 });
    await page.waitForLoadState('networkidle');
    await frames(page);
    // Inside the ceiling the species link's room is let go before anything under the verbs is drawn: no blank row there.
    await expect(page.locator('.skelbtn')).toHaveCount(0);
    if (on) {
      const add = page.getByRole('button', { name: 'No species page under this name, so no reference photograph · add your own' });
      await expect(add).toHaveId('hero-kept');
      const box = (await add.boundingBox())!;
      const tap = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tap')));
      expect(box.height, 'the page\'s minimum target').toBeGreaterThanOrEqual(tap);
      expect(box.width).toBeGreaterThanOrEqual(tap);
      expect(Math.round(box.height), 'the whole room, 284 px').toBe(284);
    }
    await page.evaluate(() => scrollTo(0, 0)); await frames(page);
    await page.screenshot({ path: info.outputPath(`r316-plant-page-photographs-${on ? 'on' : 'off'}-390.png`) });
  });
}

test('r316a 10: the first line says "Acquired" with the grower\'s day, or that none is recorded (390 px)', async ({ page }) => {
  // On 3f5bea0e the first line read "Added · at Kitchen sill" for a plant with no day: `Added {fmtDate(a.acquired)}` with
  // fmtDate giving '' for none (the reviewer's reply 27, from round 316's screenshots, whose fixture held no day). Reply 28:
  // the line says "Acquired", the field's own name, since the card under it counts "since it was added" from the record's
  // making, and a plant acquired before it was entered read two meanings of "added" on one screen.
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await grower(page);
  await page.goto('/plants/2026-0003'); await ready(page);
  await expect(page.locator('.idcard .vern').first()).toContainText('Acquired, day not recorded · at Kitchen sill');
  await page.goto('/plants/2026-0002'); await ready(page);
  await expect(page.locator('.idcard .vern').first()).toContainText('Acquired 2026-12-16 · at Kitchen sill');
});

test('r316a 11: the screenshots of the wait and of a late card, for the owner (390 px)', async ({ page }, info) => {
  test.setTimeout(120_000);
  allowWrites(30_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await grower(page);
  // The wait: the page's clock stopped, so the 0.6 s ceiling waits on the test; the sheet held.
  await page.clock.install();
  const sheet = await holdSheet(page);
  await page.goto('/plants/2026-0001'); await ready(page);
  await expect(page.locator('#sheet-wait')).toHaveText('Reading the species sheet…', { timeout: 20_000 });
  await page.screenshot({ path: info.outputPath('r316-plant-page-wait-390.png') });
  await page.clock.runFor(1000);
  sheet.letGo();
  await expect(page.locator('#compare-card')).toBeVisible({ timeout: 20_000 });
  // A late card on the added visit: the line in the payoff's place, the payoff and the cards at the foot.
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await page.route('**/api/sheets**', async (route) => {
    if (page.url().includes('/plants/new')) return route.abort();
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue().catch(() => undefined);
  });
  await addCinerea(page);
  await page.clock.runFor(1000);
  await expect(page.locator('#payoff-room')).toHaveText('Against its habitat: at the foot of this page', { timeout: 20_000 });
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: info.outputPath('r316-plant-page-late-card-390.png'), fullPage: true });
});
