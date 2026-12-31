/**
 * Round 436 (three outside reviews), what growers' reports say, by the rules alone:
 *
 * 1. The species page's card says each report's hemisphere, and what a lost plant was lost to where its grower said.
 * 2. One month's waterings are one sentence, and the line of the record above does not say them again.
 * 3. "Latest reports" is one row a grower, with the plant's everyday name.
 * 4. The plants that have a report: counted, named by the reference, a plant it has no page for left out, a reference that
 *    does not answer said as not read.
 * 5. The form and /about/how say which fields are left out, and the form that what is typed is read by all.
 *
 * On b40a0736: 1 FAILED (no hemisphere, "lost after 2 years" and no more; its third passes there, and guards), 2 FAILED ("1 watering, in the log of Dec 2026" under
 * "1 watering · log of Dec 2026"), 3 FAILED (one grower's three), 4 FAILED (no ./plant-rows), 5 FAILED ("Never posted").
 */
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import * as rows from '$lib/growers/latest-rows';
import * as words from '$lib/growers/card';
import type { Report } from '$lib/growers/report';

const r = (o: Partial<Report> = {}): Report => ({ format: 5, draft: 'dbppppppppp', kind: 'growing', basis: 'memory', subject: 'plant', species: { key: 'k1', name: 'Aloe ferox' }, written: '2026-12-26', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive' }, licence: 'CC-BY-4.0', words: 'Bone dry from May to September.', ...o });
const what = (o: Partial<Report>) => rows.glanceLine({ rid: 'a', report: r(o), grower: { name: 'Ana' } }).what;
const lost = (cause: Report['cause'], ageMonths?: number) => what({ kind: 'loss', hemisphere: 'south', status: { state: 'lost', ...(ageMonths ? { ageMonths } : {}) }, ...(cause ? { cause } : {}) });

describe('1. the card on a species page', () => {
  it('says the hemisphere, beside where the plant grew', () => {
    expect(what({ hemisphere: 'south', stoodMonths: 300 })).toBe('Ana · 25 years in a greenhouse, southern hemisphere · alive when written · from memory');
    expect(what({})).toBe('Ana · in a greenhouse, northern hemisphere · alive when written · from memory');
  });
  it('says what a lost plant was lost to, where its grower said', () => {
    expect(lost('cold', 24)).toBe('Ana · in a greenhouse, southern hemisphere · it died after 2 years, of cold · from memory');
    expect(lost('cold')).toContain(' · it died, of cold · ');
    expect(lost('dry', 24)).toContain(' · it died after 2 years, too dry · ');
    expect(lost('rooted')).toContain(' · it died, never rooted · ');
    expect(lost({ other: 'vine weevil' }, 24)).toContain(' · it died after 2 years: “vine weevil” · ');
  });
  it('and says no cause where the report gives none, or its grower was not sure', () => {
    expect(lost(undefined, 24)).toContain(' · it died after 2 years · ');
    expect(lost('unsure')).toContain(' · it died · ');
  });
});

describe('2. one month of waterings', () => {
  const month = (n: number, o: Partial<Report> = {}) => r({ basis: 'record', waterings: { byMonth: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, n], from: '2026-12', to: '2026-12' }, evidence: { lines: 2, first: '2026-12', last: '2026-12', waterings: n }, ...o });
  it('is one sentence, and the line above is not drawn for it', () => {
    expect(words.wateringsOneMonth(month(1))).toBe('One watering recorded in December 2026');
    expect(words.wateringsOneMonth(month(12))).toBe('12 waterings recorded in December 2026');
    expect(words.evidenceBeside(month(1))).toBeNull();
    const copied = words.reportText(month(1), { name: 'Ana', posted: '2026-12-26T10:00:00Z', url: 'https://x', temp: String });
    expect(copied.match(/watering/g)).toHaveLength(1);
  });
  it('the line keeps what else the record holds, and stands whole beside more than one month', () => {
    expect(words.evidenceBeside(month(1, { evidence: { lines: 3, first: '2026-12', last: '2026-12', waterings: 1, repots: 1 } }))).toBe('1 repot · log of Dec 2026');
    const two = r({ basis: 'record', waterings: { byMonth: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1], from: '2026-11', to: '2026-12' }, evidence: { lines: 3, first: '2026-11', last: '2026-12', waterings: 2 } });
    expect(words.evidenceBeside(two)).toBe('2 waterings · log from Nov 2026 to Dec 2026');
  });
});

