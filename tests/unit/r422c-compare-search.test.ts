/**
 * Round 422 (docs/REVIEW-ROUND-422.md; the fourth outside reviews), read without a server. Proves:
 *
 * 1. Compare with three plants, one's nights reading warm: the other two's cold rows are marked where they differ, the third's cell is
 *    left out of the mark and the row names it; with two plants, one reading warm, no mark, and it says so, as before.
 * 2. `nativeTo`: a row's native range in words, and nothing where none is held.
 * 3. The place box: "Congo" gives both countries and opens neither; the other names of each open the right one.
 * 4. A page rounded for its few places says so only where it draws a point or a marker (read live on 27 December: five pages of five
 *    with neither said "the points and the marker are shown rounded").
 *
 * On 9b774beb: 1 FAILED (the third plant took the marks off), 2 and 3 FAILED (no such words; Congo opened Congo-Brazzaville).
 */
import { describe, it, expect, afterAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseDossier } from '$dossier/schema';
import { nativeTo } from '$lib/browse/row-words';
import { liveRows } from '$lib/browse/where-live';
import { placesOf } from '$lib/browse/place-names';
import { roundedSeen } from '$core/cites-points';
import { mount, stopMounting } from './helpers/mount';

const raw = () => JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8'));
/** The page's own dossier under another name, its lowest nights moved by `by` degrees, its cell of so much land. */
const plant = (n: string, by: number, land: number) => {
  const d = raw(), x = d.climate.extremes;
  return parseDossier({ ...d, key: `k${n.charCodeAt(0)}`, slug: `test-${n}`, name: { ...d.name, scientific: `Testia ${n}` }, climate: { ...d.climate, landFraction: land, extremes: { ...x, minP01: x.minP01 + by, minAbs: x.minAbs + by } } });
};

describe('r422c 1: a figure that reads warm is left out, and the others compared', () => {
  afterAll(() => stopMounting(), 60_000);
  const rows = async (...items: unknown[]) => {
    const m = await mount('src/routes/compare/+page.svelte', { data: { items, missing: [], units: 'metric' } });
    try {
      return await m.page.locator('.row:has(> .rowlab)').evaluateAll((rs) => rs.map((r) => ({ t: r.querySelector('.rowlab')!.textContent!.replace(/\s+/g, ' '), on: r.classList.contains('differs'), out: [...r.querySelectorAll('.cell')].map((c) => c.classList.contains('out')) })).filter((r) => /Cold floor|record/i.test(r.t) && !/Records/.test(r.t)));
    } finally { await m.close(); }
  };
  it('three plants', async () => {
    const got = await rows(plant('a', 0, 1), plant('b', -20, 1), plant('c', -5, 0.58));
    expect(got).toHaveLength(2);
    for (const r of got) {
      expect(r.on, r.t).toBe(true);
      expect(r.out).toEqual([false, false, true]);
      expect(r.t).toContain('Compared without Testia c, which reads warm.');
      expect(r.t).not.toContain('Not marked');
    }
  });
  it('three plants, the two sound ones alike: no mark', async () => {
    for (const r of await rows(plant('a', 0, 1), plant('b', 0, 1), plant('c', -20, 0.58))) expect([r.on, r.t.includes('Compared without')]).toEqual([false, false]);
  });
  it('two plants: as before', async () => {
    for (const r of await rows(plant('a', 0, 1), plant('c', -20, 0.58))) { expect(r.on).toBe(false); expect(r.t).toContain('Not marked as differing: one of these reads warm.'); }
  });
});

it('r422c 2: a native range in words', () => {
  expect([[], ['Hainan'], ['Laos', 'Hainan'], ['Laos', 'Hainan', 'Assam'], ['Venezuela', 'Bolivia', 'Peru', 'Chile']].map((origin) => nativeTo({ origin }))).toEqual(['', 'native to Hainan', 'native to Laos and Hainan', 'native to Laos, Hainan and Assam', 'native to Venezuela, Bolivia and 2 more']);
});

it('r422c 3: Congo', () => {
  const at = (w: string) => liveRows(w, { region: () => 1, country: () => 1 });
  expect([at('Congo').rows.map((r) => r.label), at('Congo').one]).toEqual([['Congo', 'DR Congo'], null]);
  for (const w of ['DRC', 'Zaire', 'Democratic Republic of the Congo', 'DR Congo']) expect(at(w).rows[0].label, w).toBe('DR Congo');
  // In the search box the row is the country itself, not "DRC: in DR Congo".
  expect(placesOf('DRC', () => []).map((p) => (p.kind === 'region' ? [p.r.code, p.via] : []))).toEqual([['ZAI', undefined]]);
  expect(at('Republic of the Congo').rows[0].label).toBe('Congo');
});

it('r422c 4: rounded, and something to see it on', () => {
  const pointsRounded = { deg: 0.1, few: true };
  expect([{ occurrences: { pointsRounded, open: [] } }, { occurrences: { pointsRounded } }, { occurrences: { open: [[1, 2]] } }, { occurrences: { pointsRounded, open: [[1, 2]] } }, { occurrences: { pointsRounded, open: [] }, centroid: { lat: 1, lon: 2 } }].map(roundedSeen)).toEqual([false, false, false, true, true]);
});
