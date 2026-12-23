/**
 * Round 299 (docs/REVIEW-ROUND-299.md; the species page split, approved by the coordinator on 17 December 2026 with four
 * conditions), on the fixture corpus's Copiapoa cinerea and C. humilis. The year section's three parts (the year panel,
 * the year as one chart, the climate class) are drawn by the server as before and their code arrives after the first
 * download (src/lib/ui/ref/Late.svelte). Proves, with the parts' chunk held 3 s where it says so:
 *
 * 3d (the gate of 17 December): the year panel's opening lens, read once from the reader's plants, is read from the
 *    page's plants: on c976eca3's gate r127b 1 and r148b 1 failed in every engine (it opened on Nothing: the part
 *    hydrated with the server's props and ran its effects before it went live). With Late.svelte as on c976eca3 (the
 *    rest of the tree on 3f5bea0e), 3d FAILED held and landed in Chromium (Greenhouse aria-pressed "false", the panel
 *    on Nothing, the retry the same); with the fix it passes in Chromium and Firefox.
 * 3e (the coordinator's point of 17 December): the year section does not move as its code arrives (Chromium's
 *    layout-shift entries). Passes held and landed in Chromium on the fix (0 shift); Firefox has no layout-shift entries,
 *    so it is tagged @chromium. Not run on the code before the fix.
 * 1. Condition 1, a tap is never lost: a press on "Table" (a tap on the phone) and an arrow key on the month slider,
 *    made while the chunk is held, each act when it lands. ("Show in my months" is not among them: the server's markup
 *    does not hold the switch, which appears once the page knows the reader's hemisphere, so it cannot be pressed early.)
 * 2. Condition 2, one ready signal: the ready mark stays off while the chunk is held and turns once every part has
 *    hydrated; at the mark each part has hydrated with no change to the server's markup. The page's HTML holds the
 *    parts before any script, names no late chunk among its first files, and its own stylesheet holds their rules.
 * 3. Condition 3, shared state reaches the parts as before: the units (the habitat line's switch), the place (Outdoors
 *    set in place), and the lens on a space ("Month by month on the year's charts" in a greenhouse panel), each changed
 *    in the page's own part and read in the late part, while the chunk is held and after it has landed.
 * 4. Condition 4, a mismatch fails loudly: the server's markup of the climate class altered by one attribute is counted as
 *    a change while it hydrates, and said on the console as an error.
 *
 * Run on 3073e80f (before the split) this file cannot run: there is no late chunk to hold and no `__late` record. Its
 * checks of behaviour (1's presses, 3's state) were run by probe on 3073e80f's build, where they hold as the page then
 * drew everything at once; the split's own drafts failed 2 (the page's hydration failed on the parts' empty html block,
 * and the ready mark never turned), 4's count (a glossary word swapped while it hydrated) and 3's lens before landing (a
 * send before the panel's code was dropped). Each is recorded in the round's record.
 */
import { test, expect, type Page, type Route, type TestInfo } from '@playwright/test';
import { chromiumOnly } from './helpers/engines';
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { expectLens } from './helpers/lens';
import { allOpen } from './helpers/folds';

test.beforeEach(async ({ context }) => allOpen(context));
test.use({ serviceWorkers: 'block', locale: 'en-GB' });

const SLUG = '/species/copiapoa-cinerea';
// The parts' chunk, by the build's own manifest (Kit names chunks by their hash alone); the tests run on the build on disk.
const CHUNK_FILE: string = JSON.parse(readFileSync('.svelte-kit/output/client/.vite/manifest.json', 'utf8'))['src/lib/ui/ref/year-late.ts'].file;
const CHUNK = new RegExp(`/${CHUNK_FILE.replace(/[.]/g, '\\.')}$`);
const HOLD = 3000;
type Arrival = { name: string; mutations: number; effects: number; at: number; how: string; replayed: number };
const arrivals = (page: Page) => page.evaluate(() => (globalThis as unknown as { __late?: Arrival[] }).__late ?? []);

/** Holds the late parts' chunk for 3 s from its request and until `release()`; `asked` resolves when it is asked for. The
 *  gate of 23 December (round 375): held for 3 s alone, a slow WebKit runner had it land before the page's own start was seen
 *  (arrivals at 4.5 s), and 3d passed on its retry. With `HOLD` at 0 five of the
 *  six held tests failed so in WebKit before; all six pass now. */
