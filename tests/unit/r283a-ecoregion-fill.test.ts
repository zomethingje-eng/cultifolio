/**
 * Round 283: `--fill ecoregions`, round 277's tally on the pages on disk without a build of every page (the coordinator's
 * question of 15 December). A dossier keeps how many cells its climate rests on, not which, so the fill derives each page
 * again as the dry run does and takes only `climate.ecoregions` from it, and only where the derived climate is the page's.
 *
 * Proves:
 * 1. A match writes the tally and nothing else: the page as it was, with `climate.ecoregions` put where a build puts it
 *    (before `src`).
 * 2. A mismatch writes nothing, and says why: other cells, other records, another typical cell, no tally derived (a climate
 *    not read, of areas, or carried), and a page with no ok climate or one of areas (`coarse`).
 * 3. A second run writes nothing: a page that holds the derived tally is "unchanged".
 * 4. The counts and the fill's line.
 * 5. Offline, nothing is asked: a climate whose POWER cell is not cached, with the dry run's closed fetcher, is still the
 *    page's climate (the tally does not rest on POWER), and the fill writes it; the fill refuses `--offline-ask` and a run
 *    with no grid, writing nothing. The fill is the dry run's derivation (`dryRun` is set by it), whose closed fetcher
 *    r279a and r86r prove sends nothing.
 * 6. The fixture page r283b reads, Copiapoa cinerea, has an ok climate read from cells and no tally: the case of a page the
 *    fill leaves, so r283b's "no ecoregion claim" is proved on that case and not on a page with no climate.
 *
 * On round-281 (44154b11): FAILED (no ecoregion-fill.ts; `--fill ecoregions` was an unknown fill).
 */
import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readdirSync, statSync, copyFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { makeClimateProvider } from '../../src/lib/climate/provider';
import type { GridSource } from '../../src/lib/climate/source';
import { ecoregionFillOf, ecoFillCounts, ecoFillLine, type EcoFillWhy } from '../../src/lib/dossier/ecoregion-fill';
import { closedFetcher } from '../../src/lib/dossier/rederive';
import type { Dossier } from '../../src/lib/dossier/schema';

// r277a's grid: every land cell the same (every layer 10, elevation 100), so the envelope reads every cell given.
const header = { v: 1, built: 'test', cell: 0.05, cols: 7200, rows: 3600, north: 90, west: -180, nodata: -32768, bytesPerValue: 2, sources: [], layers: [...['tasmax', 'tasmin', 'tas', 'pr'].flatMap((v) => Array.from({ length: 12 }, (_, i) => ({ id: `${v}_${String(i + 1).padStart(2, '0')}`, var: v, month: i + 1, scale: 0.1, offset: 0, unit: '' }))), { id: 'elev', var: 'elev', scale: 1, offset: 0, unit: 'm' }] } as const;
const buf = () => { const b = new ArrayBuffer(header.layers.length * 2); const dv = new DataView(b); header.layers.forEach((_, i) => dv.setInt16(i * 2, 100, true)); return b; };
const grid: GridSource = { header: async () => header as never, cell: async (lat: number, lon: number) => ({ id: `${Math.floor((90 - lat) / 0.05)}:${Math.floor((lon + 180) / 0.05)}`, buf: buf() }) } as never;
const cellOf = (lat: number, lon: number) => `${Math.floor((90 - lat) / 0.05)}:${Math.floor((lon + 180) / 0.05)}`;
const MAP = 'RESOLVE Ecoregions 2017, CC BY 4.0; read 2026-12-15';
const eco = new Map([[cellOf(20.01, -99.99), 535], [cellOf(20.11, -99.99), 535], [cellOf(20.31, -99.99), 420]]);
const ecoregions = { label: MAP, at: (r: number, c: number) => eco.get(`${r}:${c}`) ?? null };
const PTS: Array<[number, number]> = [[20.01, -99.99], [20.11, -99.99], [20.21, -99.99]];

