/**
 * Round 180 (docs/REVIEW-ROUND-180.md; the review hand-off's round 82): something a society can use.
 *
 * - A species whose CITES line says Appendix I or II has its record points shown and published rounded to 0.1 degree:
 *   the served copy and the export, never the stored dossier, and no figure moves (82.1). "Not decided" rounds nothing.
 * - The genus sheet's and the CSV's three columns: the records the climate rests on, the rain a year and the season, kept
 *   small in the browse table and empty, never 0, where the index holds none (82.2).
 * - /about/how and /about/formats say both.
 *
 * On ac7a199: FAILED (no cites-points module; the fixture's Copiapoa cinerea, CACTACEAE spp. Appendix II, exported its
 * points to three decimals; the index wrote no record count, the table and the CSV had no such columns; no anchors).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { roundedFor, roundDeg, withRoundedPoints, CITES_ROUND_DEG } from '$core/cites-points';
import { buildBundle } from '../../scripts/export-corpus-lib';
import { browseTableOf, habitatAt, SEASON_LETTER } from '$lib/browse/table';
import { columns } from '$lib/browse/csv';
import { recordsOf } from '$dossier/index-entry';
import { habitatLatOf, hemispheresDisagree } from '$core/hemisphere';

const COPIAPOA = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8'));
const onTenth = (x: number) => Math.abs(x * 10 - Math.round(x * 10)) < 1e-9;

describe('82.1: the points of a CITES Appendix I or II species, rounded where shown', () => {
  it('which pages: the page\'s own Appendix I or II, or a subspecies listed apart; never not decided or not asked', () => {
    expect(roundedFor({ status: 'ok', appendix: 'II' })).toBe('II');
    expect(roundedFor({ status: 'ok', appendix: 'I' })).toBe('I');
    expect(roundedFor({ status: 'ok', appendix: 'III' })).toBeNull();
    expect(roundedFor({ status: 'none', infra: [{ appendix: 'I' }] })).toBeNull();
    expect(roundedFor({ status: 'ok', appendix: 'II', infra: [{ appendix: 'I' }] })).toBe('I');
    expect(roundedFor({ status: 'undecided' })).toBeNull();
    expect(roundedFor({ status: 'skipped' })).toBeNull();
    expect(roundedFor(null)).toBeNull();
    expect(CITES_ROUND_DEG).toBe(0.1);
    expect(roundDeg(-25.261)).toBe(-25.3);
    expect(Object.is(roundDeg(-0.04), 0)).toBe(true);
  });
  it('Copiapoa cinerea (CACTACEAE spp., Appendix II): every point on a tenth, the rest of each row and every figure kept, the stored dossier not changed', () => {
    const before = JSON.stringify(COPIAPOA);
    const r = withRoundedPoints(COPIAPOA);
    expect(r).not.toBe(COPIAPOA);
    expect(JSON.stringify(COPIAPOA)).toBe(before);
    expect(r.occurrences.open).toHaveLength(COPIAPOA.occurrences.open.length);
    for (const p of r.occurrences.open) { expect(onTenth(p[0])).toBe(true); expect(onTenth(p[1])).toBe(true); }
    expect(r.occurrences.open[0]).toEqual([-25.3, -70.6, 1990, 'CL', 'PRESERVED_SPECIMEN', 'by']);
    expect(r.occurrences.pointsRounded).toEqual({ deg: 0.1, appendix: 'II' });
    expect(r.climate).toEqual(COPIAPOA.climate);
    expect(r.occurrences.nOpenInRange).toBe(COPIAPOA.occurrences.nOpenInRange);
  });
  it('a page not listed is the same object', () => {
    const d = { ...COPIAPOA, cites: { status: 'none', read: 'x' } };
    expect(withRoundedPoints(d)).toBe(d);
  });
  it('the export bundle publishes the rounded points', () => {
    const b = buildBundle({ index: [{ key: 'k2735933', slug: 'copiapoa-cinerea', name: 'Copiapoa cinerea' }] as never, dossiers: new Map([['k2735933', COPIAPOA]]) }, { version: 't', homepage: 'h', repo: 'r', today: '2026-12-03' });
    const out = JSON.parse(b.files['species/copiapoa-cinerea.json']);
    expect(out.occurrences.open.every((p: number[]) => onTenth(p[0]) && onTenth(p[1]))).toBe(true);
    expect(out.occurrences.pointsRounded.appendix).toBe('II');
  });
});

describe('82.2: the records, the rain a year and the season in the table and the CSV', () => {
  it('the index\'s record count is the climate\'s, and none without a habitat climate', () => {
    expect(recordsOf({ status: 'ok', records: 352 })).toBe(352);
    expect(recordsOf({ status: 'none', records: 3 })).toBeUndefined();
    expect(recordsOf({ status: 'ok' })).toBeUndefined();
  });
  it('kept small: counts with a sentinel, the season one letter; read back as null where none', () => {
    const e = (key: string, x: Record<string, unknown>) => ({ key, slug: key, name: `Copiapoa ${key}`, origin: [], climate: 'ok', ...x });
    const t = browseTableOf([e('k1', { rec: 352, rain: 23, yr: 'winter' }), e('k2', {})] as never);
    expect(t.rec).toEqual([352, 0]);
    expect(t.rain).toEqual([23, -1]);
    expect(t.yr).toBe(`${SEASON_LETTER.winter}-`);
    expect(habitatAt(t, 0)).toEqual({ rec: 352, rain: 23, yr: 'winter' });
    expect(habitatAt(t, 1)).toEqual({ rec: null, rain: null, yr: null });
    // A table written before has none of the three: none known.
    expect(habitatAt({}, 0)).toEqual({ rec: null, rain: null, yr: null });
  });
  it('the CSV names the three columns with their meaning and source', () => {
    const c = columns('2026-12-03');
    const heads = c.map((x) => x.head);
    expect(heads.slice(heads.indexOf('record_low_c'), heads.indexOf('record_low_c') + 4)).toEqual(['record_low_c', 'record_count', 'rain_mm_year', 'rain_season']);
    expect(c.find((x) => x.head === 'rain_mm_year')!.source).toContain('CHELSA');
  });
});

describe('the about pages', () => {
  it('say the rounding and the sheet', () => {
    const how = readFileSync('src/routes/about/how/+page.svelte', 'utf8');
    const formats = readFileSync('src/routes/about/formats/+page.svelte', 'utf8');
    expect(how).toContain('id="cites-points"');
    expect(how).toContain('id="genus-sheet"');
    expect(formats).toContain('<code>occurrences.pointsRounded</code>');
    expect(formats).toContain('Its <code>rec</code> is the count of records');
  });
});

describe('68 (the pipeline\'s part): the habitat year read in the hemisphere of the climate\'s typical cell', () => {
  const ok = (lat: number) => ({ status: 'ok', at: { lat, lon: 0 } });
  it('the typical cell first, the marker only without a habitat climate', () => {
    expect(habitatLatOf({ centroid: { lat: 2 }, climate: ok(-3) })).toBe(-3);
    expect(habitatLatOf({ centroid: { lat: 2 }, climate: { status: 'pending' } })).toBe(2);
    expect(habitatLatOf({ climate: { status: 'not-asked' } })).toBeNull();
    expect(habitatLatOf({ climate: ok(-25.3) })).toBe(-25.3);
  });
  it('lists a page whose marker and cell lie either side of the equator, and no other', () => {
    expect(hemispheresDisagree({ centroid: { lat: 2 }, climate: ok(-3) })).toBe(true);
    expect(hemispheresDisagree({ centroid: { lat: 2 }, climate: ok(3) })).toBe(false);
    expect(hemispheresDisagree({ centroid: { lat: 0 }, climate: ok(-3) })).toBe(false);
    expect(hemispheresDisagree({ centroid: { lat: 2 }, climate: { status: 'pending' } })).toBe(false);
  });
  it('the sheet, the species page, Compare and the export read it so; --index lists the pages; /about/how says it', () => {
    for (const f of ['src/lib/dossier/sheet.ts', 'src/routes/species/[slug]/+page.svelte', 'src/routes/compare/+page.svelte', 'scripts/export-corpus-lib.ts'])
      expect(readFileSync(f, 'utf8'), f).toContain('habitatLatOf(');
    expect(readFileSync('scripts/build-dossiers.ts', 'utf8')).toContain('hemispheres.txt');
    expect(readFileSync('src/routes/about/how/+page.svelte', 'utf8')).toContain('id="habitat-hemisphere"');
  });
});
