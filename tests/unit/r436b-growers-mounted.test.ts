/**
 * Round 436 (three outside reviews), mounted in a page:
 *
 * 1. The desk: a report accepted while its photograph waits keeps its card, which becomes the photograph's; Waiting counts it;
 *    a photograph's buttons are drawn only where one waits; taking the photograph down leaves the report where it is.
 * 2. My reports: a live report's photograph that waits, or was not taken, is said.
 * 3. Growers and the list of every report: the plants with reports, each leading to its own list; nothing where there is none.
 *
 * On b40a0736: 1 FAILED ("Nothing waits", and "Accept the photograph" on a report without one), 2 FAILED (no word of it), 3 FAILED (no list).
 */
import { describe, it, expect, afterAll } from 'vitest';
import { mount, stopMounting, untilInPage } from './helpers/mount';
import { inject } from '../e2e/helpers/inject';

afterAll(stopMounting, 60_000);
const SLOW = 240_000;
const phone = { width: 390, height: 844 };
const COLL = '/src/lib/db/collection.svelte.ts';
const now = `void (await import('${COLL}')).collection.load();`;
const report = (o: Record<string, unknown> = {}) => ({ format: 5, draft: 'dbppppppppp', kind: 'growing', basis: 'memory', subject: 'plant', species: { key: 'k1', name: 'Aloe ferox' }, written: '2026-12-26', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive' }, licence: 'CC-BY-4.0', words: 'Dry from October.', ...o });

describe('1. the desk', () => {
  const row = (rid: string, o: Record<string, unknown> = {}) => ({ rid, gid: 'g1', key: 'k1', state: 'waiting', photo: null, held: null, flags: [], flagsOther: 0, hidden: false, posted: '2026-12-26T10:00:00Z', updated: null, grower: { id: 'g1', name: 'A Grower', first: '2026-12-26', state: 'new', trustPhotos: false, recognised: null }, doc: report(), was: null, ...o });
  it('the card stays for the photograph, and goes once it is answered', async () => {
    const acts: string[] = [];
    const list = { problems: [], waiting: [row('r1', { photo: 'waiting' }), row('r2')], waitingPage: { page: 1, pages: 1, total: 2 }, flagged: [], since: [row('r3', { state: 'live' })], sincePage: { page: 1, pages: 1, total: 1 }, growers: [], log: [] };
    const m = await mount('src/routes/desk/+page.svelte', {}, {
      setup: "localStorage.setItem('cultifolio.desk', 'DESK-TEST');",
      answer: async (r) => {
        const b = JSON.parse(r.request().postData() ?? '{}') as { op?: string; act?: string; rid?: string };
        if (b.op === 'act') acts.push(`${b.act} ${b.rid}`);
        await (b.op === 'photo' ? r.fulfill({ status: 404, body: '' }) : r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b.op === 'list' ? list : { ok: true }) }));
      }
    });
    try {
      const p = m.page, card = (id: string) => p.locator(`#desk-${id}`), tab = () => p.locator('#desk-tab-waiting').textContent(), press = (id: string, name: string) => card(id).getByRole('button', { name, exact: true }).click();
      await card('r1').waitFor();
      expect(await tab()).toBe('Waiting · 2');
      await press('r1', 'Accept');
      await card('r1').getByRole('button', { name: 'Accept the photograph', exact: true }).waitFor();
      expect(await tab()).toBe('Waiting · 2');
      expect(await card('r1').locator('.pill').textContent()).toBe('Photograph');
      expect(await card('r1').getByRole('button').allTextContents()).toEqual(['Accept the photograph', 'Take the photograph down', 'Take the report down…']);
      expect(await card('r1').textContent()).not.toContain('Accepting lets this grower');
      await press('r1', 'Take the photograph down');
      await expect.poll(tab).toBe('Waiting · 1');
      await press('r2', 'Accept'); // no photograph: the card goes, as before
      await expect.poll(tab).toBe('Waiting · 0');
      expect(acts).toEqual(['accept r1', 'photo-down r1', 'accept r2']);
      await p.locator('#desk-tab-since').click();
      expect(await card('r3').getByRole('button').allTextContents()).toEqual(['Take down…']);
    } finally { await m.close(); }
  }, SLOW);
});