async function hold(page: Page) {
  let asked!: () => void, release!: () => void;
  const released = new Promise<void>((r) => (release = r));
  const was = new Promise<void>((r) => (asked = r));
  let landed = 0;
  await page.route(CHUNK, async (r: Route) => { asked(); await Promise.all([new Promise((t) => setTimeout(t, HOLD)), released]); landed = Date.now(); await r.continue(); });
  return { asked: was, landedAt: () => landed, release: () => release() };
}
/** A press as the device makes it: a tap on the phone, a click on a desktop. */
async function press(page: Page, info: TestInfo, sel: ReturnType<Page['locator']>) {
  if (info.project.use.hasTouch) await sel.tap(); else await sel.click();
}
/** The page has started (its own code hydrated: the layout's arrival mark, round 256), the parts' code not yet here. */
async function startedHeld(page: Page) {
  await page.locator('html[data-arrived]').waitFor({ state: 'attached', timeout: 20_000 });
  expect(await arrivals(page), 'the chunk still held').toEqual([]);
}
async function seed(page: Page, rows: Row[]) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, rows, Date.now() - 5 * 86_400_000, 'r299aaaaaaaaa001');
}
/** r210b's tile: nights of 3 °C in November to March and 10 °C otherwise, days 12 °C, 50 mm of rain a month. */
function tile(): Buffer {
  const b = Buffer.alloc(20 * 20 * 36 * 2);
  for (let c = 0; c < 400; c++) for (let m = 0; m < 12; m++) {
    const at = c * 72;
    b.writeInt16LE(120, at + m * 2);
    b.writeInt16LE([0, 1, 2, 10, 11].includes(m) ? 30 : 100, at + (12 + m) * 2);
    b.writeInt16LE(50, at + (24 + m) * 2);
  }
  return gzipSync(b);
}

