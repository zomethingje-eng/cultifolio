/**
 * Round 431 (an outside review of growers' reports), mounted in a page:
 *
 * 1. The form from memory, drawn before the collection opens: the saved hemisphere, zone and class come in when it opens,
 *    Preview erases none of them, and where Settings say the other hemisphere the form says whose it shows.
 * 2. A zone chosen before the collection opened is the writer's, and stays.
 * 3. The card draws the months its log covers and no other; one month is said and not drawn.
 * 4. On Growers with a report up, "Write from memory" brings its box into view with the cursor in it; its button is called
 *    something else; "My reports" stands outside the fold, and its coming moves nothing.
 * 5. "From growers" opens with the card's three among its reports, the loss with them, on a phone too.
 * 6. A report sent back is said until it is put away, from the record on the next visit; a take-down too.
 *
 * On b2741a37: 1 and 2 FAILED (Northern still checked by Settings, no zone and no class), 3 FAILED (twelve bars), 4 FAILED ("My reports"
 * in the closed fold), 5 FAILED (no loss, two reports drawn), 6 FAILED (said once, and a take-down never).
 */
import { describe, it, expect, afterAll } from 'vitest';
import { mount, stopMounting, untilInPage, inPage, type Mounted } from './helpers/mount';
import { inject, type Row } from '../e2e/helpers/inject';
import { TOO_LITTLE } from '$lib/growers/slip';

afterAll(stopMounting, 60_000);
const SLOW = 240_000;
const COLL = '/src/lib/db/collection.svelte.ts';
const FORM = 'src/lib/growers/ReportForm.svelte';
const later = `window.__open = () => import('${COLL}').then((m) => m.collection.load());`;
const now = `void (await import('${COLL}')).collection.load();`;
const KEY = 'AAAAA-BBBBB-CCCCC-DDDDD-EEEEE-FFFFF';
const phone = { width: 390, height: 844 };

async function seeded(rows: Row[], viewport = phone): Promise<Mounted> {
  const first = await mount('tests/unit/helpers/Nothing.svelte', {}, { viewport, setup: now });
  await untilInPage(first.page, COLL, '({ collection }) => collection.ready');
  if (rows.length) await inject(first.page, rows, Date.now() - 86_400_000);
  return first;
}
const open = async (m: Mounted) => { await m.page.evaluate(() => (window as unknown as { __open: () => Promise<void> }).__open()); await untilInPage(m.page, COLL, '({ collection }) => collection.ready'); };
const saved = (m: Mounted) => inPage<unknown>(m.page, COLL, '({ collection }) => ({ ...collection.growerClimate, hemisphere: collection.growerHemisphere })');
const GROWER: Row[] = [['setting', 'grower', 'name', 'Saved Grower'], ['setting', 'grower', 'usda', '6b'], ['setting', 'grower', 'koppen', 'Cfa'], ['setting', 'grower', 'hemisphere', 'south']];
const props = { species: { key: 'k1', name: 'Copiapoa cinerea', slug: 'copiapoa-cinerea' }, back: { href: '/', label: 'Back' } };
const north = `const { site } = await import('/src/lib/ui/site.svelte.ts'); site.hemi = 'n';`;

describe('r431b: the form from memory, drawn before the collection opens', () => {
  it('1. the saved hemisphere, zone and class come in, and none is erased', async () => {
    const s = await seeded(GROWER);
    try {
      const m = await mount(FORM, props, { into: s.page, setup: `${north} ${later}` });
      const p = m.page;
      await expect.poll(() => p.locator('#r-hemi input[value=north]').isChecked()).toBe(true);
      expect(await p.locator('#r-hemi-from').count()).toBe(0);
      await open(m);
      await expect.poll(() => p.locator('#r-hemi input[value=south]').isChecked()).toBe(true);
      expect(await p.locator('#r-hemi-from').textContent()).toBe('As you last chose on a guide; your settings say northern.');
      await p.locator('#m-setting').selectOption('greenhouse'); // round 458: the zone is asked outdoors and under glass
      expect([await p.locator('#r-usda').inputValue(), await p.locator('#r-koppen').inputValue()]).toEqual(['6b', 'Cfa']);
      await p.locator('#r-now-alive').check(); // round 458: nothing stands chosen
      await p.locator('#r-words').fill('Dry from October.');
      await p.locator('#r-preview').click();
      await p.locator('#report-preview').waitFor();
      expect(await p.locator('.rwho').textContent()).toContain('southern hemisphere · their zone 6b · their climate Cfa');
      expect(await saved(m)).toEqual({ usda: '6b', koppen: 'Cfa', hemisphere: 'south' });
      // The writer's own choice takes the words away, and is kept.
      await p.getByRole('button', { name: '‹ Back to the guide' }).click();
      await p.locator('#r-hemi input[value=north]').check();
      await expect.poll(() => p.locator('#r-hemi-from').count()).toBe(0);
    } finally { await s.close(); }
  }, SLOW);

  it('2. a zone chosen before it opened stays the writer\'s', async () => {
    const s = await seeded(GROWER);
    try {
      const m = await mount(FORM, props, { into: s.page, setup: later });
      await m.page.locator('#m-setting').selectOption('greenhouse');
      await m.page.locator('#r-usda').selectOption('9a');
      await open(m);
      await expect.poll(() => m.page.locator('#r-koppen').inputValue()).toBe('Cfa');
      expect(await m.page.locator('#r-usda').inputValue()).toBe('9a');
    } finally { await s.close(); }
  }, SLOW);
});