describe('2. My reports', () => {
  it('says of a live report that its photograph waits, or was not taken', async () => {
    const SUBTLE = `Object.defineProperty(crypto, 'subtle', { value: { importKey: async () => ({}), deriveBits: async () => new ArrayBuffer(32), digest: async () => new ArrayBuffer(32) } });`;
    const mine = (rid: string, photo: string | null, state = 'live') => ({ rid, key: 'k1', state, reason: null, photo, posted: '2026-12-20T10:00:00Z', updated: null, report: report() });
    const s = await mount('tests/unit/helpers/Nothing.svelte', {}, { viewport: phone, setup: now });
    try {
      await untilInPage(s.page, COLL, '({ collection }) => collection.ready');
      await inject(s.page, [['setting', 'grower', 'key', 'AAAAA-BBBBB-CCCCC-DDDDD-EEEEE-FFFFF']], Date.now() - 86_400_000);
      const m = await mount('src/routes/growers/mine/+page.svelte', {}, { into: s.page, setup: SUBTLE + now, answer: (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, grower: { id: 'g', name: 'A' }, reports: [mine('r1', 'waiting'), mine('r2', 'down'), mine('r3', 'live'), mine('r4', 'waiting', 'waiting')] }) }) });
      const says = async (rid: string) => (await m.page.locator(`[data-rid=${rid}] .small`).first().textContent())!.split(' · ')[0];
      await m.page.locator('#mine-list').waitFor();
      expect([await says('r1'), await says('r2'), await says('r3'), await says('r4')]).toEqual(['On the species page; its photograph waits to be looked at', 'On the species page, without its photograph, which the editor did not accept', 'On the species page', 'Waits for the editor; only you can see it']);
    } finally { await s.close(); }
  }, SLOW);
});

describe('3. the plants with reports', () => {
  const LATEST = [{ rid: 'r1', species: 'Crassula ovata', common: 'jade plant', tag: 'From memory', grower: 'A grower', where: 'windowsill, northern hemisphere', day: '2026-12-01', opening: null }];
  const PLANTS = [{ key: 'k1', name: 'Crassula ovata', common: 'jade plant', n: 3 }, { key: 'k2', name: 'Copiapoa cinerea', common: null, n: 1 }];
  const GROWERS = { open: true, growers: [], reports: 4, guides: 0, guideRows: [], latest: null, latestRows: LATEST, plants: { rows: PLANTS, all: 14 }, units: 'metric' };
  const flat = (x: string | null) => (x ?? '').replace(/\s+/g, ' ').trim();
  it('on Growers, by everyday name, each to its own list; the latest report by it too', async () => {
    const m = await mount('src/routes/growers/+page.svelte', { data: GROWERS }, { viewport: phone });
    try {
      const li = m.page.locator('#growers-plants li a');
      expect((await li.allTextContents()).map(flat)).toEqual(['jade plant Crassula ovata 3 reports', 'Copiapoa cinerea 1 report']);
      expect(await li.first().getAttribute('href')).toBe('/growers/reports?species=k1');
      expect(await m.page.locator('#growers-plants a[href="/growers/reports#reports-plants"]').textContent()).toBe('All 14 ›');
      expect(flat(await m.page.locator('#growers-latest-rows .rtop').textContent())).toBe('jade plant Crassula ovata From memory');
      expect(await m.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    } finally { await m.close(); }
    for (const [plants, unread] of [[{ rows: [], all: 0 }, 0], [null, 1]] as const) {
      const x = await mount('src/routes/growers/+page.svelte', { data: { ...GROWERS, plants } }, { viewport: phone });
      try { expect([await x.page.locator('#growers-plants').count(), await x.page.locator('#growers-plants-unread').count()]).toEqual([0, unread]); } finally { await x.close(); }
    }
    const none = await mount('src/routes/growers/+page.svelte', { data: { ...GROWERS, reports: 0, latestRows: [], plants: { rows: [], all: 0 } } }, { viewport: phone });
    try { expect(await none.page.locator('#growers-plants, #growers-plants-unread').count()).toBe(0); } finally { await none.close(); }
  }, SLOW);
  it('on the page of every report, open where it is short; not on one plant\'s own list', async () => {
    const c = { rid: 'r1', key: 'k1', posted: '2026-12-26T10:00:00Z', updated: null, photo: null, helpful: 0, grower: { id: 'g', name: 'A Grower', reports: 1, recognised: null }, report: report() };
    const REPORTS = { units: 'metric', species: null, genus: null, sort: 'newest', page: 1, pages: 1, total: 1, unread: 0, plants: { rows: PLANTS, all: 2 }, cards: [c], tallies: {} };
    const seen = async (data: object) => { const m = await mount('src/routes/growers/reports/+page.svelte', { data }, { viewport: phone }); try { const d = m.page.locator('#reports-plants'); return (await d.count()) ? [flat(await d.locator('h2').textContent()), await d.evaluate((e) => (e as HTMLDetailsElement).open), await d.locator('li').count()] : null; } finally { await m.close(); } };
    expect(await seen(REPORTS)).toEqual(['Plants with reports · 2', true, 2]);
    const many = Array.from({ length: 9 }, (_, i) => ({ ...PLANTS[1], key: `k${i}`, name: `Aloe a${i}` }));
    expect(await seen({ ...REPORTS, plants: { rows: many, all: 9 } })).toEqual(['Plants with reports · 9', false, 9]);
    expect(await seen({ ...REPORTS, species: 'k1', plants: null })).toBeNull();
    expect(await seen({ ...REPORTS, cards: [], plants: { rows: [], all: 0 } })).toBeNull();
  }, SLOW);
});
