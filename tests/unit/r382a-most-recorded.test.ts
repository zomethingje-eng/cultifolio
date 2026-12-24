/**
 * Round 382 (the reviewer's reply 96): the most recorded species are read from two GBIF downloads of their own. Proves:
 * 1, a listed key is answered from its own download, with which download it is, and GBIF's search is not asked for it; one
 *    whose download is not in the folder, or whose sample holds none of it, was not read, and is never "no record"; the
 *    native countries holding none of one is an answer;
 * 2, the committed list: 763, 121 and four, no key twice; the loader reads a download only for the keys listed for it;
 * 2b, the native countries' records are cut to the native range before the 2,000 are drawn (the reviewer's reply 98);
 * 3, another key of a sample page, read from the main download, is taken at the sample's share, by GBIF's record number,
 *    and one of which the share took none is an answer, not a question for GBIF's search;
 * 4, a page says which download it was read from, cites it, cites another where a key came from another, and says its
 *    records were not checked for notes;
 * 5, the real builder reads each download, and says on the page's line and at its end a page it did not read again;
 * 6, it holds a page whose new reading stands in under three quarters of the grid cells of the one on disk (the reviewer's
 *    reply 99), and writes it, saying so, where `--let-through` names it.
 * On 63235d95: the file does not load (no scripts/most-recorded). 5 run there without 1 to 4: both tests FAILED (the page has
 * no `part`; the page not read is written with no word of it). On 459ae6d8: 6 FAILED (the page is written).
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
import { sampleOf } from '$dossier/sample';
import { loadMostRecorded, mostRecorded, thinnedKeys } from '../../scripts/most-recorded';
import { cellOf, encodeCell, makeHeader } from '$climate/grid';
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
  it('763 from the sample at the bar of 1,168, 121 from their native countries, four from all their records, none twice', () => {
    expect([m.bar, m.sample.oneIn, m.sample.keys.length, m.native.keys.length, m.all.keys.length]).toEqual([1168, 40, 763, 121, 4]);
    expect(new Set([...m.sample.keys, ...m.sample.beside, ...m.native.keys, ...m.all.keys]).size).toBe(763 + m.sample.beside.length + 125);
    expect(new Set([m.sample.folder, m.native.folder, m.all.folder]).size).toBe(3);
  });
  it('names left out of a sample key (the reviewer\'s reply 99) take none of the places drawn, and are counted', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'r382a-'));
    mkdirSync(join(dir, 's'));
    const head = ['gbifid', 'specieskey', 'taxonkey', 'acceptedtaxonkey', 'decimallatitude', 'decimallongitude'];
    // 2,300 of the plant and 300 under a name that could not be placed: 2,000 are drawn, all the plant's.
    const rows = Array.from({ length: 2600 }, (_, i) => [i + 1, 8, i % 26 < 3 ? 80 : 8, 8, 10 + (i % 70) * 0.1, 20 + (i % 37) * 0.1]);
    writeFileSync(join(dir, 's/occurrence.csv'), [head, ...rows].map((r) => r.join('\t')).join('\n') + '\n');
    writeFileSync(join(dir, 's/status.json'), JSON.stringify({ key: 'k', doi: '10.15468/dl.aaaaaa', created: '2026-12-23T21:32:34.308+00:00' }));
    const list = (out?: true) => ({ bar: 1, sample: { folder: 's', oneIn: 40, keys: [8], beside: [], unplaced: { 8: { keys: [80], ...(out ? { out } : {}) } } }, native: { folder: 'n', keys: [] }, all: { folder: 'a', keys: [] } });
    const of = async (out?: true) => { const got = (await loadMostRecorded(dir, list(out), new Set([8]))).get(8)!.occ!, r = got.get(8)!; return [r.length, r.filter((x) => x.taxonKey === 80).length > 0, got.heldOf(8), got.awayOf(8)]; };
    expect(await of(true)).toEqual([2000, false, 2300, 300]);
    expect(await of()).toEqual([2000, true, 2600, 0]);
  });
  it('a download is read only for its own keys, by GBIF\'s status.json, and not at all where none is wanted', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'r382a-'));
    mkdirSync(join(dir, 'n'));
    const head = ['gbifid', 'specieskey', 'taxonkey', 'acceptedtaxonkey', 'decimallatitude', 'decimallongitude'];
    writeFileSync(join(dir, 'n/occurrence.csv'), [head, [1, 7, 7, 7, 10, 20], [2, 8, 8, 8, 11, 20]].map((r) => r.join('\t')).join('\n') + '\n');
    writeFileSync(join(dir, 'n/status.json'), JSON.stringify({ key: 'k', doi: '10.15468/dl.bbbbbb', created: '2026-12-23T21:32:34.308+00:00' }));
    const list = { bar: 1, sample: { folder: 's', oneIn: 40, keys: [8, 9], beside: [] }, native: { folder: 'n', keys: [7] }, all: { folder: 'a', keys: [10] } };
    const got = await loadMostRecorded(dir, list, new Set([7, 8, 10]));
    // 8 is in the native file's rows too, and is the sample's: those rows are not read, and the sample is not here.
    expect(got.get(7)?.occ?.get(7)).toMatchObject([{ key: 1, downloadDoi: '10.15468/dl.bbbbbb', downloadDay: '2026-12-23' }]);
    expect(got.get(7)?.occ?.get(8)).toBeUndefined();
    expect(got.get(8)).toEqual({ part: 'sample', folder: 's' });
    expect(got.get(10)).toEqual({ part: 'all', folder: 'a' });
    expect(got.has(9)).toBe(false);
    expect((await loadMostRecorded(join(dir, 'nowhere'), list, new Set([100]))).size).toBe(0);
  });
});

describe('r382a 2b: the native countries, cut to the native range before any are drawn (the reviewer\'s reply 98)', () => {
  // Twenty records inside, in cells of their own, and 5,000 outside, each in a cell of its own: drawn uncut, they take the places.
  const add = (x: OccIndex) => { x.doi = '10.15468/dl.bbbbbb'; x.startPart(x.doi, '2026-12-23'); for (let i = 1; i <= 5020; i++) x.add({ ...rec(i, 2, i <= 20 ? 10 + i * 0.1 : 30), decimalLongitude: i <= 20 ? 20 : -170 + (i % 5000) * 0.06 } as never); x.seal(); return x; };
  const isIn = (o: { decimalLatitude?: number }) => o.decimalLatitude! < 20;
  it('every record inside is read, and the count of all of them kept beside it', async () => {
    const uncut = add(new OccIndex(2000)).get(2)!, cut = add(new OccIndex(2000, undefined, undefined, undefined, new Map([[2, isIn]])));
    expect(uncut.filter(isIn).length).toBeLessThan(20);
    expect(cut.get(2)!.map((r) => r.key)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect([cut.heldOf(2), cut.insideOf(2)]).toEqual([5020, 20]);
    const read = mostFetcher(never().f, new Map<number, MostRead>([[2, { part: 'native', folder: 'n', occ: cut }]])), a = await gbif.occurrences(read, 2);
    expect(a.held).toEqual({ n: 5020, cap: 2000, inside: 20 });
    expect(sampleOf([{ key: 2, held: a.held }])).toBeUndefined(); // none of them was left out by the 2,000
  });
  it('a name under the key that another page reads takes no place either, and is counted apart', async () => {
    const x = add(new OccIndex(2000, undefined, undefined, undefined, new Map([[2, (o: { key: number; decimalLatitude?: number }) => (o.key > 5010 ? undefined : isIn(o))]])));
    expect([x.heldOf(2), x.insideOf(2), x.awayOf(2)]).toEqual([5010, 20, 10]);
    expect((await gbif.occurrences(mostFetcher(never().f, new Map<number, MostRead>([[2, { part: 'native', folder: 'n', occ: x }]])), 2)).held).toEqual({ n: 5010, cap: 2000, inside: 20, away: 10 });
  });
});

describe('r382a 3: another key of a sample page, at the sample\'s share', () => {
  const list = { bar: 1, sample: { folder: 's', oneIn: 40, keys: [1], beside: [6] }, native: { folder: 'n', keys: [2] }, all: { folder: 'a', keys: [] } };
  it('only the sample pages\' keys that the main download holds, the page\'s own among them where the sample\'s is another', () => {
    expect([...thinnedKeys(list, [[1, 50, 6], [2, 60], [70, 1], [80]])]).toEqual([50, 70]);
  });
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
    expect(extraKeyWords(extra.keys[0], '10.15468/dl.aaaaaa', extra.from)).toMatch(/: the GBIF occurrence download https:\/\/doi\.org\/10\.15468\/dl\.cccccc, of 2026-12-23, one in forty of its records there$/);
    expect(extraKeyWords({ ...extra.keys[0], doi: undefined }, '10.15468/dl.aaaaaa')).toMatch(/: the GBIF download$/);
  });
  it('the sample read under another key than the page\'s own: each download with its share, and no count said to be in the other', async () => {
    const main = bulkFetcher(never().f, { occ: index('10.15468/dl.cccccc', [[50, 80]], { oneIn: 40, keys: new Set([50]) }) });
    const read = mostFetcher(main, new Map<number, MostRead>([[1, { part: 'sample', folder: 's', occ: index('10.15468/dl.aaaaaa', [[1, 2300]]) }]]));
    const own = await gbif.occurrences(read, 50), big = { ...(X as object), key: 1 } as never, extra = await extraOccurrences(read, own, [big]);
    expect(extra.from).toMatchObject({ part: 'sample', doi: '10.15468/dl.aaaaaa' });
    expect(extra.held).toEqual([]);
    expect(extraKeyWords(extra.keys[0], '10.15468/dl.cccccc', extra.from, extra.apart!.get(1))).toMatch(/dl\.aaaaaa, of 2026-12-23, at most 2,000 of its 2,300 records there; it holds one in forty of GBIF's records of it, taken by GBIF's own record number$/);
    // A page with no key of its own names the sample first, whichever key is read first.
    const none = await extraOccurrences(read, { status: 'none' }, [X, big]);
    expect(none.keys.map((k) => k.doi)).toEqual(['10.15468/dl.cccccc', undefined]);
    expect(none.held).toMatchObject([{ key: 1, held: { n: 2300 } }]);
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
function folder(part: 'sample' | 'native' | 'all', there: boolean): string {
  const dir = mkdtempSync(join(tmpdir(), 'r382a-build-'));
  for (const d of ['scripts', 'static/s/v3', 'bulk/own']) mkdirSync(join(dir, d), { recursive: true });
  copyFileSync('scripts/tdwg3-shapes.json', join(dir, 'scripts/tdwg3-shapes.json'));
  copyFileSync('scripts/power-land.bin.gz', join(dir, 'scripts/power-land.bin.gz')); // round 391: the weather cells' land
  const keys = (p: string) => (p === part ? [GK] : []);
  writeFileSync(join(dir, 'scripts/most-recorded.json'), JSON.stringify({ bar: 1, sample: { folder: 'own', oneIn: 40, keys: keys('sample'), beside: [] }, native: { folder: 'own', keys: keys('native') }, all: { folder: 'own', keys: keys('all') } }));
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
const build = (dir: string, more: string[] = []) => spawnSync(process.execPath, ['--import', pathToFileURL(join(ROOT, 'node_modules/tsx/dist/loader.mjs')).href, join(ROOT, 'scripts/build-dossiers.ts'), '--offline', '--bulk', 'bulk', '--keys', 'list.txt', ...more], { cwd: dir, encoding: 'utf8', env: { ...process.env, TSX_TSCONFIG_PATH: join(ROOT, 'tsconfig.json') } });
const page = (dir: string) => JSON.parse(readFileSync(join(dir, `static/s/v3/${PAGE}.json`), 'utf8'));

describe('r382a 5: the real builder', () => {
  it('reads the page from the download listed for it, and its index row says so', () => {
    for (const part of ['sample', 'native', 'all'] as const) {
      const dir = folder(part, true), r = build(dir), d = page(dir);
      expect(r.status, r.stdout + r.stderr).toBe(0);
      expect(d.occurrences.part).toBe(part);
      expect(d.occurrences.funnel.read).toBe(part !== 'sample' ? 22 : 24); // two lie outside the range: left out before any is drawn
      expect([d.occurrences.cut, d.occurrences.nOutsideRange]).toEqual([part !== 'sample' ? { held: 24, inside: 22 } : undefined, part !== 'sample' ? 2 : 1]); // at one spot, which a page counts once where it tests them itself
      expect(d.upstream['gbif.occurrences'].detail).toMatch(/^GBIF occurrence download https:\/\/doi\.org\/10\.15468\/dl\.bbbbbb, of 2026-12-23;/);
      expect(JSON.parse(readFileSync(join(dir, 'static/s/v3/index.json'), 'utf8'))[0].part).toBe(1);
      expect(r.stdout).toContain(`the most recorded species: ${part === 'sample' ? 1 : 0} pages read from one in forty of GBIF's records, ${part === 'native' ? 1 : 0} from all of them in their native countries${part === 'all' ? ', 1 from all of them' : ''}`);
      if (part === 'all') expect(d.upstream['gbif.occurrences'].detail).toContain("; all of GBIF's records of it, cut to its native range before any were drawn;");
      expect(r.stdout).not.toContain('NOT READ AGAIN');
    }
  }, 180_000);
  it('a page it did not read again is said on its own line and at the end, by name, and keeps what it had', () => {
    for (const part of ['native', 'all'] as const) {
    const dir = folder(part, false), r = build(dir), d = page(dir);
    expect(r.stdout).toMatch(/✓ Begonia faustinoi \[k361567\].* \| NOT READ AGAIN: the range, records and climate of the build before kept \(gbif\.occurrences skipped: not read: the GBIF download this species is read from \(own\)/);
    expect(r.stdout).toMatch(/1 page NOT READ AGAIN: [^\n]*\n +Begonia faustinoi \[k361567\]: gbif\.occurrences skipped/);
    expect(d.occurrences.open).toEqual(DOS.occurrences.open);
    expect(d.upstream['gbif.occurrences'].detail).toContain('carried from build of');
    }
  }, 180_000);
});

describe('r382a 6: a page that would stand in far fewer grid cells', () => {
  /** One mild climate over ten degrees of Mexico and Guatemala, as the build's grid. */
  function grid(dir: string): void {
    const h = makeHeader({ north: 20, west: -96, rows: 200, cols: 200 });
    const v: Record<string, number> = {};
    for (const l of h.layers) v[l.id] = /^tasmax/.test(l.id) ? 26 : /^tas/.test(l.id) ? 14 : /^elev/.test(l.id) ? 600 : 50;
    const one = Buffer.from(encodeCell(h, v));
    mkdirSync(join(dir, 'grid'));
    writeFileSync(join(dir, 'grid/climate.json'), JSON.stringify(h));
    writeFileSync(join(dir, 'grid/climate.grid'), Buffer.concat(Array(h.rows * h.cols).fill(one)));
    expect(cellOf(h, 16.5, -92).index).toBeLessThan(h.rows * h.cols);
  }
  it('is held and said, stays as it was, and is written once it is named', () => {
    const dir = folder('native', true), at = join(dir, `static/s/v3/${PAGE}.json`);
    grid(dir);
    const first = build(dir, ['--grid', 'grid']), cells = page(dir).climate.cells;
    expect(page(dir).climate.status, first.stdout + first.stderr).toBe('ok');
    // The page as it would be had it stood in three times the cells.
    const before = { ...page(dir), climate: { ...page(dir).climate, cells: cells * 3 } };
    writeFileSync(at, JSON.stringify(before));
    const held = build(dir, ['--grid', 'grid']), why = `its new reading stands in ${cells} grid cell${cells === 1 ? '' : 's'}, under three quarters of the ${cells * 3} of the reading it replaces`;
    expect(held.stdout).toContain(`HELD Begonia faustinoi [${PAGE}]: not written, the page stays as it was: ${why}`);
    expect(held.stdout).toContain(`1 page HELD, not written, each for the reason beside it; one that was looked at and is right is written with --let-through ${PAGE}:`);
    const after = page(dir); // the sources read after a build touch every page, held or not: the reading is what stays
    expect([after.built, after.occurrences, after.climate]).toEqual([before.built, before.occurrences, before.climate]);
    expect(readFileSync(join(dir, 'drops.txt'), 'utf8')).toContain('held, not written: ');
    expect(held.status).toBe(1);
    const let_ = build(dir, ['--grid', 'grid', '--let-through', PAGE]);
    expect(let_.stdout).toContain(`LET THROUGH Begonia faustinoi [${PAGE}]: named by --let-through and written, though ${why}`);
    expect(let_.stdout).toContain('1 page LET THROUGH by --let-through, looked at before:');
    expect(let_.stdout).not.toContain('HELD');
    expect(page(dir).climate.cells).toBe(cells);
  }, 240_000);
});
