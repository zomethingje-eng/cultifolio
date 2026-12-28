/**
 * Round 318 (the coordinator's ruling of 18 December): what r318b 12 and 16 to 18 hold on the built site, held where the
 * e2e server's state cannot reach it. On the site /growers reads first once any report is live (round 273), and the e2e
 * server keeps every report a run posts, so those specs skip wherever another test posted first. Here the page itself is
 * mounted (tests/unit/helpers/mount.ts) with the data its load gives, `reports: 0` and no live row, so the room is
 * always the one round 318 holds:
 * - the device's hints are set on <html> before the page's module loads, as app.html sets them before the first paint
 *   (`data-growing-n`, the count of growing plants, 1 to 9; `data-sealed`, the collection sealed until the passcode);
 * - the collection's opening is the test's own: started when the test says, never under the lock.
 * The form's top ("Or from memory", #growers-memory) is read on every frame from the first, so a move between frames is
 * seen however brief.
 *
 * And the reading layout, which first readers will meet once reports are seeded: with one live row, the list and the
 * form are each in a closed disclosure, and the collection's opening moves nothing on the page; with "Pick one of my
 * plants" opened before it opens, the form's disclosure under it stays where it was.
 *
 * The app's global sheet is not loaded here (no layout), so heights are not the site's; what is held is that the room
 * held and the room drawn are one height, under the page's own sheet.
 */
import { describe, it, expect, afterAll } from 'vitest';
import type { Page } from '@playwright/test';
import { mount, stopMounting, untilInPage, type Mounted } from './helpers/mount';
import { inject, type Row } from '../e2e/helpers/inject';

afterAll(stopMounting, 60_000);
const SLOW = 240_000;
const COLL = '/src/lib/db/collection.svelte.ts';
const PAGE = 'src/routes/growers/+page.svelte';

const plant = (id: string, acc: string, name: string): Row[] => [['accession', id, 'acc', acc], ['accession', id, 'taxonName', name], ['accession', id, 'status', 'growing'], ['accession', id, 'nameKind', 'species']];
const TWO: Row[] = [...plant('g1', '2026-0001', 'Copiapoa cinerea'), ...plant('g2', '2026-0002', 'Copiapoa humilis')];

const DATA = { open: true, growers: [], reports: 0, guides: 0, guideRows: [], latest: null, latestRows: [], plants: { rows: [], all: 0 }, units: 'metric' };
const READING = { ...DATA, reports: 1, latestRows: [{ rid: 'r1', species: 'Copiapoa cinerea', tag: 'From their record', grower: 'A grower', where: 'Kitchen sill', day: '2026-12-01', opening: null }] };

/** The hints as app.html sets them, and a watcher of `sel`'s top from the first frame (distinct tops, in order). */
function setup(hints: { n?: number; sealed?: boolean }, sel: string): string {
  return `
    ${hints.n ? `document.documentElement.dataset.growingN = '${hints.n}';` : ''}
    ${hints.sealed ? "document.documentElement.dataset.sealed = '1';" : ''}
    window.__tops = [];
    const look = () => { const f = document.querySelector(${JSON.stringify(sel)}); if (f && f.getBoundingClientRect().height) { const y = Math.round(f.getBoundingClientRect().top + scrollY); if (window.__tops.at(-1) !== y) window.__tops.push(y); } requestAnimationFrame(look); };
    requestAnimationFrame(look);
    window.__open = () => import('${COLL}').then((m) => m.collection.load());`;
}

/** A page holding `rows` in its storage (written through the collection, as the app writes), to mount the page into. */
async function seeded(rows: Row[]): Promise<Mounted> {
  const first = await mount('tests/unit/helpers/Nothing.svelte', {}, { viewport: { width: 390, height: 844 }, setup: `void (await import('${COLL}')).collection.load();` });
  await untilInPage(first.page, COLL, '({ collection }) => collection.ready');
  if (rows.length) await inject(first.page, rows, Date.now() - 86_400_000);
  return first;
}

