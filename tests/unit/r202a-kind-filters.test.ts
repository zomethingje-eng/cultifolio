/**
 * Round 202 (docs/REVIEW-ROUND-202.md; the review hand-off's round 77, step one, the rest). Proves, on an index made here:
 *
 * 1. The index carries the coldest month's mean night, the care group and Kew's life form (`coldestNightOf`, the builder's
 *    entry), and the browse table their columns; a table written before holds none, and offers no such filter.
 * 2. A chain of the six filters: every choice's count is what ticking it gives. Kew's life form's choices are the words of
 *    Kew's descriptions ("annual or perennial" is "annual" and "perennial"), the most used first.
 * 3. A record-low filter on Lithops (records placed only to 30 km, so no record low) says how many it cannot place and
 *    offers the coldest month's night, which places them; the two figures are never merged.
 * 4. The orders by a cold figure say how many follow without one; a long list can be jumped within, by letter or band.
 * 5. "carnivorous" in the search offers the care group's page, before any genus begun so; "geophyte", Kew's word.
 * 6. The CSV for a filtered view holds the three new columns, each with its meaning and source, and only the filtered rows.
 * 7. The care group's page lists the group's species; where the index holds no groups it says so and lists none.
 * 8. Each filter is named as the habitat's figure or as Kew's words, never "hardy" (rule 3); /about/how says them (rule 5).
 *
 * On 1242ad0: every test FAILED (no `night`, `group` or `life` in the index or the table, no such filters, no order by the
 * night, no jumps, no /group pages; "carnivorous" offered no row of a group; the CSV had none of the three columns).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { render } from 'svelte/server';
import { slugify } from '$core/names';
import { browseTableOf } from '$lib/browse/table';
import { prepared, runQuery, parseQuery, queryString, allRows, titleOf, pillsOf, EMPTY, PAGE, type BrowseQuery } from '$lib/browse/engine';
import { lifeWordsOf, GROUP_SLUG, groupsTyped } from '$lib/browse/habitat-filters';
import { coldestNightOf, kindOf } from '$lib/dossier/index-entry';
import { suggest } from '$lib/browse/suggest';
import { browseCsv, columns } from '$lib/browse/csv';
import { _forgetIndex, type IndexEntry } from '$lib/server/dossiers';
import { resetRateLimits } from '$lib/server/sync';
import { load as browseLoad } from '../../src/routes/browse/+page.server';
import { load as groupLoad } from '../../src/routes/group/[slug]/+page.server';
import { load as groupsLoad } from '../../src/routes/group/+page.server';
import BrowseView from '$lib/browse/BrowseView.svelte';
import { units } from '$lib/ui/units.svelte';

const e = (k: number, name: string, family: string, o: Partial<IndexEntry> = {}): IndexEntry => ({ key: `k${k}`, gbif: 9000 + k, slug: slugify(name), name, family, origin: ['Cape Provinces'], photos: 1, open: 1, climate: 'ok', changed: 20765, grown: 10 + k, ...o }) as IndexEntry;
// Lithops: no record low (placed only to 30 km), a night. Dionaea: carnivorous. Carnegiea: a genus that begins "carn".
const INDEX: IndexEntry[] = [
  e(1, 'Lithops lesliei', 'Aizoaceae', { night: 3.1, group: 'arid', life: 'succulent perennial' }),
  e(2, 'Lithops optica', 'Aizoaceae', { night: 6.4, group: 'arid', life: 'succulent perennial' }),
  e(3, 'Conophytum bilobum', 'Aizoaceae', { low: -1.1, night: 2.0, group: 'arid', life: 'succulent subshrub' }),
  e(4, 'Dionaea muscipula', 'Droseraceae', { low: -9.0, night: 1.5, group: 'carnivore', life: 'perennial' }),
  e(5, 'Carnegiea gigantea', 'Cactaceae', { low: -6.5, night: 4.0, group: 'arid', life: 'succulent tree' }),
  e(6, 'Galanthus nivalis', 'Amaryllidaceae', { low: -22.0, night: -6.0, life: 'bulbous geophyte' }),
  e(7, 'Senecio vulgaris', 'Asteraceae', { life: 'annual or perennial', climate: 'pending' })
];
const p = prepared(browseTableOf(INDEX));
const q = (o: Partial<BrowseQuery>): BrowseQuery => ({ ...EMPTY, ...o });
const names = (o: Partial<BrowseQuery>) => allRows(p, q(o)).map((i) => p.t.name[i]).sort();

describe('r202a 1: the index and the table carry the three', () => {
  it('the coldest month\'s night is the lowest monthly mean night, one decimal; none without twelve months', () => {
    const months = Array.from({ length: 12 }, (_, m) => ({ tmin: 10 - Math.abs(6 - m) * 1.234, tmax: 20, tmean: 15, precipMm: 10 }));
    expect(coldestNightOf({ status: 'ok', months })).toBe(2.6);
    expect(coldestNightOf({ status: 'ok', months: months.slice(1) })).toBeUndefined();
    expect(coldestNightOf({ status: 'pending', months })).toBeUndefined();
  });
  it("the entry's three, as the species page reads them, from a dossier of the test corpus", () => {
    // Copiapoa cinerea: Kew describes it "succulent subshrub", and the table lists Copiapoa as a cactus or succulent.
    const d = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8'));
    expect(kindOf(d)).toEqual({ night: coldestNightOf(d.climate), group: 'arid', life: 'succulent subshrub' });
    expect(kindOf(d).night).toBe(9);
    // Hesperocyparis lusitanica: a tree, in no group, and no habitat climate yet.
    expect(kindOf(JSON.parse(readFileSync('fixtures/dossiers/s/v3/k457911.json', 'utf8')))).toEqual({ life: 'tree' });
  });
  it('the table holds the columns; a table of before offers no such filter and applies none', () => {
    expect(p.t.night).toEqual([3.1, 6.4, 2, 1.5, 4, -6, null]);
    expect(p.t.grp).toBe('aaaca--');
    expect(p.t.lifes).toEqual(['succulent perennial', 'succulent subshrub', 'perennial', 'succulent tree', 'bulbous geophyte', 'annual or perennial']);
    const old = prepared(browseTableOf(INDEX.map(({ night: _n, group: _g, life: _l, ...x }) => x as IndexEntry)));
    const a = runQuery(old, q({ night: ['p5'], group: ['arid'], life: ['succulent'] }));
    expect([a.habitat.night.absent, a.habitat.group.absent, a.habitat.life.absent]).toEqual([true, true, true]);
    expect(a.total).toBe(INDEX.length);
    expect([a.query.night, a.query.group, a.query.life]).toEqual([[], [], []]);
  });
});

describe('r202a 2: a chain of the filters, each count what ticking it gives', () => {
  it('the address reads and writes the three', () => {
    const x = parseQuery(new URLSearchParams('life=Succulent,or,x1&group=carnivore,nonsense,arid&night=warm,m10&sort=night'));
    expect([x.night, x.group, x.life, x.sort]).toEqual([['m10', 'warm'], ['arid', 'carnivore'], ['succulent'], 'night']);
    expect(queryString(x)).toBe('?night=m10,warm&group=arid,carnivore&life=succulent&sort=night');
  });
  it('every choice of every filter, along a chain', () => {
    const chain: Array<Partial<BrowseQuery>> = [{}, { group: ['arid'] }, { group: ['arid'], night: ['p5'] }, { life: ['succulent'], cold: ['m10', 'm5', 'z0'] }];
    for (const base of chain) {
      const a = runQuery(p, q(base));
      for (const key of ['cold', 'night', 'rain', 'season', 'group', 'life'] as const) {
        if (a.habitat[key].absent) continue;
        for (const c of a.habitat[key].choices) {
          // A choice's count: the species the other filters give that lie in it, as ticking it alone in its filter gives.
          expect(c.n, `${JSON.stringify(base)} ${key} ${c.id}`).toBe(runQuery(p, q({ ...base, [key]: [c.id] })).total);
        }
      }
    }
  });
  it('Kew\'s words: each word of a description, "or" set aside, the most used first', () => {
    expect(lifeWordsOf('annual or perennial')).toEqual(['annual', 'perennial']);
    expect(lifeWordsOf('climbing caudex geophyte')).toEqual(['climbing', 'caudex', 'geophyte']);
    const a = runQuery(p, EMPTY);
    expect(a.habitat.life.choices.slice(0, 2).map((c) => [c.id, c.n])).toEqual([['perennial', 4], ['succulent', 4]]);
    expect(names({ life: ['perennial'] })).toEqual(['Dionaea muscipula', 'Lithops lesliei', 'Lithops optica', 'Senecio vulgaris']);
    expect(names({ life: ['geophyte', 'tree'] })).toEqual(['Carnegiea gigantea', 'Galanthus nivalis']);
  });
  it('a species in no group is counted, never read as a group; one with no life form likewise', () => {
    const a = runQuery(p, EMPTY);
    expect(a.habitat.group.unplaced).toBe(2); // Galanthus (Kew's words do not agree here) and Senecio
    expect(a.habitat.life.unplaced).toBe(0);
    expect(names({ group: ['carnivore'] })).toEqual(['Dionaea muscipula']);
  });
});

describe('r202a 3: Lithops and the record low', () => {
  beforeEach(() => { _forgetIndex(); resetRateLimits(); vi.spyOn(console, 'warn').mockImplementation(() => {}); });
  it('the record low cannot place them; the coldest month\'s night does', () => {
    const lith = q({ g: 'lithops' });
    const a = runQuery(p, lith);
    expect(a.habitat.cold.unplaced).toBe(2);
    expect(a.habitat.night.unplaced).toBe(0);
    expect(names({ g: 'lithops', cold: ['p5', 'warm'] })).toEqual([]); // never read as warm
    expect(names({ g: 'lithops', night: ['p5'] })).toEqual(['Lithops lesliei']);
    // Two figures, two filters: ticking one does not tick the other.
    expect(queryString(q({ night: ['p5'] }))).toBe('?night=p5');
  });
  it('the rail says so and links the night', async () => {
    const kv = () => { const m = new Map<string, string>(); return { get: async (k: string) => m.get(k) ?? null, put: async (k: string, v: string) => void m.set(k, v) }; };
    const platform = { env: { STORE: { get: async () => ({ text: async () => JSON.stringify(INDEX), json: async () => INDEX, etag: '"i"' }), head: async () => ({ etag: '"i"' }) }, QUEUE: kv() } } as unknown as App.Platform;
    const ev = (path: string) => ({ params: {}, platform, fetch: (async () => new Response('', { status: 404 })) as unknown as typeof fetch, url: new URL(`https://cultifolio.com${path}`), setHeaders: () => {}, getClientAddress: () => '192.0.2.9', locals: {}, cookies: { get: () => undefined }, request: new Request(`https://cultifolio.com${path}`) }) as never;
    const r = (await browseLoad(ev('/browse?g=lithops&view=list'))) as { view: unknown };
    units.seed('metric');
    // The component's scoped class names set aside, so the words and the structure are read.
    const html = render(BrowseView, { props: { view: r.view } as never }).body.replace(/<!--[^]*?-->/g, '').replace(/ class="[^"]*"/g, '');
    expect(html).toContain('2 species have no record low here: not counted here.');
    expect(html).toContain('<a href="#bv-filter-night">Use the coldest month\'s nights instead</a>');
    expect(html).toMatch(/<h2 id="bv-habitat">Habitat<\/h2>[^]*<h2 id="bv-kind">Kind of plant<\/h2>[^]*<h2 id="bv-native">Native to<\/h2>/);
    expect(html).toContain('Coldest month\'s night');
    expect(html).toContain('3.1\u00a0°C');
  });
});

describe('r202a 4: the cold orders and the jumps', () => {
  it('by the night, coldest first; by the record low, those without one counted', () => {
    const night = runQuery(p, q({ sort: 'night' }));
    expect(night.rows.map((i) => p.t.name[i])).toEqual(['Galanthus nivalis', 'Dionaea muscipula', 'Conophytum bilobum', 'Lithops lesliei', 'Carnegiea gigantea', 'Lithops optica', 'Senecio vulgaris']);
    expect(night.sortUnplaced).toBe(1);
    expect(runQuery(p, q({ sort: 'low' })).sortUnplaced).toBe(3);
    expect(runQuery(p, q({ sort: 'az' })).sortUnplaced).toBe(0);
  });
  it('a list of more than one page can be jumped within', () => {
    const many: IndexEntry[] = Array.from({ length: PAGE * 2 + 5 }, (_, k) => e(100 + k, `${String.fromCharCode(65 + (k % 26))}genus sp${k}`, 'Testaceae', { low: -30 + k * 0.4 }));
    const big = prepared(browseTableOf(many));
    const az = runQuery(big, q({ sort: 'az' }));
    expect(az.jumps.map((j) => j.letter).join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    for (const j of az.jumps) expect(j.at % PAGE).toBe(0);
    const low = runQuery(big, q({ sort: 'low' }));
    expect(low.jumps.map((j) => j.band)).toEqual(['m20', 'm10', 'm5', 'z0', 'p5', 'warm']);
    expect(runQuery(p, q({ sort: 'az' })).jumps).toEqual([]); // one page: nothing to jump
    expect(runQuery(big, q({ sort: 'grown' })).jumps).toEqual([]);
  });
});

describe('r202a 5: the search', () => {
  it('"carnivorous" offers the care group before the genus begun so', () => {
    const rows = suggest(p, 'carnivorous');
    expect(rows[0]).toMatchObject({ kind: 'group', label: 'Carnivorous plants', href: `/group/${GROUP_SLUG.carnivore}`, n: 1 });
    expect(rows[0].sub).toBe('plant group · 1 species');
    expect(groupsTyped('orchids')).toEqual(['orchid']);
    expect(groupsTyped('carn')).toEqual(['carnivore']);
    expect(groupsTyped('ca')).toEqual([]);
  });
  it('"geophyte", one of Kew\'s words, offers the species Kew so describes', () => {
    const rows = suggest(p, 'geophyte');
    expect(rows.find((r) => r.kind === 'life')).toMatchObject({ label: 'Kew\'s life form “geophyte”', href: '/browse?life=geophyte', n: 1 });
  });
});

describe('r202a 6: the CSV', () => {
  it('the three columns, with their meaning and source, and only the filtered rows', () => {
    const cols = columns('2026-12-05');
    for (const h of ['coldest_month_night_c', 'care_group', 'kew_life_form']) {
      const c = cols.find((x) => x.head === h)!;
      expect(c.meaning.length, h).toBeGreaterThan(40);
      expect(c.source, h).toMatch(/CHELSA|Kew/);
    }
    const csv = browseCsv(p, allRows(p, q({ group: ['arid'], night: ['p5'] })), '2026-12-05');
    const lines = csv.trim().split('\r\n');
    const head = lines[0].replace(/^﻿/, '').split(',');
    expect(lines).toHaveLength(4); // the head, and Lithops lesliei, Conophytum bilobum, Carnegiea gigantea
    const row = lines.find((l) => l.startsWith('Lithops lesliei'))!.split(',');
    expect(row[head.indexOf('coldest_month_night_c')]).toBe('3.1');
    expect(row[head.indexOf('care_group')]).toBe('Cactus or succulent');
    expect(row[head.indexOf('kew_life_form')]).toBe('succulent perennial');
    expect(row[head.indexOf('record_low_c')]).toBe(''); // never filled from the night
  });
});

describe('r202a 7: the care groups\' pages', () => {
  const kv = () => { const m = new Map<string, string>(); return { get: async (k: string) => m.get(k) ?? null, put: async (k: string, v: string) => void m.set(k, v) }; };
  const platformOf = (idx: IndexEntry[]) => { const tag = `"${idx.length}${idx[0].group ?? 'x'}"`; return { env: { STORE: { get: async () => ({ text: async () => JSON.stringify(idx), json: async () => idx, etag: tag }), head: async () => ({ etag: tag }) }, QUEUE: kv() } } as unknown as App.Platform; };
  const ev = (path: string, slug: string, idx: IndexEntry[]) => ({ params: { slug }, platform: platformOf(idx), fetch: (async () => new Response('', { status: 404 })) as unknown as typeof fetch, url: new URL(`https://cultifolio.com${path}`), setHeaders: () => {}, getClientAddress: () => '192.0.2.9', locals: {}, cookies: { get: () => undefined }, request: new Request(`https://cultifolio.com${path}`) }) as never;
  beforeEach(() => { _forgetIndex(); resetRateLimits(); vi.spyOn(console, 'warn').mockImplementation(() => {}); });
  it('a group\'s page is the browse view with the group fixed, and its rail offers no group', async () => {
    const r = (await groupLoad(ev('/group/cacti-and-succulents', 'cacti-and-succulents', INDEX))) as { held: boolean; view: { total: number; rail: { habitat: Array<{ key: string }> } } };
    expect(r.held).toBe(true);
    expect(r.view.total).toBe(4);
    expect(r.view.rail.habitat.map((h) => h.key)).not.toContain('group');
  });
  it('the list of groups counts the species in none', async () => {
    const r = (await groupsLoad(ev('/group', '', INDEX))) as { held: boolean; none: number; groups: Array<{ key: string; n: number }> };
    expect(r.held).toBe(true);
    expect(r.none).toBe(2);
    expect(r.groups.find((g) => g.key === 'arid')!.n).toBe(4);
  });
  it('an index with no groups: said, and nothing listed', async () => {
    _forgetIndex();
    const old = INDEX.map(({ group: _g, ...x }) => x as IndexEntry);
    const r = (await groupLoad(ev('/group/orchids', 'orchids', old))) as { held: boolean; view: unknown };
    expect([r.held, r.view]).toEqual([false, null]);
  });
});

describe('r202a 8: the words', () => {
  it('the title and pills name the habitat\'s figure and Kew\'s words, never "hardy"', () => {
    const x = q({ night: ['m5'], group: ['carnivore'], life: ['geophyte'] });
    const t = titleOf(p, x);
    expect(t).toMatch(/habitat's coldest month, mean night above [−-]10\u00a0°C, to [−-]5\u00a0°C/);
    expect(t).toContain('plant group carnivorous plant');
    expect(t).toContain('Kew\'s life form with “geophyte”');
    expect(t + pillsOf(p, x).map((y) => y.label).join(' ')).not.toMatch(/hardy|tolerat/i);
  });
  it('/about/how says the filters, the orders and the groups\' pages', () => {
    const how = readFileSync('src/routes/about/how/+page.svelte', 'utf8');
    expect(how).toContain('<li id="browse-filters">Six filters sit first in the rail.');
    expect(how).toContain("the alphabet, the coldest month's nights and the record low, each coldest first");
    expect(how).toContain('<a href="/group">/group</a>');
  });
});
