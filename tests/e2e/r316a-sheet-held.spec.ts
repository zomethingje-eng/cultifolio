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
import { fromAddress } from './helpers/address';
import { chromiumOnly } from './helpers/engines';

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

/** The page's clock paused from its first script, so the 0.6 s ceiling (SHEET_CEILING_MS) waits on the test: a test that
 *  measures inside the ceiling no longer races it (the train's gate of 18 December, run 50280359620: r316b 12's visit, its
 *  wait line's measure and a WebKit screenshot outlasted the live ceiling, and the name's note went to the foot, as the
 *  page draws a late sheet). Playwright's `clock.install()` alone leaves time running in real time (1.63: only `pauseAt`
 *  stops it); `resume()` once the sheet's answer is drawn, when the ceiling finds it answered and moves nothing. A paused
 *  clock also stops requestAnimationFrame: `frames()` waits for a resumed clock, `runFor` stands in for it while paused. */
async function pauseClock(page: Page) {
  // The clock starts at the test's own now, not a fixed day: the plants are put in at the real now less a day, and a
  // fixed 18 December noon stood before them from 19 December 12:00 UTC on (every gate after it failed 12 to 14).
  const now = Date.now();
  await page.clock.install({ time: new Date(now) });
  await page.clock.pauseAt(new Date(now + 1000));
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
      // Measured past the ceiling, as the test means: a quick run let the sheet go inside it and drew the card in place.
      await expect(page.locator('#sheet-wait')).toHaveCount(0, { timeout: 20_000 });
      await frames(page);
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
    // Round 316b (reply 30, 3): the species link's room is kept for the visit, inside the ceiling too, as every held room
    // is: let go, it took a line from the verbs row and the steps row under it rose (r316b 14).
    await expect(page.locator('.quickbar .skelbtn')).toHaveCount(1);
    if (on) {
      const add = page.getByRole('button', { name: 'No species page under this name, so no reference photograph · add your own' });
      await expect(add).toHaveId('hero-kept');
      const box = (await add.boundingBox())!;
      const tap = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tap')));
      expect(box.height, 'the page\'s minimum target').toBeGreaterThanOrEqual(tap);
      expect(box.width).toBeGreaterThanOrEqual(tap);
      // Round 316b (reviewer reply 30, 4): the tile 270 px and the name block's 14 px under it, the room 284 px as before.
      expect(Math.round(box.height), 'the tile, 270 px').toBe(270);
      const under = await page.evaluate(() => Math.round(document.querySelector('.idcard')!.getBoundingClientRect().top - document.getElementById('hero-kept')!.getBoundingClientRect().bottom));
      expect(under, 'the gap under the tile').toBeGreaterThanOrEqual(14);
      expect(Math.round(box.height) + 14, 'the whole room, 284 px').toBe(284);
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
  // The wait, the sheet held; runFor(1000) then passes the 0.6 s ceiling whatever the run's speed (install() alone
  // leaves the page's clock running: see pauseClock).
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

// Round 316b (reviewer reply 30): the slot under the steps row, the footer during the wait, and the verbs row as the
// species link arrives. On a116bdb2 (round 316 as pushed): 12 FAILED (the wait line at 367 px, the name's note at 381 px
// at 390), 13 FAILED (the footer on the first screen from about 425 px during the wait).

/** The slot's top on the page, and its gap under the block before it (the steps row, or the verbs row with no steps). */
const slot = (page: Page, sel: string) => page.evaluate((sel) => {
  const el = document.querySelector(sel)!; const r = el.getBoundingClientRect();
  let prev = el.previousElementSibling; while (prev && prev.getBoundingClientRect().height === 0) prev = prev.previousElementSibling;
  return { top: Math.round(r.top + scrollY), gap: Math.round(r.top - prev!.getBoundingClientRect().bottom), line: getComputedStyle(el).lineHeight, size: getComputedStyle(el).fontSize };
}, sel);

test('r316b 12: one slot under the steps row: the wait line, the name\'s note and the late payoff\'s link stand at one top (390 px) @phone', async ({ page }, info) => {
  test.setTimeout(150_000);
  allowWrites(30_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await grower(page);
  await pauseClock(page);
  const sheet = await holdSheet(page);
  await page.goto('/plants/2026-0002'); await ready(page);
  await expect(page.locator('#sheet-wait')).toBeVisible({ timeout: 20_000 });
  const wait = await slot(page, '#sheet-wait');
  await page.screenshot({ path: info.outputPath('r316b-plant-page-wait-390.png') });
  sheet.letGo();
  await expect(page.locator('#name-ref')).toBeVisible({ timeout: 20_000 });
  await page.clock.resume(); // the late payoff below waits on the live ceiling
  await page.waitForLoadState('networkidle'); await frames(page);
  const note = await slot(page, '#name-ref');
  await page.evaluate(() => scrollTo(0, 0)); await frames(page);
  await page.screenshot({ path: info.outputPath('r316b-plant-page-answer-390.png') });
  expect(note.top, 'the name\'s note where the wait line stood').toBe(wait.top);
  expect(note.gap).toBe(wait.gap);
  expect(note.line).toBe(wait.line);
  expect(note.size).toBe(wait.size);
  // The late payoff's link, on an added plant whose sheet comes after the ceiling: the same gap and line.
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await page.route('**/api/sheets**', async (route) => {
    if (page.url().includes('/plants/new')) return route.abort();
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue().catch(() => undefined);
  });
  await addCinerea(page);
  await expect(page.locator('#payoff-room')).toBeVisible({ timeout: 20_000 });
  const late = await slot(page, '#payoff-room');
  await page.waitForLoadState('networkidle'); await page.evaluate(() => scrollTo(0, 0)); await frames(page);
  await page.screenshot({ path: info.outputPath('r316b-plant-page-late-card-390.png'), fullPage: true });
  info.annotations.push({ type: 'slot', description: JSON.stringify({ wait, note, late }) });
  expect(late.gap, 'the late link\'s gap').toBe(wait.gap);
  expect(late.line).toBe(wait.line);
  expect(late.size).toBe(wait.size);
});

test('r316b 13: while the sheet is waited for the footer stays under the first screen, and the wait shifts nothing on it (390 px) @phone', chromiumOnly('the layout-shift entries it reads are Chromium\'s alone; elsewhere the observer reads nothing and would pass on nothing'), async ({ page }, info) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await grower(page);
  await page.addInitScript(() => {
    (window as unknown as { cls: number }).cls = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries() as unknown as Array<{ value: number; hadRecentInput: boolean }>) if (!e.hadRecentInput) (window as unknown as { cls: number }).cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  });
  await pauseClock(page);
  const sheet = await holdSheet(page);
  await page.goto('/plants/2026-0001'); await ready(page);
  await expect(page.locator('#sheet-wait')).toBeVisible({ timeout: 20_000 });
  const foot = () => page.evaluate(() => { const f = document.querySelector('footer.credits')!; return { top: Math.round(f.getBoundingClientRect().top), screen: innerHeight }; });
  const during = await foot();
  info.annotations.push({ type: 'footer during the wait', description: JSON.stringify(during) });
  expect(during.top, 'the footer under the first screen during the wait').toBeGreaterThanOrEqual(during.screen);
  const before = await page.evaluate(() => (window as unknown as { cls: number }).cls);
  sheet.letGo();
  await expect(page.locator('#compare-card')).toBeVisible({ timeout: 20_000 });
  await page.clock.resume();
  await page.waitForLoadState('networkidle'); await frames(page);
  const shift = await page.evaluate(() => (window as unknown as { cls: number }).cls) - before;
  info.annotations.push({ type: 'layout shift across the answer', description: shift.toFixed(4) });
  expect(shift, 'the layout shift the answer makes').toBeLessThan(0.01);
});

for (const width of [390, 360, 320]) {
  test(`r316b 14: with photographs on, the verbs row does not change its lines when the sheet answers (${width} px) @phone`, async ({ page }, info) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/settings'); await ready(page);
    await page.check('#pref-refphotos');
    await grower(page);
    await pauseClock(page); // for both plants: paused throughout, runFor standing in for frames()
    const out: string[] = [];
    for (const acc of ['2026-0001', '2026-0002']) {
      const sheet = await holdSheet(page);
      await page.goto(`/plants/${acc}`); await ready(page);
      await expect(page.locator('#sheet-wait')).toBeVisible({ timeout: 20_000 });
      const row = () => page.evaluate(() => { const q = document.querySelector('.quickbar')!.getBoundingClientRect(); const s = document.querySelector('#setup-steps')?.getBoundingClientRect(); return { h: Math.round(q.height), steps: s ? Math.round(s.top + scrollY) : null }; });
      const held = await row();
      const shot = width === 390 && acc === '2026-0002';
      if (shot) await page.screenshot({ path: test.info().outputPath('r316b-plant-page-unmatched-wait-390.png') });
      sheet.letGo();
      await expect(page.locator('#sheet-wait')).toHaveCount(0, { timeout: 20_000 });
      await page.waitForLoadState('networkidle'); await page.clock.runFor(50);
      const after = await row();
      if (shot) {
        await page.screenshot({ path: test.info().outputPath('r316b-plant-page-unmatched-answer-390.png') });
        // The kept place holds nothing for a screen reader or the keyboard: hidden from both, and nothing in it to focus.
        const kept = page.locator('.quickbar .skelbtn');
        await expect(kept).toHaveCount(1);
        await expect(kept).toHaveAttribute('aria-hidden', 'true');
        expect(await kept.evaluate((e) => ({ vis: getComputedStyle(e).visibility, focusable: e.querySelectorAll('a,button,input,[tabindex]').length + (e.matches('a,button,[tabindex]') ? 1 : 0) }))).toEqual({ vis: 'hidden', focusable: 0 });
      }
      out.push(`${acc}: row ${held.h} -> ${after.h} px, steps ${held.steps} -> ${after.steps}`);
      expect(after, `${acc}: the verbs row and the steps under it`).toEqual(held);
      await page.unrouteAll({ behavior: 'ignoreErrors' });
    }
    info.annotations.push({ type: 'verbs row', description: out.join('; ') });
  });
}

