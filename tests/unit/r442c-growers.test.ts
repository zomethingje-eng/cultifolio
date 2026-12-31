/**
 * Round 442 (three outside reviews), the growers' side:
 *
 * 1. "Not covered" is said of no batch: the forms have a tick and no way to say no, so an unticked box writes nothing in a report
 *    and an old report that holds `covered: false` says nothing of it (rule 2). Ticked, it is said as before.
 * 2. What a record gained since a draft was kept (`since-draft.ts`): the parts new or changed, a report from memory that is now
 *    from the record, nothing for a draft kept before this round, and nothing for feeds that only grew old.
 * 3. One plant's list of reports (mounted): both its names in the title, the way to its species page, and From records first as the
 *    order whose link names none; the whole list as it was, Newest.
 * 4. Growers (mounted): with twelve plants, a box finds one by its number or its name; with eight there is none; what the held room
 *    held is what is drawn.
 *
 * On 5c912c67: 1 FAILED ("not covered"), 2 FAILED (no such module), 3 FAILED (the botanical name alone, no link, `?sort=record`), 4 FAILED (no box).
 */
import { describe, it, expect, afterAll } from 'vitest';
import type { PlantEvent, Sowing } from '$lib/db/types';
import { fromRecord } from '$lib/growers/from-record';
import { germinationWords } from '$lib/growers/card';
import type { Report } from '$lib/growers/report';
import { mount, stopMounting, untilInPage } from './helpers/mount';
import { inject, type Row } from '../e2e/helpers/inject';

afterAll(stopMounting, 60_000);
const SLOW = 240_000;
const sp = { key: 'k339841', name: 'Astrophytum asterias' };
let n = 0;
const ev = (d: string, t: PlantEvent['t'], o: Partial<PlantEvent> = {}) => ({ id: `e${++n}`, acc: 'b1', d, t, ...o }) as PlantEvent;

describe('1. covered', () => {
  const of = (covered: boolean | null) => fromRecord({ kind: 'growing', draft: 'dbppppppppp', written: '2026-11-01', species: sp, batch: { id: 'b1', taxonName: sp.name, method: 'seed', sown: '2026-09-01', count: 40, status: 'active', covered, germinated: 17, lost: 0 } as unknown as Sowing, events: [ev('2026-09-15', 'germinate', { n: 17 })], setting: 'windowsill', hemisphere: 'north' });
  it('is said only where it was ticked', () => {
    expect(of(false).germination).not.toHaveProperty('covered');
    expect(of(null).germination).not.toHaveProperty('covered');
    expect(of(true).germination).toMatchObject({ covered: true });
    expect(germinationWords(of(true))).toBe('17 of 40 up · first at day 14 · covered');
    const old = { ...of(true), germination: { ...of(true).germination, covered: false } } as Report;
    expect(germinationWords(old)).toBe('17 of 40 up · first at day 14');
  });
});