type Climate = Dossier['climate'];
const built = (pts: Array<[number, number]>, withEco: boolean): Promise<Climate> => makeClimateProvider({ grid, fetcher: (async () => { throw new Error('no network'); }) as never, noExtremes: true, ...(withEco ? { ecoregions } : {}) }).envelope(pts) as Promise<Climate>;
/** A page as the build before round 277 wrote it: the climate with no tally, among the page's other parts. */
const pageOf = (climate: Climate) => ({ key: 'k1', name: { scientific: 'Aus bus' }, occurrences: { open: [] }, climate, photos: [] });

describe('r283a 1: a match writes the tally and nothing else', () => {
  it('the page as it was, with the derived tally before src', async () => {
    const prev = pageOf(await built(PTS, false));
    const derived = await built(PTS, true);
    const f = ecoregionFillOf(structuredClone(prev), derived);
    expect(f.why).toBe('written');
    const page = f.page!;
    expect(page.climate).toMatchObject({ ecoregions: { by: [[535, 2]], outside: 1, map: MAP } });
    const { ecoregions: tally, ...rest } = page.climate as Extract<Climate, { status: 'ok' }>;
    expect(tally).toEqual(derived.status === 'ok' ? derived.ecoregions : null);
    expect({ ...page, climate: rest }).toEqual(prev);
    const keys = Object.keys(page.climate);
    expect(keys.indexOf('ecoregions')).toBe(keys.indexOf('src') - 1);
    // Where a build puts it: the same keys, in the same order, as the climate derived with the tally.
    expect(keys).toEqual(Object.keys(derived));
  });
});

describe('r283a 2: a mismatch writes nothing, and says why', () => {
  const left = async (prevClimate: Climate, derived: Climate | undefined): Promise<EcoFillWhy> => {
    const f = ecoregionFillOf(pageOf(prevClimate), derived);
    expect(f.page).toBeUndefined();
    return f.why;
  };
  it('other cells, other records, another typical cell', async () => {
    const prev = await built(PTS, false);
    expect(await left(prev, await built([...PTS, [20.31, -99.99]], true))).toBe('cells differ');
    expect(await left(prev, await built([...PTS, [20.012, -99.99]], true))).toBe('records differ');
    const d = await built(PTS, true);
    expect(await left(prev, { ...(d as Extract<Climate, { status: 'ok' }>), cell: '1:1' })).toBe('typical cell differs');
  });
  it('no tally derived: no climate, a climate of areas, one with no tally (carried, or no ecoregion grid)', async () => {
    const prev = await built(PTS, false);
    expect(await left(prev, { status: 'none', detail: 'only 2 distinct land cells' })).toBe('not derived');
    expect(await left(prev, undefined)).toBe('not derived');
    expect(await left(prev, await built(PTS, false))).toBe('not derived');
    const d = (await built(PTS, true)) as Extract<Climate, { status: 'ok' }>;
    expect(await left(prev, { ...d, coarse: { km: 30, areas: 3, region: 'MXC' } })).toBe('not derived');
  });
  it('a page with no ok climate, or one of areas', async () => {
    const d = await built(PTS, true);
    expect(await left({ status: 'none', detail: 'x' }, d)).toBe('no climate');
    expect(await left({ status: 'pending' }, d)).toBe('no climate');
    const prev = (await built(PTS, false)) as Extract<Climate, { status: 'ok' }>;
    expect(await left({ ...prev, coarse: { km: 30, areas: 3, region: 'MXC' } }, d)).toBe('coarse');
  });
});

describe('r283a 3: a second run writes nothing', () => {
  it('a page holding the derived tally is unchanged; one holding an older tally is written again', async () => {
    const derived = await built(PTS, true);
    const once = ecoregionFillOf(pageOf(await built(PTS, false)), derived).page!;
    expect(ecoregionFillOf(structuredClone(once), derived)).toEqual({ why: 'unchanged' });
    const older = structuredClone(once);
    (older.climate as Extract<Climate, { status: 'ok' }>).ecoregions!.map = 'RESOLVE Ecoregions 2017, CC BY 4.0; read 2026-12-01';
    const again = ecoregionFillOf(older, derived);
    expect(again.why).toBe('written');
    expect(Object.keys(again.page!.climate)).toEqual(Object.keys(once.climate));
  });
});