test('r316b 15: a grower\'s own photograph the device no longer holds says so in its room, and the room keeps its height (390 and 1280 px)', async ({ page }) => {
  // On a116bdb2 the room held PhotoImg's waiting tone for good, saying nothing (session 1's measure, 18 December; the
  // reviewer's reply 34: "not loaded" must not read as "still coming").
  test.setTimeout(90_000);
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  // A photograph's record with no bytes in the vault: the device's photographs cleared.
  const PHOTO: Row[] = Object.entries({ acc: 'p1', d: '2026-12-01', w: 1200, h: 900, bytes: 60_000 }).map(([k, v]) => ['photo', 'ph-gone1', k, v] as Row);
  await inject(page, [...SPACE, ...WITH, ...PHOTO], Date.now() - 86_400_000, 'r316bbbbbbbbb015');
  for (const [width, h] of [[390, 260], [1280, 430]] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/plants/2026-0001'); await ready(page);
    const room = page.locator('.heroimg');
    await expect(room.locator('[data-photo-gone]')).toHaveText('Your photograph is not on this device', { timeout: 20_000 });
    await expect(room).toHaveAccessibleName('Your photograph is not on this device · open its record');
    const box = (await room.locator('[data-photo-gone]').boundingBox())!;
    expect(Math.round(box.height), `the room at ${width} px`).toBe(h);
    // The words stand in the room's middle, clear of the date in its corner (the first run's screenshot had them at its top).
    const words = await room.locator('[data-photo-gone]').evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); const t = r.getBoundingClientRect(), b = e.getBoundingClientRect(); return Math.round((t.top + t.bottom) / 2 - (b.top + b.bottom) / 2); });
    expect(Math.abs(words), 'the words in the room\'s middle').toBeLessThanOrEqual(2);
    if (width === 390) await page.screenshot({ path: test.info().outputPath('r316b-plant-page-photograph-not-here-390.png') });
    const top = await page.evaluate(() => Math.round(document.getElementById('water-now')!.getBoundingClientRect().top + scrollY));
    await page.waitForLoadState('networkidle'); await frames(page);
    expect(await page.evaluate(() => Math.round(document.getElementById('water-now')!.getBoundingClientRect().top + scrollY)), 'nothing moved').toBe(top);
  }
});