const report = (o: Record<string, unknown> = {}) => ({ format: 5, draft: 'dbppppppppp', kind: 'growing', basis: 'memory', subject: 'plant', species: { key: 'k1', name: 'Aloe ferox' }, written: '2026-12-26', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive' }, licence: 'CC-BY-4.0', words: 'Dry from October.', ...o });
const cardProps = (o: Record<string, unknown>) => ({ report: report({ basis: 'record', ...o }), grower: { id: 'g', name: 'A Grower', reports: 1, recognised: null }, posted: '2026-12-26T10:00:00Z', rid: 'r1' });

describe('r431b: the card\'s waterings', () => {
  it('3. the months of the log are drawn, a month with none as none, the others said', async () => {
    const byMonth = (o: Record<number, number>) => Array.from({ length: 12 }, (_, i) => o[i] ?? 0);
    const m = await mount('src/lib/growers/ReportCard.svelte', cardProps({ waterings: { byMonth: byMonth({ 10: 2, 11: 1 }), from: '2026-11', to: '2026-12' }, evidence: { lines: 4, first: '2026-10', last: '2026-12', waterings: 3 } }), { viewport: phone });
    try {
      expect(await m.page.locator('.wbars .wb').allTextContents()).toEqual(['Oct', 'Nov', 'Dec']);
      expect((await m.page.locator('.rwater').textContent())!.replace(/\s+/g, ' ')).toContain('3 in all, in a log from Oct 2026 to Dec 2026; none logged in the other months');
      expect(await m.page.locator('.wbars').getAttribute('aria-label')).toBe('waterings by month, in a log from Oct 2026 to Dec 2026: Oct 0, Nov 2, Dec 1; none logged in the other months');
      expect(await m.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    } finally { await m.close(); }
    const one = await mount('src/lib/growers/ReportCard.svelte', cardProps({ waterings: { byMonth: byMonth({ 11: 1 }), from: '2026-12', to: '2026-12' }, evidence: { lines: 2, first: '2026-12', last: '2026-12', waterings: 1 } }), { viewport: phone });
    try {
      expect(await one.page.locator('.wbars').count()).toBe(0);
      expect((await one.page.locator('[data-row=water] dd').textContent())!.replace(/\s+/g, ' ').trim()).toBe('One watering recorded in December 2026, from their log'); // round 458: in its row
    } finally { await one.close(); }
  }, SLOW);
});

describe('r431b: Growers with a report up', () => {
  it('4. "Write from memory" shows its box with the cursor in it; "My reports" is in the open', async () => {
    const DATA = { open: true, growers: [], reports: 1, guides: 0, guideRows: [], latest: null, plants: { rows: [], all: 0 }, latestRows: [{ rid: 'r1', species: 'Copiapoa cinerea', tag: 'From memory', grower: 'A grower', where: 'windowsill', day: '2026-12-01', opening: null }], units: 'metric' };
    const s = await seeded([['setting', 'grower', 'key', KEY]]);
    try {
      const m = await mount('src/routes/growers/+page.svelte', { data: DATA }, { into: s.page, setup: later, html: '<div style="height:640px"></div>' });
      const p = m.page, how = () => p.locator('#growers-how').evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY));
      const before = await how();
      await open(m);
      await p.locator('#growers-my-reports').waitFor();
      expect(await p.locator('#growers-my-reports a').isVisible()).toBe(true);
      expect(await p.locator('details #growers-my-reports').count()).toBe(0);
      expect(await how(), 'its coming moves nothing').toBe(before);
      await p.locator('#growers-frommem > summary').click();
      expect(await p.evaluate(() => document.activeElement?.id)).toBe('growers-species');
      await expect.poll(() => p.locator('#growers-species').evaluate((e) => { const b = e.getBoundingClientRect(); return b.top >= 60 && b.bottom <= innerHeight - 80; })).toBe(true);
      expect(await p.locator('#growers-memory button').textContent()).toBe('Go on');
      await p.locator('#growers-frommem > summary').click(); // and it closes again
      expect(await p.locator('#growers-frommem').evaluate((d) => (d as HTMLDetailsElement).open)).toBe(false);
    } finally { await s.close(); }
  }, SLOW);
});

describe('r431b: From growers', () => {
  it('5. opens newest first with one open, and the loss a closed line that says so, on a phone (round 462)', async () => {
    const c = (rid: string, o: Record<string, unknown>, posted: string) => ({ rid, posted, updated: null, photo: null, helpful: 0, grower: { id: `g${rid}`, name: `Grower ${rid}`, reports: 1, recognised: null }, report: report(o) });
    const cards = [c('a', { stoodMonths: 90 }, '2026-12-01T10:00:00Z'), c('b', { stoodMonths: 80 }, '2026-12-02T10:00:00Z'), c('c', { stoodMonths: 70 }, '2026-12-03T10:00:00Z'), c('lost', { kind: 'loss', status: { state: 'lost' } }, '2026-11-01T10:00:00Z')];
    const m = await mount('src/lib/growers/FromGrowers.svelte', { cards, guide: null, speciesKey: 'k1', speciesName: 'Aloe ferox', slug: 'aloe-ferox' }, { viewport: phone, setup: now });
    const seen = () => m.page.locator('.rc .rcard').filter({ visible: true }).evaluateAll((es) => es.map((e) => e.id.replace('report-', '')));
    try {
      expect(await seen()).toEqual(['c']);
      expect(await m.page.locator('details.gmore summary .glw b').allTextContents()).toEqual(['Grower b', 'Grower a', 'Grower lost']);
      expect(await m.page.locator('details.gmore summary').last().textContent()).toContain('The plant died');
      await m.page.getByRole('button', { name: 'From logs first' }).click();
      await expect.poll(seen).toEqual(['a']); // an order the reader picks is that order
    } finally { await m.close(); }
  }, SLOW);
});

describe('r431b: the line of news', () => {
  const mine = (state: string, reason: string | null) => ({ ok: true, grower: { id: 'g', name: 'A' }, reports: [{ rid: 'r1', key: 'k1', state, reason, photo: null, posted: '2026-12-20T10:00:00Z', updated: null, report: report() }] });
  /** The test's page is no secure context and has no `crypto.subtle`; the answer is the test's own, so any token does. */
  const SUBTLE = `Object.defineProperty(crypto, 'subtle', { value: { importKey: async () => ({}), deriveBits: async () => new ArrayBuffer(32), digest: async () => new ArrayBuffer(32) } });`;
  const NEWS = 'src/lib/growers/ReportNews.svelte';
  const rows: Row[] = [['setting', 'grower', 'key', KEY], ['setting', 'reports-posted', 'keys', ['k1']], ['setting', 'reports-seen', 'states', { r1: 'down' }]]; // said once by the code before
  const text = async (m: Mounted) => ((await m.page.locator('#report-news').textContent()) ?? '').replace(/\s+/g, ' ').trim();
  it('6. a line needed and a take-down are said until put away', async () => {
    for (const [reason, words] of [[TOO_LITTLE, 'Your guide to Aloe ferox needs one more line before it can go up. Add to it Put away'], ['not about this plant', 'Your guide to Aloe ferox was taken down: see why Put away']] as const) {
      const s = await seeded(rows);
      const visit = (reached = true) => mount(NEWS, {}, { into: s.page, setup: SUBTLE + now, answer: (r) => (reached ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mine('down', reason)) }) : r.abort('internetdisconnected')) });
      try {
        let m = await visit();
        await m.page.locator('#report-news').waitFor();
        expect(await text(m)).toBe(words);
        expect(await m.page.locator('#report-news a').getAttribute('href')).toBe('/growers/mine');
        await m.page.waitForTimeout(400); // seen, and not gone for it
        m = await visit(false); // the next visit, with no connection: from the record
        await m.page.locator('#report-news').waitFor();
        expect(await text(m)).toBe(words);
        await m.page.getByRole('button', { name: 'Put away' }).click();
        await expect.poll(() => m.page.locator('#report-news').count()).toBe(0);
        await m.page.waitForTimeout(200);
        m = await visit();
        await untilInPage(m.page, COLL, '({ collection }) => collection.ready');
        await m.page.waitForTimeout(600);
        expect(await m.page.locator('#report-news').count()).toBe(0);
      } finally { await s.close(); }
    }
  }, SLOW);
});
