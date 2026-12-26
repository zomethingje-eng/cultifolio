/**
 * Round 273 (UX-5 5.2, 5.3, amendment 13). Proves:
 * 1. The search limit is one sentence wherever it is said, the wait rounded up to whole minutes, never under one.
 * 2. Compare's pairs: the first is the front page's (Rhipsalis baccifera and Opuntia basilaris, by rain); each line names
 *    its two figures in the reader's units; a pair is read from its pages as the index reads them, and a pair with a page
 *    or a figure missing is left out.
 * 3. A Growers row: the species, the tag, the grower, where, the day (the change's, else the posting's), and the opening
 *    line as written (the first line; of a long one, its first sentence).
 * On e24c956b: every test FAILED (no limitSentence, no compare-pairs, no latest-rows).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { limitSentence } from '$lib/ui/ref/searched';
import { COMPARE_PAIRS, pairLine, pairHref } from '$lib/browse/compare-pairs';
import { pairsFrom } from '$lib/server/compare-pairs';
import { latestRow, openingLine } from '$lib/growers/latest-rows';

describe('r273a 1: one limit, one sentence', () => {
  it('rounds the wait up to whole minutes, never under one', () => {
    expect(limitSentence(30)).toBe('Too many searches from this network. Try again in 1 minute.');
    expect(limitSentence(60)).toBe('Too many searches from this network. Try again in 1 minute.');
    expect(limitSentence(100)).toBe('Too many searches from this network. Try again in 2 minutes.');
    expect(limitSentence(null)).toBe('Too many searches from this network. Try again in 1 minute.');
    expect(limitSentence(0)).toBe('Too many searches from this network. Try again in 1 minute.');
  });
});

const copiapoa = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8'));
describe('r273a 2: Compare\'s pairs', () => {
  it('the first is the front page\'s pair, by its rain', () => {
    expect(COMPARE_PAIRS[0]).toMatchObject({ a: 'rhipsalis-baccifera', b: 'opuntia-basilaris', by: 'rain', group: 'Two cacti' });
    expect(COMPARE_PAIRS).toHaveLength(3);
    expect(new Set(COMPARE_PAIRS.flatMap((p) => [p.a, p.b])).size).toBe(6);
  });
  it('says the two figures in the reader\'s units', () => {
    const p = { group: 'Two cacti', by: 'rain' as const, a: { slug: 'a', name: 'A a', v: 650 }, b: { slug: 'b', name: 'B b', v: 50 } };
    expect(pairLine(p, 'metric')).toBe('Two cacti: 650 mm of rain a year beside 50 mm');
    expect(pairLine(p, 'us')).toBe('Two cacti: 25.6 inches of rain a year beside 2.0 in');
    const q = { group: 'Two pines', by: 'low' as const, a: { slug: 'a', name: 'A a', v: 11.4 }, b: { slug: 'b', name: 'B b', v: -51 } };
    expect(pairLine(q, 'metric')).toBe('Two pines: the coldest night on record 11.4 °C beside −51.0 °C');
    expect(pairHref(p)).toBe('/compare?s=a,b');
  });
  it('reads each pair from its pages, and leaves out a pair with a page or a figure missing', async () => {
    const pages: Record<string, unknown> = {
      x1: copiapoa,
      x2: { ...copiapoa, key: 'k1', name: { ...copiapoa.name, scientific: 'Copiapoa secunda' } },
      y1: copiapoa,
      z1: copiapoa,
      z2: { ...copiapoa, climate: { status: 'pending' } }
    };
    const pairs = [{ a: 'x1', b: 'x2', group: 'Two', by: 'rain' as const }, { a: 'y1', b: 'gone', group: 'Two', by: 'rain' as const }, { a: 'z1', b: 'z2', group: 'Two', by: 'low' as const }];
    const got = await pairsFrom(async (s) => (pages[s] as never) ?? null, pairs);
    expect(got).toHaveLength(1);
    expect(got[0].a).toMatchObject({ slug: 'x1', name: 'Copiapoa cinerea' });
    expect(got[0].b.name).toBe('Copiapoa secunda');
    expect(got[0].a.v).toBeGreaterThan(0);
    expect(got[0].a.v).toBe(got[0].b.v);
  });
});

describe('r273a 3: a Growers row', () => {
  const report = { species: { key: 'k1', name: 'Lithops lesliei' }, basis: 'record', setting: 'windowsill', hemisphere: 'south', words: 'Grown on a north sill for six years.\nWatered in summer only.' };
  it('names the species, the tag, the grower, where, the day and the opening line', () => {
    expect(latestRow({ rid: 'r1', report, grower: { name: 'A Grower' }, posted: '2026-11-02T10:00:00Z', updated: null })).toEqual({ rid: 'r1', species: 'Lithops lesliei', tag: 'From their record', grower: 'A Grower', where: expect.stringMatching(/, southern hemisphere$/), day: '2026-11-02', opening: 'Grown on a north sill for six years.' });
    expect(latestRow({ rid: 'r2', report: { ...report, basis: 'memory', words: undefined }, grower: { name: 'B' }, posted: '2026-11-02T10:00:00Z', updated: '2026-12-01T09:00:00Z' })).toMatchObject({ tag: 'From memory', day: '2026-12-01', opening: null });
  });
  it('keeps a long opening to its first sentence', () => {
    const long = `${'A sentence that goes on about the pot and the medium '.repeat(2)}ends here. ${'Then more words about the light and the water '.repeat(3)}`;
    expect(openingLine(long)).toMatch(/ends here\.$/);
    expect(openingLine('   \n  ')).toBeNull();
  });
});