test('r299a 1: presses made while the chunk is held act when it lands, a tap on the phone @phone', async ({ page }, info) => {
  const h = await hold(page);
  await page.goto(SLUG); // the late parts held, on purpose: the page has started; its ready mark waits for them
  await h.asked;
  await startedHeld(page);
  expect(await arrivals(page)).toEqual([]);
  const yp = page.locator('#year-panel');
  // "Table": not pressed until the code is here (the server's markup also shows the table, its fallback without scripts).
  await expect(yp.getByRole('button', { name: 'Table', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await press(page, info, yp.getByRole('button', { name: 'Table', exact: true }));
  expect(await arrivals(page), 'the chunk still held').toEqual([]);
  h.release();
  // Then the code lands: each press acted, once.
  await expect(yp.locator('table.bymonth')).toBeVisible({ timeout: HOLD + 10_000 });
  await expect(yp.getByRole('button', { name: 'Table', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await ready(page);
  const a = await arrivals(page);
  expect(a.find((x) => x.name === 'YearPanel')?.replayed).toBe(1);
  expect(h.landedAt()).toBeGreaterThan(0);
});

test('r299a 1b: an arrow key on the month slider while the chunk is held moves the month when it lands', async ({ page }) => {
  const h = await hold(page);
  await page.goto(SLUG); // the late parts held, on purpose: the page has started; its ready mark waits for them
  await h.asked;
  await startedHeld(page);
  const slider = page.locator('#year-panel .charts');
  const was = Number(await slider.getAttribute('aria-valuenow'));
  await slider.focus();
  await page.keyboard.press('ArrowRight');
  expect(await arrivals(page)).toEqual([]);
  h.release();
  await expect(slider).toHaveAttribute('aria-valuenow', String((was % 12) + 1), { timeout: HOLD + 10_000 });
  await ready(page);
});

test('r299a 2: one ready signal, every part hydrated with no change; the parts in the HTML, styled, their chunk not among the first files @phone', async ({ page, request }) => {
  for (const slug of ['copiapoa-cinerea', 'copiapoa-humilis']) {
    const html = await (await request.get(`/species/${slug}`)).text();
    for (const part of ['YearPanel', 'Climograph', 'Koppen']) expect(html).toContain(`data-late="${part}"`);
    expect(html).toContain('id="year-panel"');
    expect(html).toContain('id="climate-class"');
    expect(html, 'no late chunk among the first files').not.toContain(CHUNK_FILE.split('/').pop());
    expect(html, 'nor any stylesheet of its own').not.toMatch(/year-late/);
    // The parts' rules are in the page's own stylesheet: the year panel's scoped class is there.
    const cls = /<section class="yp (s[a-z0-9]+)"/.exec(html)?.[1];
    expect(cls).toBeTruthy();
    const sheets = [...html.matchAll(/<link[^>]+href="([^"]+\.css)"/g)].map((m) => m[1]);
    const inline = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('');
    const css = inline + (await Promise.all(sheets.map(async (s) => (await request.get(new URL(s, 'http://x' + `/species/${slug}`).pathname)).text()))).join('');
    expect(css).toContain(`.yp.${cls}`);
  }
  // The mark waits for the parts.
  const h = await hold(page);
  await page.goto(SLUG); // the late parts held, on purpose: the page has started; its ready mark waits for them
  await h.asked;
  await startedHeld(page); // the page has arrived and the chunk is still held
  expect(await page.locator('html[data-ready]').count(), 'no ready mark while the chunk is held').toBe(0);
  h.release();
  await ready(page);
  const a = await arrivals(page);
  expect(a.map((x) => x.name).sort()).toEqual(['Climograph', 'Koppen', 'YearPanel']);
  for (const x of a) { expect(x.how).toBe('hydrated'); expect(x.mutations, `${x.name}'s changes to the server's markup`).toBe(0); }
  await page.unroute(CHUNK);
  // Unheld, on both pages, at the ready mark: all three hydrated, nought changes.
  for (const slug of ['copiapoa-cinerea', 'copiapoa-humilis']) {
    await page.goto(`/species/${slug}`); await ready(page);
    const b = await arrivals(page);
    expect(b.map((x) => x.name).sort()).toEqual(['Climograph', 'Koppen', 'YearPanel']);
    for (const x of b) expect(x.mutations, `${slug} ${x.name}`).toBe(0);
  }
});

test('r299a 3a: the units, changed in the habitat line while the chunk is held and after, are the year panel\'s @phone', async ({ page }, info) => {
  const h = await hold(page);
  await page.goto(SLUG); // the late parts held, on purpose: the page has started; its ready mark waits for them
  await h.asked;
  await startedHeld(page);
  const sw = page.locator('.htap .useg');
  await press(page, info, sw.locator('button[value=us]'));
  await expect(sw.locator('button[value=us]')).toHaveAttribute('aria-pressed', 'true');
  h.release();
  await ready(page);
  await expect(page.locator('#year-readout')).toContainText('°F');
  await expect(page.locator('#year-panel .useg button[value=us]')).toHaveAttribute('aria-pressed', 'true');
  // After it has landed.
  await press(page, info, sw.locator('button[value=metric]'));
  await expect(page.locator('#year-readout')).toContainText('°C');
  await expect(page.locator('#year-readout')).not.toContainText('°F');
  await expect(page.locator('#year-panel .useg button[value=metric]')).toHaveAttribute('aria-pressed', 'true');
});

for (const held of [true, false]) {
  const when = held ? 'while the chunk is held' : 'after it has landed';
  test(`r299a 3b: the place, set in the Outdoors panel ${when}, is the year parts'`, async ({ page }) => {
    await page.route('**/api/site-climate?**', (r) => r.fulfill({ status: 200, contentType: 'application/gzip', body: tile() }));
    const h = held ? await hold(page) : null;
    if (h) { await page.goto(SLUG); await h.asked; await startedHeld(page); } // the late parts held, on purpose: the page has started; its ready mark waits for them
    else { await page.goto(SLUG); await ready(page); }
    const out = page.locator('#growing-outdoors');
    await expect(out).toContainText('No location set on this device');
    await out.locator('#gp-lat').fill('-33.9'); // southern: the habitat's hemisphere, so no "Show in my months"
    await out.locator('#gp-lon').fill('18.4');
    await out.locator('#gp-set-site').click();
    await expect(out.locator('p[data-k=nights] b')).toBeVisible();
    if (held) expect(await arrivals(page), 'the chunk still held').toEqual([]);
    h?.release();
    await ready(page);
    await expect(page.locator('#year-hemi')).toContainText('Your hemisphere is the habitat\'s');
    await expect(page.getByRole('button', { name: 'Show in my months' })).toHaveCount(0);
    await out.getByRole('button', { name: /Month by month on the year/ }).click();
    await expectLens(page, 'Outdoors');
    await expect(page.locator('#year-readout')).toContainText(/· yours (3\.0|10\.0)\s°C/);
  });

  test(`r299a 3c: the lens on a space, sent from its panel ${when}, is the year panel's`, async ({ page }) => {
    await seed(page, [
      ...Object.entries({ name: 'Glasshouse', type: 'greenhouse', floorC: 5, floorHeld: true }).map(([k, v]) => ['location', 'gh', k, v] as Row),
      ...Object.entries({ acc: '2026-0299', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', locationId: 'gh' }).map(([k, v]) => ['accession', 'p1', k, v] as Row)
    ]);
    const h = held ? await hold(page) : null;
    if (h) { await page.goto(SLUG); await h.asked; await startedHeld(page); } // the late parts held, on purpose: the page has started; its ready mark waits for them
    else { await page.goto(SLUG); await ready(page); }
    const gh = page.locator('#growing-greenhouse');
    await expect(gh.locator('.pwho')).toHaveText('Glasshouse · where your 2026-0299 is kept');
    if (held) expect(await arrivals(page), 'the chunk still held').toEqual([]);
    await gh.getByRole('button', { name: /Month by month on the year/ }).click();
    h?.release();
    await ready(page);
    await expectLens(page, 'Greenhouse');
    await page.locator('#year-panel').getByRole('button', { name: 'Table', exact: true }).click();
    await expect(page.locator('#year-panel table.bymonth thead th.ycol')).toHaveText(['Yours, held °C']);
  });

  // The gate of 17 December (r127b 1, r148b 1, every engine): the panel opens on the space of the reader's plant by itself,
  // read once at its first run, so it must read the page's plants, not the server's none. It opened on Nothing.
  // The coordinator's point of 17 December: the parts now run their first effects on the page's live props, so a live
  // prop that redrew what the server drew would move the page as the code arrives. The arrival's `effects` count is not
  // held anywhere (each part's measuring effects write to it); this holds the page still instead: no layout shift from a
  // node inside the year section, from the start to two frames after the last arrival, with no plant on the device.
  test(`r299a 3e: the year section does not move when its code arrives, ${when}`, chromiumOnly('layout-shift entries are Chromium\'s'), async ({ page }) => {
    await page.addInitScript(() => {
      const w = globalThis as unknown as { __yshift: number };
      w.__yshift = 0;
      new PerformanceObserver((l) => {
        for (const e of l.getEntries() as Array<PerformanceEntry & { value: number; hadRecentInput: boolean; sources?: Array<{ node?: Node | null }> }>) {
          if (e.hadRecentInput) continue;
          if ((e.sources ?? []).some((x) => x.node instanceof Element && !!x.node.closest('#s-climate, #year-panel'))) w.__yshift += e.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    const h = held ? await hold(page) : null;
    if (h) { await page.goto(SLUG); await h.asked; await startedHeld(page); } // the late parts held, on purpose: the page has started; its ready mark waits for them
    else { await page.goto(SLUG); }
    h?.release();
    await ready(page);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    expect(await page.evaluate(() => (globalThis as unknown as { __yshift: number }).__yshift)).toBe(0);
  });

  test(`r299a 3d: a plant of the species in a greenhouse opens the year panel on Greenhouse, ${when}`, async ({ page }) => {
    await seed(page, [
      ...Object.entries({ name: 'Glasshouse', type: 'greenhouse', floorC: 5, floorHeld: true }).map(([k, v]) => ['location', 'gh', k, v] as Row),
      ...Object.entries({ acc: '2026-0300', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', locationId: 'gh' }).map(([k, v]) => ['accession', 'p1', k, v] as Row)
    ]);
    const h = held ? await hold(page) : null;
    if (h) { await page.goto(SLUG); await h.asked; await startedHeld(page); } // the late parts held, on purpose: the page has started; its ready mark waits for them
    else { await page.goto(SLUG); await ready(page); }
    h?.release();
    await ready(page);
    await expectLens(page, 'Greenhouse');
  });
}

test('r299a 4: a part whose server markup differs from its client\'s is counted and said as an error', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route(`**${SLUG}`, async (r) => {
    const res = await r.fetch();
    const html = await res.text();
    const at = html.indexOf('data-late="Koppen"');
    // A grid line's x1, an attribute the client sets from its figures (the pattern's own lines are fixed in the template).
    const tail = html.slice(at).replace(/(<line x1=")([\d.]+)("[^>]*class="grid )/, (_, a, n, b) => `${a}${Number(n) + 7}${b}`);
    expect(tail).not.toBe(html.slice(at));
    await r.fulfill({ response: res, body: html.slice(0, at) + tail });
  });
  await page.goto(SLUG); await ready(page);
  const k = (await arrivals(page)).find((x) => x.name === 'Koppen');
  expect(k?.mutations).toBeGreaterThan(0);
  expect(errors.some((e) => /late part Koppen: \d+ changes to the server's markup while it hydrated/.test(e))).toBe(true);
  for (const x of (await arrivals(page)).filter((x) => x.name !== 'Koppen')) expect(x.mutations).toBe(0);
});