/** The line said for none, drawn and seen (not the held room's unseen copy). */
const noneSaid = (page: Page) => page.getByText('No plant in your record on this device.').evaluateAll((es) => es.some((e) => (e as HTMLElement).offsetHeight > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('.mineheld')));
const tops = (page: Page) => page.evaluate(() => (window as unknown as { __tops: number[] }).__tops.slice());
const frames = (page: Page, n = 6) => page.evaluate((n) => new Promise<void>((r) => { let i = 0; const f = () => (++i >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
async function openNow(page: Page) {
  await page.evaluate(() => (window as unknown as { __open: () => Promise<void> }).__open());
  await untilInPage(page, COLL, '({ collection }) => collection.ready');
  await frames(page);
}
/** From the heading's foot to the form: the block round 318 holds (the lead, the rows and the "more" line, or the line said for none). */
const block = (page: Page) => page.evaluate(() => Math.round(document.querySelector('#growers-memory')!.getBoundingClientRect().top - document.querySelector('#write-h')!.getBoundingClientRect().bottom));

describe('r318c: the growers page with no report live, mounted (reports 0)', () => {
  it('1. the count right (2): the form first drawn where it stays when the two rows come (r318b 12)', async () => {
    const s = await seeded(TWO);
    try {
      const m = await mount(PAGE, { data: DATA }, { into: s.page, setup: setup({ n: 2 }, '#growers-memory') });
      await frames(m.page);
      expect(await m.page.locator('#growers-mine').count(), 'not open yet: the room held, no list').toBe(0);
      await openNow(m.page);
      await expect.poll(() => m.page.locator('#growers-mine li').count()).toBe(2);
      await frames(m.page);
      expect(await tops(m.page), 'the form\'s tops from the first frame').toHaveLength(1);
    } finally { await s.close(); }
  }, SLOW);

  it('2. no count, none growing: the room of the line said for none, then that line, nothing moves (r318b 16)', async () => {
    const s = await seeded([]);
    try {
      const m = await mount(PAGE, { data: DATA }, { into: s.page, setup: setup({}, '#growers-memory') });
      await frames(m.page);
      await openNow(m.page);
      expect(await m.page.locator('#growers-mine').count(), 'no list').toBe(0);
      await expect.poll(() => noneSaid(m.page)).toBe(true);
      expect(await tops(m.page), 'the form\'s tops from the first frame').toHaveLength(1);
    } finally { await s.close(); }
  }, SLOW);

  it('3. a count left (3) with no plant growing: the line said for none at rest, the move no more than the list\'s own (r318b 16)', async () => {
    const s = await seeded([]);
    try {
      const m = await mount(PAGE, { data: DATA }, { into: s.page, setup: setup({ n: 3 }, '#growers-memory') });
      await frames(m.page);
      await openNow(m.page);
      expect(await m.page.locator('#growers-mine').count(), 'no list').toBe(0);
      await expect.poll(() => noneSaid(m.page)).toBe(true);
      const t = await tops(m.page);
      const b = await block(m.page);
      for (let i = 1; i < t.length; i++) expect(Math.abs(t[i] - t[i - 1]), `move ${i} (${t.join(' -> ')})`).toBeLessThanOrEqual(b);
    } finally { await s.close(); }
  }, SLOW);

  it('4. a count set (2) and the collection sealed: the room held is the line said under the lock, nothing moves past the ceiling (r318b 17)', async () => {
    const s = await seeded(TWO);
    try {
      const m = await mount(PAGE, { data: DATA }, { into: s.page, setup: setup({ n: 2, sealed: true }, '#growers-memory') });
      await m.page.waitForTimeout(1500); // past the 1,000 ms ceiling; the collection never opens under the lock
      await frames(m.page);
      expect(await m.page.locator('#growers-mine').count(), 'no list').toBe(0);
      await expect.poll(() => noneSaid(m.page)).toBe(true);
      expect(await tops(m.page), 'the form\'s tops from the first frame').toHaveLength(1);
    } finally { await s.close(); }
  }, SLOW);

  it('5. a count set (2) and the collection not open by the ceiling: the room gives way to the line said for none, then the list, each move no more than the block (r318b 18)', async () => {
    const s = await seeded(TWO);
    try {
      const m = await mount(PAGE, { data: DATA }, { into: s.page, setup: setup({ n: 2 }, '#growers-memory') });
      await m.page.waitForTimeout(1500);
      await expect.poll(() => noneSaid(m.page), { message: 'past the ceiling, not open' }).toBe(true);
      await openNow(m.page);
      await expect.poll(() => m.page.locator('#growers-mine li').count()).toBe(2);
      await frames(m.page);
      const t = await tops(m.page);
      const b = await block(m.page);
      expect(t.length, `the form moved twice at most (${t.join(' -> ')})`).toBeLessThanOrEqual(3);
      for (let i = 1; i < t.length; i++) expect(Math.abs(t[i] - t[i - 1]), `move ${i} (${t.join(' -> ')})`).toBeLessThanOrEqual(b);
    } finally { await s.close(); }
  }, SLOW);
});

describe('r318c: the growers page reading first (a report live), mounted', () => {
  it('6. the list and the form folded: the collection\'s opening moves nothing on the page', async () => {
    const s = await seeded(TWO);
    try {
      const m = await mount(PAGE, { data: READING }, { into: s.page, setup: setup({ n: 2 }, '#growers-how') });
      await frames(m.page);
      expect(await m.page.locator('details#growers-pick').evaluate((d) => (d as HTMLDetailsElement).open)).toBe(false);
      await openNow(m.page);
      await frames(m.page);
      expect(await tops(m.page), '"How this works", under the folded ways to write, from the first frame').toHaveLength(1);
    } finally { await s.close(); }
  }, SLOW);

  it('7. "Pick one of my plants" opened before the collection opens: the room held inside it, the form\'s disclosure under it stays', async () => {
    const s = await seeded(TWO);
    try {
      const m = await mount(PAGE, { data: READING }, { into: s.page, setup: `${setup({ n: 2 }, 'details#growers-frommem')}; window.__openPick = () => { const d = document.querySelector('details#growers-pick'); if (d) d.open = true; else requestAnimationFrame(window.__openPick); }; requestAnimationFrame(window.__openPick);` });
      await frames(m.page);
      expect(await m.page.locator('details#growers-pick').evaluate((d) => (d as HTMLDetailsElement).open)).toBe(true);
      const before = await tops(m.page);
      await openNow(m.page);
      await expect.poll(() => m.page.locator('#growers-mine li').count()).toBe(2);
      await frames(m.page);
      const after = await tops(m.page);
      expect(after.slice(before.length - 1), `from the disclosure's opening (${after.join(' -> ')})`).toHaveLength(1);
    } finally { await s.close(); }
  }, SLOW);
});