test('r316b 18: the words of a photograph not here and the reason in the empty reference room, side by side at 390 px (reviewer reply 38, 1) @phone', async ({ page }, info) => {
  // Round 318: the reviewer read "Your photograph is not on this device" as much smaller than the reason in the empty
  // reference room. His two pictures were taken at different scales (the first in the chromium project at 1x, the second in
  // phone at 3x); here both rooms are read in one project, their computed sizes compared, and pictured alike.
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/settings'); await ready(page);
  await page.check('#pref-refphotos');
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  const PHOTO: Row[] = Object.entries({ acc: 'p1', d: '2026-12-01', w: 1200, h: 900, bytes: 60_000 }).map(([k, v]) => ['photo', 'ph-gone18', k, v] as Row);
  await inject(page, [...SPACE, ...WITH, ...NONE, ...PHOTO], Date.now() - 86_400_000, 'r316bbbbbbbbb018'); // 2026-0002 (NONE): the reference room's reason
  const read = (sel: string) => page.locator(sel).evaluate((e) => { const c = getComputedStyle(e); return { size: c.fontSize, weight: c.fontWeight, family: c.fontFamily.split(',')[0], colour: c.color }; });
  await page.goto('/plants/2026-0001'); await ready(page);
  await expect(page.locator('.heroimg [data-photo-gone]')).toBeVisible({ timeout: 20_000 });
  await page.waitForLoadState('networkidle'); await frames(page);
  const gone = await read('.heroimg [data-photo-gone]');
  await page.locator('.heroimg').screenshot({ path: info.outputPath('r318-photograph-not-here-room-390.png') });
  await page.goto('/plants/2026-0002'); await ready(page);
  await expect(page.locator('#hero-kept .keptline')).toBeVisible({ timeout: 20_000 });
  await page.waitForLoadState('networkidle'); await frames(page);
  const reason = await read('#hero-kept .keptline');
  await page.locator('#hero-kept').screenshot({ path: info.outputPath('r318-reference-room-reason-390.png') });
  info.annotations.push({ type: 'sizes', description: `not here ${JSON.stringify(gone)}; reason ${JSON.stringify(reason)}` });
  expect(gone.size, 'the two texts\' size').toBe(reason.size);
});

