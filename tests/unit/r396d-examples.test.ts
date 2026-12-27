/**
 * Round 396 (the reviewer's reply 100): no species the site shows as an example has a climate read from few records.
 * Astrophytum asterias, read from 7, stood in the front page's pair and in Compare's first; three of the front page's fifty
 * stood on 3, 5 and 8 (Hibiscus syriacus, Aloe vera, Delonix regia). Proves:
 * 1. the pairs, against the records of each species' page, read on 24 December 2026 into fixtures/example-records.json;
 *    and against the corpus itself where it is on this PC (static/s/v3 is not in git);
 * 2. the fifty, by the rule that makes them: under 12 records a species is none of them, at 12 it is; the search's examples
 *    are taken from the fifty (`exampleNames`);
 * 3. the plant under the search, Welwitschia mirabilis, a fixed choice;
 * 4. /api/dossier says why a page gives no zone (`whyNoZone`), for few records and for a part-sea cell.
 * 6. Round 415 (the reviewer's reply 111): no example carries a mark on a figure it prints: not "reads high" on its rain
 *    (Copiapoa cinerea's stood in the pair), nor "reads warm" on its record low, where the corpus is on this PC.
 * On 47006675: 1 FAILED on astrophytum-asterias, 2 on the species of 11 records.
 */
import { whyNoLow } from '$lib/ui/grow/no-low';
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { FRONT_PAIR } from '$lib/ui/front-pair';
import { COMPARE_PAIRS } from '$lib/browse/compare-pairs';
import { FRONT_PLANT } from '$lib/server/todays-plant';
import { exampleNames, todayPool } from '$dossier/todays-plant';
import { whyNoZone } from '$dossier/read-in-part';
import { FEW_CELLS, FEW_RECORDS } from '$core/few-records';

const HELD = JSON.parse(readFileSync('tests/unit/fixtures/example-records.json', 'utf8')) as { read: string; species: Record<string, { records: number; cells: number }> };
const EXAMPLES = [...new Set([...FRONT_PAIR, ...COMPARE_PAIRS.flatMap((p) => [p.a, p.b]), FRONT_PLANT])];
const row = (slug: string, x: Record<string, unknown> = {}) => ({ key: `k-${slug}`, slug, name: `Testia ${slug}`, common: `plant ${slug}`, grown: 5, climate: 'ok', low: -3, thumb: 't', photos: 3, rec: 40, ...x });

describe('r396d: no example rests on few records', () => {
  it('1, 3. the pairs and the plant under the search', () => {
    for (const s of EXAMPLES) {
      expect(HELD.species[s], `${s} is not in fixtures/example-records.json`).toBeTruthy();
      expect(HELD.species[s].records, s).toBeGreaterThanOrEqual(FEW_RECORDS);
      expect(HELD.species[s].cells, s).toBeGreaterThanOrEqual(FEW_CELLS);
    }
    expect(Object.keys(HELD.species).sort()).toEqual([...EXAMPLES].sort()); // and nothing kept that is no example now
  });
  it.skipIf(!existsSync('static/s/v3/index.json'))('1. and on the pages themselves, where the corpus is here', () => {
    const ix = JSON.parse(readFileSync('static/s/v3/index.json', 'utf8')) as Array<{ slug: string; rec?: number }>;
    if (ix.length < 1000) return; // a folder with a few pages for a trial
    const by = new Map(ix.map((e) => [e.slug, e.rec ?? 0]));
    for (const s of EXAMPLES) expect(by.get(s), s).toBeGreaterThanOrEqual(FEW_RECORDS);
  });
  it.skipIf(!existsSync('static/s/v3/index.json'))('6. no example carries a mark on a figure it prints, where the corpus is here', () => {
    const ix = JSON.parse(readFileSync('static/s/v3/index.json', 'utf8')) as Array<{ slug: string; wet?: 1; sea?: 1 }>;
    if (ix.length < 1000) return;
    const by = new Map(ix.map((e) => [e.slug, e]));
    for (const s of EXAMPLES) { expect(by.get(s)?.wet, `${s}: reads high`).toBeUndefined(); expect(by.get(s)?.sea, `${s}: reads warm`).toBeUndefined(); }
  });
  it('6. the pair names no species of the ground where rain reads high', () => expect(EXAMPLES).not.toContain('copiapoa-cinerea'));
  it('2. the fifty, and the search\'s examples from them', () => {
    const pool = todayPool([row('a', { rec: 11 }), row('b', { rec: 12 }), row('c')] as never);
    expect(pool.map((p) => p.slug)).toEqual(['b', 'c']);
    expect(exampleNames(pool, 0, null).map((p) => p.slug)).toEqual(['b', 'c']);
    expect(readFileSync('src/routes/about/how/+page.svelte', 'utf8')).toContain('with a habitat climate read from 12 spots or more, a record low read in a cell of 80% land or more,');
  });
  it('4. a program is told why there is no zone', () => {
    const c = { status: 'ok', extremes: {}, landFraction: 1, records: 40 };
    expect(whyNoZone({ climate: { ...c, records: 3 } })).toBe('the climate rests on 3 wild spots: too few for a zone');
    expect(whyNoZone({ climate: { ...c, landFraction: 0.6 } })).toMatch(/under 80% land/);
    expect(whyNoZone({ climate: c, hardiness: {} })).toBeNull();
    expect(whyNoZone({ climate: { ...c, extremes: null, records: 3 } })).toBeNull();
  });
  it('5. Today says why it has no cold figure for a species, in every case', () => {
    const ex = { minAbs: 4, minP01: 5, maxP99: 30, years: 44, frostDaysPerYear: 0, lapseAppliedM: 0 };
    expect(whyNoLow({ status: 'ok', extremes: ex })).toBeNull();
    expect(whyNoLow({ status: 'ok', extremesStatus: 'sea' })).toMatch(/mostly sea/);
    for (const c of [{ status: 'ok', extremesStatus: 'lapse' }, { status: 'ok', extremes: ex, extremesStatus: 'lapse' }, { status: 'ok', extremesStatus: 'refused' }, { status: 'ok', extremesStatus: 'coarse' }, { status: 'ok' }, { status: 'none' }, { status: 'pending' }, undefined]) expect(whyNoLow(c)).toMatch(/^[A-Z].*\.$/);
  });
});