describe('3. latest reports', () => {
  const x = (rid: string, gid: string, day: number) => ({ rid, gid, posted: `2026-12-${day}T10:00:00Z`, updated: null });
  it('one row a grower, the newest of each, three at most', () => {
    expect(rows.latestThree([x('a1', 'a', 20), x('b1', 'b', 22), x('a2', 'a', 24), x('a3', 'a', 26)]).map((c) => c.rid)).toEqual(['a3', 'b1']);
    expect(rows.latestThree(['a', 'b', 'c', 'd'].map((g, i) => x(g, g, 20 + i))).map((c) => c.rid)).toEqual(['d', 'c', 'b']);
  });
  it('the everyday name where the reference gives one', () => {
    const c = { rid: 'a', report: r(), grower: { name: 'Ana' }, posted: '2026-12-26T10:00:00Z', updated: null };
    expect(rows.latestRow(c, 'bitter aloe').common).toBe('bitter aloe');
    expect('common' in rows.latestRow(c, null)).toBe(false);
  });
});

describe('4. the plants that have a report', () => {
  const reports = [{ key: 'k2' }, { key: 'k1' }, { key: 'k2' }, { key: 'k3' }, { key: 'k9' }];
  const names = new Map<string, { name: string; common?: string | null }>([['k1', { name: 'Crassula ovata', common: 'jade plant' }], ['k2', { name: 'Aloe ferox', common: null }], ['k3', { name: 'Ficus carica', common: 'edible fig' }]]);
  it('counted once each, by the name each opens with; one with no page has no row', async () => {
    const { plantCounts, plantRows } = await import('$lib/growers/plant-rows');
    expect(plantCounts(reports)).toEqual([{ key: 'k2', n: 2 }, { key: 'k1', n: 1 }, { key: 'k3', n: 1 }, { key: 'k9', n: 1 }]);
    expect(plantRows(plantCounts(reports), names)).toEqual([{ key: 'k2', n: 2, name: 'Aloe ferox', common: null }, { key: 'k3', n: 1, name: 'Ficus carica', common: 'edible fig' }, { key: 'k1', n: 1, name: 'Crassula ovata', common: 'jade plant' }]);
  });
  it('none with no report, and the reference not asked; a reference that does not answer is not read, never none', async () => {
    const asked = vi.fn(async () => { throw new Error('503'); });
    vi.doMock('$lib/server/dossiers', async (real) => ({ ...(await real<object>()), corpusNow: asked }));
    const { plantsOf } = await import('$lib/server/growers-species');
    expect(await plantsOf(undefined as never, fetch, [], 12)).toEqual({ rows: [], all: 0 });
    expect(asked).not.toHaveBeenCalled();
    expect(await plantsOf(undefined as never, fetch, reports, 12)).toBeNull();
    vi.doUnmock('$lib/server/dossiers');
  });
});

describe('5. what is left out, and what is read', () => {
  it('the form and /about/how name the fields left out, and neither says what is typed is never posted', () => {
    const form = readFileSync('src/lib/growers/ReportForm.svelte', 'utf8'), how = readFileSync('src/routes/about/how/+page.svelte', 'utf8');
    expect(form).toContain('<span class="eyebrow">These private fields are left out</span>');
    expect(form).toContain('Readers see everything you type here, including any place you name.');
    expect(how).toContain("These private fields are left out: {NEVER.join(', ')}.");
    expect(form.includes('>Never posted<') || how.includes('Never posted:')).toBe(false);
  });
});