describe('2. since the draft', () => {
  const base = { format: 5, draft: 'dbppppppppp', kind: 'growing', basis: 'record', subject: 'plant', species: sp, written: '2026-12-01', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive' } } as unknown as Report;
  it('names the parts new or changed, and nothing else', async () => {
    const { factsOf, sinceDraft } = await import('$lib/growers/since-draft');
    const was = { ...base, since: '2020-04', fed: { lastYear: 4 } } as Report;
    const had = JSON.parse(JSON.stringify(factsOf(was)));
    expect(sinceDraft(had, was)).toEqual({ chips: [], nowRecord: false });
    expect(sinceDraft(had, { ...was, fed: { lastYear: 3 } })).toEqual({ chips: [], nowRecord: false });
    expect(sinceDraft(had, { ...was, fed: { lastYear: 5 }, cold: { cameThrough: { lowC: -2 } } } as Report).chips.sort()).toEqual(['coldest', 'fed']);
    const { since: _, ...gone } = was as Report & { since?: string };
    expect(sinceDraft(had, gone as Report).chips).toEqual([]);
    expect(sinceDraft(factsOf({ ...was, basis: 'memory' }), was).nowRecord).toBe(true);
    for (const none of [undefined, null, 'x']) expect(sinceDraft(none, was)).toEqual({ chips: [], nowRecord: false });
  });
});

describe("3. one plant's list", () => {
  const PAGE = 'src/routes/guides/+page.svelte';
  const card = { rid: 'r1', key: 'k1', grower: { id: 'g1', name: 'A grower', reports: 1, recognised: null }, photo: null, posted: '2026-12-01T10:00:00Z', updated: null, helpful: 0, report: { format: 5, draft: 'dbppppppppp', kind: 'growing', basis: 'memory', subject: 'plant', species: { key: 'k1', name: 'Crassula ovata' }, written: '2026-12-01', setting: 'windowsill', hemisphere: 'north', status: { state: 'alive' }, words: 'Dry in winter.' } };
  const data = (o: object) => ({ data: { units: 'metric', species: null, plant: null, genus: null, usual: 'newest', sort: 'newest', page: 1, pages: 1, total: 1, unread: 0, editors: [], lost: null, plants: null, cards: [card], tallies: {}, ...o } });
  it('is titled by both names, leads to the species page, and opens From records first', async () => {
    const m = await mount(PAGE, data({ species: 'k1', plant: { slug: 'crassula-ovata', name: 'Crassula ovata', common: 'jade plant' }, usual: 'record', sort: 'record' }));
    try {
      expect(await m.page.locator('h1').textContent()).toBe("Growers' guides: jade plant, Crassula ovata");
      const link = m.page.locator('#reports-habitat a');
      expect([await link.textContent(), await link.getAttribute('href')]).toEqual(['Where it grows wild: its page ›', '/species/crassula-ovata']);
      const order = m.page.locator('#sort-links a');
      expect(await order.evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual(['?species=k1&sort=newest', '?species=k1&sort=oldest', '?species=k1&sort=helpful', '?species=k1']);
      expect(await m.page.locator('#sort-links a[aria-current=true]').textContent()).toBe('From logs first');
    } finally { await m.close(); }
    const all = await mount(PAGE, data({}));
    try {
      expect(await all.page.locator('h1').textContent()).toBe("Growers' guides");
      expect(await all.page.locator('#reports-habitat').count()).toBe(0);
      expect(await all.page.locator('#sort-links a').first().getAttribute('href')).toBe('?');
    } finally { await all.close(); }
  }, SLOW);
});

describe('4. a plant to write of', () => {
  const COLL = '/src/lib/db/collection.svelte.ts';
  const DATA = { open: true, growers: [], reports: 0, guides: 0, guideRows: [], latest: null, latestRows: [], plants: { rows: [], all: 0 }, units: 'metric' };
  const rows = (k: number): Row[] => Array.from({ length: k }, (_, i) => Object.entries({ acc: `2026-${String(i + 1).padStart(4, '0')}`, taxonName: i === 10 ? 'Neoporteria villosa' : i === 11 ? 'Lophophora diffusa' : `Copiapoa cinerea`, status: 'growing', nameKind: 'species', acquired: `2020-01-${String(i + 1).padStart(2, '0')}` }).map(([f, v]) => ['accession', `p${i}`, f, v] as Row)).flat();
  const open = async (k: number) => {
    const s = await mount('tests/unit/helpers/Nothing.svelte', {}, { setup: `void (await import('${COLL}')).collection.load();` });
    await untilInPage(s.page, COLL, '({ collection }) => collection.ready');
    await inject(s.page, rows(k), Date.now() - 86_400_000);
    return mount('src/routes/growers/+page.svelte', { data: DATA }, { into: s.page, setup: `document.documentElement.dataset.growingN = '${Math.min(k, 9)}'; window.__open = () => import('${COLL}').then((m) => m.collection.load());` });
  };
  const top = (m: Awaited<ReturnType<typeof open>>) => m.page.evaluate(() => Math.round(document.querySelector('#growers-memory')!.getBoundingClientRect().top + scrollY));
  it('is found by its number or its name where there are more than eight', async () => {
    const m = await open(12);
    try {
      const p = m.page, list = p.locator('#growers-mine li'), box = p.locator('#growers-find');
      const before = await top(m);
      await p.evaluate(() => (window as unknown as { __open: () => Promise<void> }).__open());
      await box.waitFor();
      expect(await list.count()).toBe(8);
      expect(Math.abs((await top(m)) - before), 'the held room is the room drawn').toBeLessThanOrEqual(1);
      expect(await p.locator('#growers-write').textContent()).toContain('And 4 more in My plants');
      await box.fill('0011');
      await expect.poll(() => list.count()).toBe(1);
      expect(await list.locator('a').getAttribute('href')).toBe('/plants/p10/report');
      await box.fill('diffusa loph');
      await expect.poll(() => list.locator('a').getAttribute('href')).toBe('/plants/p11/report');
      await box.fill('copiapoa');
      await expect.poll(() => p.locator('#growers-write').textContent()).toContain('And 2 more that match, in My plants');
      await box.fill('welwitschia');
      await p.locator('#growers-find-none').waitFor();
      expect(await p.locator('#growers-find-none').textContent()).toBe('None of your growing plants matches “welwitschia”.');
      expect(await box.inputValue()).toBe('welwitschia');
    } finally { await m.close(); }
  }, SLOW);
  it('has no box where the list holds them all', async () => {
    const m = await open(8);
    try {
      await m.page.evaluate(() => (window as unknown as { __open: () => Promise<void> }).__open());
      await expect.poll(() => m.page.locator('#growers-mine li').count()).toBe(8);
      expect(await m.page.locator('#growers-find').count()).toBe(0);
    } finally { await m.close(); }
  }, SLOW);
});
