/**
 * Round 382 (the reviewer's reply 96): the most recorded species are read from two GBIF downloads of their own. Proves:
 * 1, a listed key is answered from its own download, with which download it is, and GBIF's search is not asked for it; one
 *    whose download is not in the folder, or whose sample holds none of it, was not read, and is never "no record"; the
 *    native countries holding none of one is an answer;
 * 2, the committed list: 749 and 121, no key twice; the loader reads a download only for the keys listed for it;
 * 3, another key of a sample page, read from the main download, is taken at the sample's share, by GBIF's record number,
 *    and one of which the share took none is an answer, not a question for GBIF's search;
 * 4, a page says which download it was read from, cites it, cites another where a key came from another, and says its
 *    records were not checked for notes;
 * 5, the real builder reads both downloads, and says on the page's line and at its end a page it did not read again.
 * On 63235d95: every test FAILED (no such list, loader, fetcher or field; the page was read from GBIF's search).
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { OccIndex, SQL_SELECT, bulkFetcher, mostFetcher, type MostRead } from '$dossier/bulk';
import { fixtureFetcher, type JsonFetcher } from '$dossier/fetch';
import { extraKeyWords, extraOccurrences } from '$dossier/build';
import * as gbif from '$dossier/sources/gbif';
import { loadMostRecorded, mostRecorded, thinnedKeys } from '../../scripts/most-recorded';
import { writeZip } from '../../scripts/dev/zip-store';

const rec = (key: number, k: number, lat = 10 + (key % 50) * 0.1) => ({ key, decimalLatitude: lat, decimalLongitude: 20, speciesKey: k, taxonKey: k, acceptedTaxonKey: k });
const index = (doi: string, keys: Array<[number, number]>, thin?: ConstructorParameters<typeof OccIndex>[3]) => {
  const x = new OccIndex(2000, undefined, undefined, thin);
  x.doi = doi; x.day = '2026-12-23'; x.startPart(doi, '2026-12-23');
  let id = 0;
  for (const [k, n] of keys) for (let i = 0; i < n; i++) x.add(rec(++id, k) as never);
  x.seal();
  return x;
};
const never = (): { f: JsonFetcher; asked: string[] } => { const asked: string[] = []; return { asked, f: (async (u: string) => { asked.push(u); return { status: 'none' }; }) as unknown as JsonFetcher }; };

describe('r382a 1: a listed species is read from its own download', () => {
  const sample = index('10.15468/dl.aaaaaa', [[1, 30]]), native = index('10.15468/dl.bbbbbb', [[2, 5]]);
  const most = new Map<number, MostRead>([[1, { part: 'sample', folder: 's', occ: sample }], [2, { part: 'native', folder: 'n', occ: native }], [3, { part: 'sample', folder: 's', occ: sample }], [4, { part: 'native', folder: 'n', occ: native }], [5, { part: 'native', folder: 'n' }]]);
  it('its records, which download, its DOI and day; GBIF not asked', async () => {
    const { f, asked } = never(), read = mostFetcher(f, most);
    const a = await gbif.occurrences(read, 1), b = await gbif.occurrences(read, 2);
    expect(a).toMatchObject({ status: 'ok', from: { part: 'sample', doi: '10.15468/dl.aaaaaa', day: '2026-12-23' }, held: { n: 30 } });
    expect(b).toMatchObject({ status: 'ok', from: { part: 'native', doi: '10.15468/dl.bbbbbb' } });
    expect(a.status === 'ok' && a.data.every((r) => r.downloadDoi === '10.15468/dl.aaaaaa')).toBe(true);
    expect(asked).toEqual([]);
  });
  it('not read is never none: a sample with nothing of it, and a download not there; the native countries can hold none', async () => {
    const { f, asked } = never(), read = mostFetcher(f, most);
    expect(await gbif.occurrences(read, 3)).toMatchObject({ status: 'error', detail: expect.stringContaining('holds no record under its key 3') });
    expect(await gbif.occurrences(read, 5)).toMatchObject({ status: 'skipped', detail: expect.stringMatching(/^not read: .*was not in the build's folder/) });
    expect(await gbif.occurrences(read, 4)).toMatchObject({ status: 'none', from: { part: 'native' } });
    expect(asked).toEqual([]);
    await gbif.occurrences(read, 99); // any other key goes on as before
    expect(asked).toHaveLength(1);
  });
});

describe('r382a 2: the list and the loader', () => {
  const m = mostRecorded();
  it('749 from the sample at the bar of 1,168, 121 from their native countries, none twice', () => {
    expect([m.bar, m.sample.oneIn, m.sample.keys.length, m.native.keys.length]).toEqual([1168, 40, 749, 121]);
    expect(new Set([...m.sample.keys, ...m.sample.beside, ...m.native.keys]).size).toBe(749 + m.sample.beside.length + 121);
  });
  it('a download is read only for its own keys, by GBIF\'s status.json, and not at all where none is wanted', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'r382a-'));
    mkdirSync(join(dir, 'n'));
    const head = ['gbifid', 'specieskey', 'taxonkey', 'acceptedtaxonkey', 'decimallatitude', 'decimallongitude'];
    writeFileSync(join(dir, 'n/occurrence.csv'), [head, [1, 7, 7, 7, 10, 20], [2, 8, 8, 8, 11, 20]].map((r) => r.join('\t')).join('\n') + '\n');
    writeFileSync(join(dir, 'n/status.json'), JSON.stringify({ key: 'k', doi: '10.15468/dl.bbbbbb', created: '2026-12-23T21:32:34.308+00:00' }));
    const list = { bar: 1, sample: { folder: 's', oneIn: 40, keys: [8, 9], beside: [] }, native: { folder: 'n', keys: [7] } };
    const got = await loadMostRecorded(dir, list, new Set([7, 8]));
    // 8 is in the native file's rows too, and is the sample's: those rows are not read, and the sample is not here.
    expect(got.get(7)?.occ?.get(7)).toMatchObject([{ key: 1, downloadDoi: '10.15468/dl.bbbbbb', downloadDay: '2026-12-23' }]);
    expect(got.get(7)?.occ?.get(8)).toBeUndefined();
    expect(got.get(8)).toEqual({ part: 'sample', folder: 's' });
    expect(got.has(9)).toBe(false);
    expect((await loadMostRecorded(join(dir, 'nowhere'), list, new Set([100]))).size).toBe(0);
  });
});

describe('r382a 3: another key of a sample page, at the sample\'s share', () => {
  const list = { bar: 1, sample: { folder: 's', oneIn: 40, keys: [1], beside: [6] }, native: { folder: 'n', keys: [2] } };
  const others: Record<number, Array<{ key: number }>> = { 1: [{ key: 50 }, { key: 6 }], 2: [{ key: 60 }] };
  it('only the sample pages\' keys that the main download holds', () => expect([...thinnedKeys(list, (k) => others[k] ?? [])]).toEqual([50]));
  it('one record in forty by its number, the others whole; none taken is an answer', async () => {
    const x = index('10.15468/dl.cccccc', [[50, 400], [60, 400], [70, 20]], { oneIn: 40, keys: new Set([50, 70]) });
    expect(x.get(50)!.map((r) => r.key)).toEqual([40, 80, 120, 160, 200, 240, 280, 320, 360, 400]);
    expect(x.get(60)).toHaveLength(400);
    const { f, asked } = never();
    expect(await gbif.occurrences(bulkFetcher(f, { occ: x }), 70)).toMatchObject({ status: 'none', held: { n: 20 } });
    expect(asked).toEqual([]);
  });
});

describe('r382a 4: what the page keeps and says', () => {
  const X = { page: 1, key: 50, label: 'Testia altera', status: 'ACCEPTED', kew: '1', kewLabel: 'Testia altera L.', how: 'entry' } as never;
  it('a key read from another download names it, and its share', async () => {
    const read = mostFetcher(bulkFetcher(never().f, { occ: index('10.15468/dl.cccccc', [[50, 80]], { oneIn: 40, keys: new Set([50]) }) }), new Map<number, MostRead>([[1, { part: 'sample', folder: 's', occ: index('10.15468/dl.aaaaaa', [[1, 30]]) }]]));
    const own = await gbif.occurrences(read, 1), extra = await extraOccurrences(read, own, [X]);
    expect(extra.keys).toMatchObject([{ key: 50, from: 'download', doi: '10.15468/dl.cccccc', day: '2026-12-23' }]);
    expect(extra.held).toEqual([]); // no "at most 2,000 of": its count is not what was drawn from
    expect(extraKeyWords(extra.keys[0], '10.15468/dl.aaaaaa', true)).toMatch(/: the GBIF occurrence download https:\/\/doi\.org\/10\.15468\/dl\.cccccc, of 2026-12-23, one in forty of its records there$/);
    expect(extraKeyWords({ ...extra.keys[0], doi: undefined }, '10.15468/dl.aaaaaa')).toMatch(/: the GBIF download$/);
  });
  it('a built page: the field, the citation, one in forty; the native countries for the other; no field on any other page', async () => {
    const { buildDossier } = await import('$dossier/build');
    const { copiapoa } = await import('../../fixtures/upstream');
    const built = async (part?: gbif.ReadPart) => {
      const table = copiapoa(), url = Object.keys(table).find((k) => k.includes('occurrence/search') && k.includes('hasCoordinate'))!;
      const page = table[url] as gbif.OccPage;
      page.results = page.results.map((o) => ({ ...o, downloadDoi: '10.15468/dl.aaaaaa', downloadDay: '2026-12-23' }));
      if (part) Object.assign(page, { part, downloadDoi: '10.15468/dl.aaaaaa', downloadDay: '2026-12-23', downloadHeld: 9000, downloadCap: 2000 });
      const r = await buildDossier('Copiapoa cinerea', { fetcher: fixtureFetcher(table), builtBy: 'node', quick: true, notes: { list: '1.7', downloads: new Set(['10.15468/dl.cjxdbm']), searchKeys: new Set(), out: new Map(), sha256: '', source: '' } as never });
      if (!r.ok) throw new Error(r.reason);
      return r.dossier;
    };
    const s = await built('sample'), n = await built('native'), other = await built();
    expect([s.occurrences.part, n.occurrences.part, 'part' in other.occurrences]).toEqual(['sample', 'native', false]);
    const said = (d: typeof s) => d.upstream['gbif.occurrences']!.detail!;
    expect(said(s)).toMatch(/^GBIF occurrence download https:\/\/doi\.org\/10\.15468\/dl\.aaaaaa, of 2026-12-23; one in forty of GBIF's records of it, taken by GBIF's own record number;/);
    expect(said(n)).toContain("; all of GBIF's records of it in its native countries;");
    expect(said(n)).not.toContain('one in forty');
    for (const d of [s, n, other]) { expect(said(d)).toContain('its records not checked for such notes'); expect(said(d)).not.toContain("from GBIF's search"); }
  });
});

const ROOT = resolve('.'), KEY = '0038605-260928105237408', PAGE = 'k361567', GK = 4159264;
const DOS = JSON.parse(readFileSync('tests/unit/fixtures/r86r-dossiers.json', 'utf8')).dossiers[PAGE];
const RECS = JSON.parse(readFileSync('tests/unit/fixtures/r86r-records.json', 'utf8')).records[PAGE] as Array<Record<string, string | number>>;
const COLS: Record<string, string> = { gbifid: 'key', specieskey: 'speciesKey', taxonkey: 'taxonKey', acceptedtaxonkey: 'acceptedTaxonKey', decimallatitude: 'decimalLatitude', decimallongitude: 'decimalLongitude', coordinateuncertaintyinmeters: 'coordinateUncertaintyInMeters', year: 'year', countrycode: 'countryCode', stateprovince: 'stateProvince', basisofrecord: 'basisOfRecord', license: 'license', datasetkey: 'datasetKey' };
const NAMES = 'plant_name_id|ipni_id|taxon_rank|taxon_status|family|genus_hybrid|genus|species_hybrid|species|infraspecific_rank|infraspecies|parenthetical_author|primary_author|publication_author|place_of_publication|volume_and_page|first_published|nomenclatural_remarks|geographic_area|lifeform_description|climate_description|taxon_name|taxon_authors|accepted_plant_name_id|basionym_plant_name_id|replaced_synonym_author|homotypic_synonym|parent_plant_name_id|powo_id|hybrid_formula|reviewed\n361567|319366-2|Species|Accepted|Begoniaceae||Begonia||faustinoi||||Burt-Utley & Utley||Novon| 9: 486|(1999)||Mexico (Chiapas)||wet tropical|Begonia faustinoi|Burt-Utley & Utley|361567||||360866|319366-2||Y\n';
const zip = (at: string, name: string, rows: Array<Record<string, string | number>>) => {
  const head = SQL_SELECT.map(([, a]) => a);
  writeZip(at, { [`${name}.csv`]: [head.join('\t'), ...rows.map((r) => head.map((a) => String(r[COLS[a]] ?? '')).join('\t'))].join('\n') + '\n' });
};
function folder(part: 'sample' | 'native', there: boolean): string {
  const dir = mkdtempSync(join(tmpdir(), 'r382a-build-'));
  for (const d of ['scripts', 'static/s/v3', 'bulk/own']) mkdirSync(join(dir, d), { recursive: true });
  copyFileSync('scripts/tdwg3-shapes.json', join(dir, 'scripts/tdwg3-shapes.json'));
  const keys = (p: string) => (p === part ? [GK] : []);
  writeFileSync(join(dir, 'scripts/most-recorded.json'), JSON.stringify({ bar: 1, sample: { folder: 'own', oneIn: 40, keys: keys('sample'), beside: [] }, native: { folder: 'own', keys: keys('native') } }));
  writeFileSync(join(dir, `static/s/v3/${PAGE}.json`), JSON.stringify(DOS));
  writeFileSync(join(dir, 'bulk/wcvp_names.csv'), NAMES);
  writeFileSync(join(dir, 'bulk/wcvp_distribution.csv'), 'plant_locality_id|plant_name_id|continent_code_l1|continent|region_code_l2|region|area_code_l3|area|introduced|extinct|location_doubtful\n508436|361567|7|NORTHERN AMERICA|79|Mexico|MXT|Mexico Southeast|0|0|0\n');
  writeFileSync(join(dir, 'bulk/api-path.txt'), `${GK}\t283700\n`);
  zip(join(dir, 'bulk/occurrence.zip'), KEY, [{ ...RECS[0], speciesKey: 2874508, taxonKey: 2874508, acceptedTaxonKey: 2874508 }]);
  writeFileSync(join(dir, 'bulk/download.json'), JSON.stringify({ key: KEY, format: 'SQL_TSV_ZIP', doi: '10.15468/dl.hbdw64', records: 1, taxa: 1, csv: `${KEY}.csv`, created: '2026-10-21T12:22:16.192+00:00', fetched: '2026-10-22T08:00:00.000Z' }));
  if (there) { zip(join(dir, 'bulk/own/occurrence.zip'), 'own', RECS); writeFileSync(join(dir, 'bulk/own/status.json'), JSON.stringify({ key: 'own', doi: '10.15468/dl.bbbbbb', created: '2026-12-23T21:32:34.308+00:00' })); }
  writeFileSync(join(dir, 'list.txt'), `${PAGE} Begonia faustinoi\n`);
  return dir;
}
const build = (dir: string) => spawnSync(process.execPath, ['--import', pathToFileURL(join(ROOT, 'node_modules/tsx/dist/loader.mjs')).href, join(ROOT, 'scripts/build-dossiers.ts'), '--offline', '--bulk', 'bulk', '--keys', 'list.txt'], { cwd: dir, encoding: 'utf8', env: { ...process.env, TSX_TSCONFIG_PATH: join(ROOT, 'tsconfig.json') } });
const page = (dir: string) => JSON.parse(readFileSync(join(dir, `static/s/v3/${PAGE}.json`), 'utf8'));

describe('r382a 5: the real builder', () => {
  it('reads the page from the download listed for it, and its index row says so', () => {
    for (const part of ['sample', 'native'] as const) {
      const dir = folder(part, true), r = build(dir), d = page(dir);
      expect(r.status, r.stdout + r.stderr).toBe(0);
      expect(d.occurrences.part).toBe(part);
      expect(d.occurrences.funnel.read).toBe(RECS.length);
      expect(d.upstream['gbif.occurrences'].detail).toMatch(/^GBIF occurrence download https:\/\/doi\.org\/10\.15468\/dl\.bbbbbb, of 2026-12-23;/);
      expect(JSON.parse(readFileSync(join(dir, 'static/s/v3/index.json'), 'utf8'))[0].part).toBe(1);
      expect(r.stdout).toContain(`the most recorded species: ${part === 'sample' ? 1 : 0} pages read from one in forty of GBIF's records, ${part === 'native' ? 1 : 0} from all of them in their native countries`);
      expect(r.stdout).not.toContain('NOT READ AGAIN');
    }
  }, 180_000);
  it('a page it did not read again is said on its own line and at the end, by name, and keeps what it had', () => {
    const dir = folder('native', false), r = build(dir), d = page(dir);
    expect(r.stdout).toMatch(/✓ Begonia faustinoi \[k361567\].* \| NOT READ AGAIN: the range, records and climate of the build before kept \(gbif\.occurrences skipped: not read: the GBIF download this species is read from \(own\)/);
    expect(r.stdout).toMatch(/1 page NOT READ AGAIN: [^\n]*\n +Begonia faustinoi \[k361567\]: gbif\.occurrences skipped/);
    expect(d.occurrences.open).toEqual(DOS.occurrences.open);
    expect(d.upstream['gbif.occurrences'].detail).toContain('carried from build of');
  }, 180_000);
});