describe('r283a 4: the counts and the line', () => {
  it('what was written, what held it already, and each reason a page was left', () => {
    const c = ecoFillCounts();
    for (const w of ['written', 'written', 'unchanged', 'cells differ', 'not derived', 'not derived', 'no climate'] as EcoFillWhy[]) { c.read++; c[w]++; }
    expect(ecoFillLine(c, MAP)).toBe(`--fill ecoregions (${MAP}): 7 pages read, 2 written with their tally, 1 already holding it; left as they are: 1 no climate, 2 not derived, 1 cells differ.`);
    expect(ecoFillLine(ecoFillCounts(), MAP)).toBe(`--fill ecoregions (${MAP}): 0 pages read, 0 written with their tally, 0 already holding it; left as they are: none.`);
  });
});

describe('r283a 5: offline, nothing is asked', () => {
  it('a POWER cell not cached, with the closed fetcher: the same climate, and the tally written', async () => {
    const asked: string[] = [];
    const closed = (async (url: string) => { asked.push(new URL(url).host); return closedFetcher(url); }) as typeof closedFetcher;
    const offline = (eco: boolean) => makeClimateProvider({ grid, fetcher: closed, ...(eco ? { ecoregions } : {}) }).envelope(PTS) as Promise<Climate>;
    const prev = await offline(false), derived = await offline(true);
    expect(derived.status).toBe('ok');
    const f = ecoregionFillOf(pageOf(prev), derived);
    expect(f.why).toBe('written');
    // The closed fetcher answers for itself: whatever the climate asked of it (POWER, for the typical cell), nothing went out.
    expect((await closedFetcher('https://power.larc.nasa.gov/api/x')).status).toBe('skipped');
    expect(new Set(asked).size).toBeLessThanOrEqual(1);
  });
  const ROOT = resolve('.');
  const run = (cwd: string, ...a: string[]) => spawnSync(process.execPath, ['--import', pathToFileURL(join(ROOT, 'node_modules/tsx/dist/loader.mjs')).href, join(ROOT, 'scripts/build-dossiers.ts'), ...a], { cwd, encoding: 'utf8', env: { ...process.env, TSX_TSCONFIG_PATH: join(ROOT, 'tsconfig.json') } });
  const files = (dir: string): string[] => { const out: string[] = []; const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); const s = statSync(p); if (s.isDirectory()) walk(p); else out.push(`${relative(dir, p)} ${s.size} ${s.mtimeMs}`); } }; walk(dir); return out.sort(); };
  it('refuses --offline-ask, and a run with no grid, writing nothing', () => {
    const dir = mkdtempSync(join(tmpdir(), 'r283a-'));
    mkdirSync(join(dir, 'static/s/v3'), { recursive: true });
    writeFileSync(join(dir, 'static/s/v3/k1.json'), JSON.stringify(pageOf({ status: 'pending' })));
    mkdirSync(join(dir, 'bulk'));
    mkdirSync(join(dir, 'scripts'));
    copyFileSync(resolve('scripts/tdwg3-shapes.json'), join(dir, 'scripts/tdwg3-shapes.json'));
    const before = files(dir).filter((f) => !f.startsWith('corpus-step.lock'));
    for (const a of [['--offline', '--bulk', 'bulk'], ['--offline', '--bulk', 'bulk', '--offline-ask=power']]) {
      const r = run(dir, '--fill', 'ecoregions', ...a);
      expect(r.status, r.stderr + r.stdout).toBe(2);
      expect(r.stderr).toContain('--fill ecoregions derives each page as the dry run does, sends nothing and writes only its tally');
    }
    expect(files(dir).filter((f) => !f.startsWith('corpus-step.lock'))).toEqual(before);
  }, 120_000);
});

describe('r283a 6: the fixture page with no tally', () => {
  it('Copiapoa cinerea: an ok climate read from cells, no tally', () => {
    const d = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8')) as Dossier;
    expect(d.name.scientific).toBe('Copiapoa cinerea');
    expect(d.climate.status).toBe('ok');
    const c = d.climate as Extract<Climate, { status: 'ok' }>;
    expect(c.coarse).toBeUndefined();
    expect(c.ecoregions).toBeUndefined();
  });
});
