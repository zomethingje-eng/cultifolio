/**
 * Round 180 (docs/REVIEW-ROUND-180.md; the review hand-off's round 82): something a society can use.
 *
 * - A species whose CITES line says Appendix I, II or III, or that its listing is not decided (both since round 377; on 51e2f36e
 *   those two rounded nothing), has its record points shown and published rounded to 0.1 degree: the served copy and the
 *   export, never the stored dossier, and no figure moves (82.1).
 * - The genus sheet's and the CSV's three columns: the records the climate rests on, the rain a year and the season, kept
 *   small in the browse table and empty, never 0, where the index holds none (82.2).
 * - /about/how and /about/formats say both.
 *
 * On ac7a199: FAILED (no cites-points module; the fixture's Copiapoa cinerea, CACTACEAE spp. Appendix II, exported its
 * points to three decimals; the index wrote no record count, the table and the CSV had no such columns; no anchors).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { asServed, roundedFor, roundDeg, roundedWords, withRoundedPoints, CITES_ROUND_DEG } from '$core/cites-points';
import { buildBundle } from '../../scripts/export-corpus-lib';
import { browseTableOf, habitatAt, SEASON_LETTER } from '$lib/browse/table';
import { columns } from '$lib/browse/csv';
import { recordsOf } from '$dossier/index-entry';
import { sheetOf } from '$dossier/sheet';
import { habitatLatOf, hemispheresDisagree } from '$core/hemisphere';

// The fixture holds its positions to a tenth and the corpus stores finer ones, so the stored page here is the fixture with
// every position moved by an invented hundredth.
const COPIAPOA = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8'));
const OFF = 0.0123, finer = (x: number) => Number((x + OFF).toFixed(4));
for (const q of COPIAPOA.occurrences.open) { q[0] = finer(q[0]); q[1] = finer(q[1]); }
for (const q of [COPIAPOA.centroid, COPIAPOA.climate.at]) { q.lat = finer(q.lat); q.lon = finer(q.lon); }
const onTenth = (x: number) => Math.abs(x * 10 - Math.round(x * 10)) < 1e-9;

describe('82.1: the points of a CITES Appendix I or II species, rounded where shown', () => {
  it('which pages: the page\'s own Appendix, a subspecies listed apart, or not decided; never not asked', () => {
    expect(roundedFor({ status: 'ok', appendix: 'II' })).toBe('II');
    expect(roundedFor({ status: 'ok', appendix: 'I' })).toBe('I');
    expect(roundedFor({ status: 'ok', appendix: 'III' })).toBe('III');
    expect(roundedFor({ status: 'none' })).toBeNull();
    expect(roundedFor({ status: 'none', infra: [{ appendix: 'III' }] })).toBe('III');
    expect(roundedFor({ status: 'ok', appendix: 'II', infra: [{ appendix: 'I' }] })).toBe('I');
    expect(roundedFor({ status: 'undecided' })).toBe('undecided');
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
    // Round 375: the climate's place is rounded too, so all but where it was read is the stored one's.
    const figures = ({ at: _a, cell: _c, edge: _e, ...rest }: Record<string, unknown>) => rest;
    expect(figures(r.climate)).toEqual(figures(COPIAPOA.climate));
    expect(r.occurrences.nOpenInRange).toBe(COPIAPOA.occurrences.nOpenInRange);
  });
  it('round 377: Appendix III and not decided are rounded whole, and the page says which', () => {
    const read = (cites: object) => asServed({ ...COPIAPOA, cites });
    const euphorbia = { status: 'undecided', detail: 'CITES lists the succulent species of Euphorbia (Euphorbia spp., Appendix II); Kew gives this one no life form' };
    for (const c of [{ status: 'ok', appendix: 'III' }, euphorbia, { status: 'undecided', detail: 'x' }]) {
      const r = read(c);
      for (const p of r.occurrences.open) { expect(onTenth(p[0])).toBe(true); expect(onTenth(p[1])).toBe(true); }
      for (const p of [r.centroid, r.climate.at]) { expect(onTenth(p.lat)).toBe(true); expect(onTenth(p.lon)).toBe(true); }
    }
    expect(read(euphorbia).occurrences.pointsRounded).toEqual({ deg: 0.1, undecided: true });
    expect(roundedWords({ deg: 0.1 }, euphorbia)).toBe('CITES lists the succulent species of Euphorbia. Whether this is one is not decided here, so its points are rounded to 0.1°.');
    expect(roundedWords({ deg: 0.1 }, { status: 'undecided', detail: 'x' })).toBe('Whether CITES lists this plant is not decided here, so its points are rounded to 0.1°.');
    // A cactus is listed by its family: a page stored before that was read says how it is listed is open, never whether (the reviewer's reply 95).
    expect(roundedWords({ deg: 0.1 }, { status: 'undecided', detail: "CITES lists Pelecyphora spp. in Appendix I by its own reference's genus; Kew holds x" })).toBe('How CITES lists this plant is not decided here, so its points are rounded to 0.1°.');
    expect(roundedWords({ deg: 0.1, appendix: 'II' }, { status: 'ok', appendix: 'II', atLeast: true })).toContain('in Appendix II at least.');
    expect(roundedWords({ deg: 0.1, appendix: 'III' }, { status: 'ok', appendix: 'III' })).toContain('because CITES lists this plant in Appendix III.');
    expect(roundedWords({ deg: 0.1, appendix: 'III' }, { status: 'none' })).toContain('a subspecies or variety of this plant');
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

/** Round 375: the whole of the copy served and exported. A test counts decimals: no coordinate is written here or printed by a failure. */
describe('round 375: every place of a CITES Appendix I or II species, rounded where shown', () => {
  const decimals = (x: unknown) => (typeof x === 'number' ? (String(x).split('.')[1] ?? '').length : -1);
  /** The page with all it can hold: two contributing cells off the shapes. */
  const FULL = { ...COPIAPOA, climate: { ...COPIAPOA.climate, edge: [[finer(-25.2), finer(-70.4), 'coast'], [finer(-0.1), finer(10), 'buffer']] } };
  const places = (d: any) => ({
    marker: [d.centroid.lat, d.centroid.lon].map(decimals), climate: [d.climate.at.lat, d.climate.at.lon].map(decimals),
    edge: d.climate.edge.flatMap((e: unknown[]) => e.slice(0, 2)).map(decimals), points: d.occurrences.open.flatMap((p: unknown[]) => p.slice(0, 2)).map(decimals)
  });
  const finest = (d: any) => Object.fromEntries(Object.entries(places(d)).map(([k, v]) => [k, Math.max(...v) <= 1]));
  const ALL = { marker: true, climate: true, edge: true, points: true };
  const bundle = (d: unknown) => buildBundle({ index: [{ key: 'k2735933', slug: 'copiapoa-cinerea', name: 'Copiapoa cinerea' }] as never, dossiers: new Map([['k2735933', d]]) as never }, { version: 't', homepage: 'h', repo: 'r', today: '2026-12-23' });

  it('the served dossier: no place finer than a tenth, and the climate cell not named', () => {
    const r = withRoundedPoints(FULL);
    expect(finest(r)).toEqual(ALL);
    expect(r.climate.cell === FULL.climate.cell).toBe(false);
    expect(r.centroid.how.endsWith('; shown rounded to 0.1°, as its points are')).toBe(true);
    expect([r.centroid.n, r.centroid.share]).toEqual([FULL.centroid.n, FULL.centroid.share]);
  });
  it('the export: its JSON and its species.csv', () => {
    const b = bundle(FULL);
    expect(finest(JSON.parse(b.files['species/copiapoa-cinerea.json']))).toEqual(ALL);
    const [head, line] = b.files['species.csv'].replace('\ufeff', '').split(/\r?\n/).map((l) => l.match(/("([^"]|"")*"|[^,]*)(,|$)/g)!.map((x) => x.replace(/,$/, '')));
    const at = (h: string) => Number(line[head.indexOf(h)]);
    expect([decimals(at('marker_lat')), decimals(at('marker_lon'))].every((n) => n >= 0 && n <= 1)).toBe(true);
  });
  it('the sheet a plant page and Compare read holds its latitudes to a tenth', () => {
    const s = sheetOf(FULL as never) as any;
    expect([s.centroid.lat, s.habitatLat, s.climate.at.lat].map(decimals).every((n) => n <= 1)).toBe(true);
  });
  it('a marker is rounded where a page has no open points, and a place by the equator keeps its hemisphere', () => {
    const { open: _o, ...none } = COPIAPOA.occurrences;
    expect(decimals((withRoundedPoints({ ...FULL, occurrences: none }) as any).centroid.lat)).toBeLessThanOrEqual(1);
    const near = (lat: number) => (withRoundedPoints({ ...FULL, centroid: { ...FULL.centroid, lat }, climate: { ...FULL.climate, at: { lat, lon: 0 } } }) as any);
    expect([near(-0.025).climate.at.lat, near(0.025).climate.at.lat, near(-0.025).centroid.lat]).toEqual([-0.1, 0.1, -0.1]);
  });
  it('no page, listed or not, gives the words of where a photograph was taken, in the page or the export', () => {
    const photo = { ...COPIAPOA.photos[0], place: 'a street, a town, a country' }, d: any = { ...COPIAPOA, photos: [photo], cites: { status: 'none', read: 'x' } };
    const s: any = asServed(d), { place: _p, ...rest } = photo;
    expect(s.photos).toEqual([rest]);
    expect(d.photos[0].place).toBe(photo.place);
    expect(asServed({ ...d, photos: [rest] }).photos[0]).toBe(rest);
    expect(bundle(d).files['species/copiapoa-cinerea.json']).not.toContain('a street');
    expect(readFileSync('src/lib/server/dossiers.ts', 'utf8').match(/[^a-zA-Z]served\(/g)).toHaveLength(3);
    expect(readFileSync('src/lib/server/dossiers.ts', 'utf8')).not.toContain('withRoundedPoints');
  });
  it('no figure moves, and a page not listed keeps its places', () => {
    const r: any = withRoundedPoints(FULL);
    for (const k of ['months', 'p10', 'p90', 'extremes', 'records', 'cells'] as const) expect(r.climate[k]).toEqual(FULL.climate[k]);
    const free = { ...FULL, cites: { status: 'none', read: 'x' } };
    expect(withRoundedPoints(free)).toBe(free);
    expect(bundle(FULL).files['climate.csv']).toBe(bundle(free).files['climate.csv']);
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
    expect(heads.slice(heads.indexOf('record_low_c'), heads.indexOf('record_low_c') + 6)).toEqual(['record_low_c', 'record_low_reads_warm', 'record_count', 'rain_mm_year', 'rain_reads_high', 'rain_season']);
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
