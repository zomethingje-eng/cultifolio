/**
 * Round 419 (docs/REVIEW-ROUND-419.md): a plant this reference holds only a few wild places for has them shown and published rounded to
 * 0.1 degree, whatever CITES says: a climate on three grid cells or fewer, or records that all fall in three squares of 0.1 degree or fewer (rounds 420 and 421; r421a).
 *
 * - which pages, and which not: four cells, four squares, no record at all;
 * - every place of the copy served and of the export on a tenth, the stored page and every figure as they were;
 * - the page's sentence, which says how few and nothing of rarity; where CITES lists the plant, its sentence alone;
 * - once rounded, a page stays so until it holds 12 records and five squares.
 *
 * On f18fbc6c: FAILED (no `fewPlaces`; a page of three cells that CITES does not list was served as stored).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { asServed, fewPlaces, leastSquares, markFewPlaces, roundedWhy, roundedWords } from '$core/cites-points';
import { buildBundle } from '../../scripts/export-corpus-lib';
import { sheetOf } from '$dossier/sheet';
import { leftWords } from '$lib/ui/grow/day-one';
import { Occurrences } from '$dossier/schema';
import * as v from 'valibot';

// The fixture page with every position moved by an invented hundredth, and no CITES line: the test's own places.
const BASE = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8'));
const finer = (x: number) => Number((x + 0.0123).toFixed(4));
for (const q of BASE.occurrences.open) { q[0] = finer(q[0]); q[1] = finer(q[1]); }
for (const q of [BASE.centroid, BASE.climate.at]) { q.lat = finer(q.lat); q.lon = finer(q.lon); }
BASE.cites = { status: 'none' };
const page = (cells: number, records = 9) => ({ ...BASE, climate: { ...BASE.climate, cells, records } });
const bare = (open: number, squares = open) => ({ ...BASE, climate: { status: 'none' }, occurrences: { ...BASE.occurrences, open: Array.from({ length: open }, (_, i) => [10.0123 + (i % squares), 20.0123 + i / 10000 - (i % squares), 1990, 'CL', 'PRESERVED_SPECIMEN', 'by']), nOpenInRange: open } });
const onTenth = (x: number) => Math.abs(x * 10 - Math.round(x * 10)) < 1e-9;
const placesOf = (d: any): number[] => [...d.occurrences.open.flatMap((p: number[]) => p.slice(0, 2)), d.centroid.lat, d.centroid.lon, ...(d.climate.at ? [d.climate.at.lat, d.climate.at.lon] : [])];

describe('round 419: a few wild places are shown rounded', () => {
  it('which pages', () => {
    expect([1, 2, 3, 4, 40].map((n) => fewPlaces(page(n)))).toEqual([true, true, true, false, false]);
    expect([0, 1, 3, 4].map((n) => fewPlaces(bare(n)))).toEqual([false, true, true, false]);
    // Round 420: with no climate the places are counted and not the records. On 72197919: FAILED (nine records in three squares were exact).
    expect([[9, 3], [4, 1], [9, 4], [40, 2]].map(([n, q]) => fewPlaces(bare(n, q)))).toEqual([true, true, false, true]);
    // Many records in three cells are still three places.
    expect(fewPlaces(page(3, 500))).toBe(true);
    expect(fewPlaces(null)).toBe(false);
  });
  it('every place served and exported is on a tenth; the stored page and the figures do not move', () => {
    for (const d of [page(3), bare(2)]) {
      const was = JSON.stringify(d), s: any = asServed(d);
      expect(JSON.stringify(d)).toBe(was);
      expect(placesOf(d).every(onTenth)).toBe(false);
      expect(placesOf(s).every(onTenth)).toBe(true);
      expect(s.occurrences.pointsRounded).toEqual({ deg: 0.1, few: true });
      expect(v.safeParse(Occurrences, s.occurrences).success).toBe(true);
      expect(s.occurrences.nOpenInRange).toBe(d.occurrences.nOpenInRange);
      expect(s.climate.months).toEqual(d.climate.months);
      const b = buildBundle({ index: [{ key: 'k2735933', slug: 'copiapoa-cinerea', name: 'Copiapoa cinerea' }] as never, dossiers: new Map([['k2735933', d]]) as never }, { version: 't', homepage: 'h', repo: 'r', today: '2026-12-26' });
      expect(placesOf(JSON.parse(b.files['species/copiapoa-cinerea.json'])).every(onTenth)).toBe(true);
    }
    expect(onTenth((sheetOf(page(3) as never) as any).habitatLat)).toBe(true);
    const four = page(4); expect(asServed(four)).toBe(four);
  });
  it('the sentence, and the CITES one alone where CITES lists the plant', () => {
    const words = roundedWords({ deg: 0.1, few: true }, { status: 'none' });
    expect(words).toBe("This reference holds few wild places for this plant, so the points and the marker are shown rounded to 0.1° (about 10\u00a0km), here and in this page's own data file.");
    expect(words).not.toMatch(/rare|threat|danger|endanger|collector/i);
    const listed: any = asServed({ ...page(3), cites: { status: 'ok', appendix: 'II' } });
    expect(roundedWhy({ ...page(3), cites: { status: 'ok', appendix: 'II' } })).toBe('II');
    expect(listed.occurrences.pointsRounded).toEqual({ deg: 0.1, appendix: 'II' });
  });
  it('once rounded it stays so until it holds 12 records and five squares', () => {
    // The records a build read: by default as many places as cells.
    const next = (before: any, now: any, all = { read: 99, records: now.climate.records ?? now.occurrences.open.length, squares: now.climate.cells ?? leastSquares(now.occurrences.open) }) => { const d = structuredClone(now); markFewPlaces(before, d, all); return d; };
    const four = next(page(3), page(4, 30));
    expect(four.occurrences.fewPlaces).toBe(true);
    expect(roundedWhy(four)).toBe('few');
    expect((asServed(four) as any).occurrences.fewPlaces).toBeUndefined(); // the mark is the store's own
    expect(roundedWhy(next(four, page(4, 31)))).toBe('few');
    expect(roundedWhy(next(four, page(5, 11)))).toBe('few');
    expect(roundedWhy(next(four, page(5, 12)))).toBeNull();
    expect(roundedWhy(next(bare(2), bare(8)))).toBe('few');
    // A page that was never rounded is not marked, nor one that is of few places still.
    for (const [a, b] of [[page(9), page(4)], [null, page(4)], [page(3), page(3)]] as const) expect(next(a, b).occurrences.fewPlaces).toBeUndefined();
  });
  it('the builder marks a page as it writes it', () => {
    const src = readFileSync('scripts/build-dossiers.ts', 'utf8');
    expect(src.indexOf('markFewPlaces(prevFile, d, notAgain ? undefined : r.inRange);')).toBeGreaterThan(0);
    expect(src.indexOf('markFewPlaces(prevFile, d, notAgain ? undefined : r.inRange);')).toBeLessThan(src.indexOf('d.changed = stampOnBuild(d, prevFile, sha1);'));
  });
  it('/about/how says the rule and its limit, /about/formats the field', () => {
    const how = readFileSync('src/routes/about/how/+page.svelte', 'utf8').replace(/\s+/g, ' ');
    expect(how).toContain('A plant with four places or more is shown exactly, unless CITES lists it, a source says it is taken illegally from the wild, or CITES lists its genus for other populations and it is not settled that no record of it stands there.' /* round 433's third reason, in the reviewer's words of reply 135 */);
    expect(how).toContain('until it holds 12 spots and five such places');
    expect(readFileSync('src/routes/about/formats/+page.svelte', 'utf8')).toContain('undecided?, few?, scoped?, taken? }');
  });
  it("Today's day-one list counts what is left of its four in words", () => {
    expect([4, 3, 2, 1].map(leftWords)).toEqual(['four things', 'three of four things left', 'two of four things left', 'one of four things left']);
  });
});