test('r316b 16: a copy the device holds but cannot open says it could not be read, in the same room (390 px)', async ({ page }) => {
  // On a116bdb2 the vault's read threw, PhotoImg's promise was left unhandled, and the room waited for good.
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  const PHOTO: Row[] = Object.entries({ acc: 'p1', d: '2026-12-01', w: 1200, h: 900, bytes: 60_000 }).map(([k, v]) => ['photo', 'ph-bad1', k, v] as Row);
  await inject(page, [...SPACE, ...WITH, ...PHOTO], Date.now() - 86_400_000, 'r316bbbbbbbbb016');
  // A sealed copy no key on this device opens: the vault's read throws.
  await page.evaluate(() => new Promise<void>((res, rej) => {
    const r = indexedDB.open('cultifolio');
    r.onsuccess = () => { const tx = r.result.transaction(['photos'], 'readwrite'); tx.objectStore('photos').put({ id: 'ph-bad1', sealed: 1, full: new Uint8Array([1, 2, 3]), small: new Uint8Array([4, 5, 6]), fullType: 'image/jpeg', smallType: 'image/jpeg' }); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); }; // raw-ok: the photographs' pixel store only, no change and no arrival row: a sealed copy no key here opens
    r.onerror = () => rej(r.error);
  }));
  await page.goto('/plants/2026-0001'); await ready(page);
  const room = page.locator('.heroimg');
  await expect(room.locator('[data-photo-gone=unreadable]')).toHaveText('Your photograph could not be read on this device', { timeout: 20_000 });
  await expect(room).toHaveAccessibleName('Your photograph could not be read on this device · open its record');
  expect(Math.round((await room.locator('[data-photo-gone]').boundingBox())!.height)).toBe(260);
  await page.screenshot({ path: test.info().outputPath('r316b-plant-page-photograph-unreadable-390.png') });
});

test('r316b 17: a photograph sync brings while the page says it is not on this device is drawn in the same room, nothing moving', async ({ browser, baseURL }) => {
  // On a116bdb2 the cached "none" stood until a reload (collection.urls kept it; PhotoImg asked again only on a new id).
  test.setTimeout(150_000);
  allowWrites(60_000);
  // Device A: a plant with a photograph, synced (as r85u's A17).
  const A = await browser.newContext({ baseURL, locale: 'en-GB', serviceWorkers: 'block' });
  await fromAddress(A);
  const a = await A.newPage();
  await a.goto('/plants/new?species=Copiapoa%20cinerea&key=5384013'); await ready(a);
  await addAndWait(a, () => a.getByRole('button', { name: /^Add/ }).click());
  const acc = a.url().split('/').pop()!;
  const jpeg = await a.screenshot({ type: 'jpeg', quality: 60 });
  await a.locator('#acc-photo-file').setInputFiles({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: jpeg });
  await expect(a.locator('#photo-timeline .strip li, .phgrid .ph').first()).toBeVisible();
  await a.goto('/sync'); await ready(a);
  await a.click('#sync-start');
  const key = (await a.locator('#vault-key').textContent())!.trim();
  await a.fill('#key-typeback', key.slice(-5).toLowerCase());
  await a.click('#sync-create');
  await expect(a.locator('.card', { hasText: 'Status' })).toContainText('Synced', { timeout: 30_000 });
  await expect(a.locator('.card', { hasText: 'Waiting to send' })).toContainText('0', { timeout: 30_000 });
  await A.close();
  // Device B joins while the server hands over no photograph: the record is here, its pixels are not.
  const B = await browser.newContext({ baseURL, locale: 'en-GB', serviceWorkers: 'block' });
  await fromAddress(B);
  const failing = (route: import('@playwright/test').Route) => (route.request().method() === 'GET' ? route.fulfill({ status: 500, body: 'error code: 500' }) : route.continue());
  await B.route('**/api/sync/photo/**', failing);
  const b = await B.newPage();
  await b.setViewportSize({ width: 390, height: 900 });
  await b.goto('/sync'); await ready(b);
  await b.click('#sync-have-key');
  await b.fill('#sync-key', key.toLowerCase());
  await b.click('#sync-join');
  await expect(b.locator('.card', { hasText: 'Status' })).toContainText('Synced', { timeout: 30_000 });
  await b.goto(`/plants/${acc}`); await ready(b);
  const room = b.locator('.heroimg');
  await expect(room.locator('[data-photo-gone=none]')).toHaveText('Your photograph is not on this device', { timeout: 20_000 });
  await b.waitForLoadState('networkidle');
  const at = () => b.evaluate(() => ({ room: Math.round(document.querySelector('.heroimg')!.getBoundingClientRect().height), water: Math.round(document.getElementById('water-now')!.getBoundingClientRect().top + scrollY) }));
  const before = await at();
  await b.screenshot({ path: test.info().outputPath('r316b-plant-page-sync-before-390.png') });
  // The server hands it over again; the page's own pull runs (focus schedules one) and writes the pixels as sync does.
  await B.unroute('**/api/sync/photo/**', failing);
  await b.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(room.locator('img')).toBeVisible({ timeout: 30_000 });
  await expect(room.locator('[data-photo-gone]')).toHaveCount(0);
  await expect(room).toHaveAccessibleName(/^Open photograph: /);
  expect(await at(), 'the room and the row under it').toEqual(before);
  await b.screenshot({ path: test.info().outputPath('r316b-plant-page-sync-arrived-390.png') });
  await B.close();
});
