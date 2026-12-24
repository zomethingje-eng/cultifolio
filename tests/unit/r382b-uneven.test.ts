/**
 * Round 382 (the reviewer's replies 91 and 96): a species that would be read through GBIF's search with some regions far
 * more than others is held by the build and said, not written silently. Proves:
 * 1, the old way of reading a species with a million records in one native region and a thousand in another is uneven by
 *    the regions' own counts, and one whose regions hold alike, or that was read whole, is not;
 * 2, either sign is enough, on a reading by regions alone: a quarter of the records in the wrong region, or the middle of
 *    the open records 500 km from that of all;
 * 3, the real builder leaves the page's reading as it was, names it at its end and in drops.txt, and fails.
 * On 63235d95: every test FAILED (the page was written, its cold figure read among the thousand, and nothing said so).
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { keptEnd, unevenBy, unevenWords, UNEVEN_KM, UNEVEN_SHARE } from '$dossier/uneven';
import type { JsonFetcher } from '$dossier/fetch';
import * as gbif from '$dossier/sources/gbif';

const A = { s: 40, w: 0, n: 50, e: 20 }, B = { s: 60, w: 0, n: 65, e: 20 };
/** GBIF's search over two regions: its newest 300 are all in A, and it counts `a` and `b` records in them. */
const search = (a: number, b: number): JsonFetcher => (async (u: string) => {
  const q = new URL(u).searchParams, lat = q.get('decimalLatitude'), inB = lat?.startsWith('60');
  const count = !lat ? a + b : inB ? b : a, from = !lat ? 0 : inB ? 100_000 : 50_000;
  const results = Array.from({ length: Math.min(300, count) }, (_, i) => ({ key: from + i + 1, decimalLatitude: (inB ? 60.5 : 41) + (i % 40) * 0.1, decimalLongitude: 1 + (i % 17), license: 'http://creativecommons.org/publicdomain/zero/1.0/legalcode', countryCode: 'FR', basisOfRecord: 'HUMAN_OBSERVATION', datasetKey: 'd' }));
  return { status: 'ok', data: { results, endOfRecords: count <= 300, count } };
}) as unknown as JsonFetcher;

describe('r382b 1: how far a reading is from the regions\' own counts', () => {
  it('a thousand weighed as a million: a third of the records in the wrong region', async () => {
    const r = await gbif.occurrences(search(1_000_000, 1_000), 1, 3, [A, B]);
    expect(r.boxes).toEqual([{ n: 1_000_000, read: 600 }, { n: 1_000, read: 300 }]);
    expect(unevenBy(r.boxes)).toBeCloseTo(0.332, 2);
    expect(unevenWords([{ key: 1, boxes: r.boxes }], 0)).toBe("33% of the records read under GBIF's key 1 stand in the wrong region by GBIF's own counts");
  });
  it('regions that hold what the reading gave them, and a species read whole, are not uneven', async () => {
    expect(unevenWords([{ key: 1, boxes: (await gbif.occurrences(search(2_000, 1_000), 1, 3, [A, B])).boxes }], 0)).toBeUndefined();
    const whole = await gbif.occurrences(search(200, 50), 1, 3, [A, B]);
    expect(whole.boxes).toBeUndefined();
    expect(unevenWords([{ key: 1, boxes: whole.boxes }], 9_000)).toBeUndefined();
  });
});

describe('r382b 2: the two signs', () => {
  const box = (share: number) => [{ n: 1000, read: 1000 * (1 - share) }, { n: 0, read: 1000 * share }];
  it('at the bound and under it', () => {
    expect(unevenWords([{ key: 1, boxes: box(UNEVEN_SHARE) }], 0)).toMatch(/^25% of the records/);
    expect(unevenWords([{ key: 1, boxes: box(UNEVEN_SHARE - 0.01) }], UNEVEN_KM - 1)).toBeUndefined();
    expect(unevenWords([{ key: 1, boxes: box(0) }], UNEVEN_KM)).toBe('the middle of its open records is 500 km from the middle of all of them');
    expect(unevenWords([{ key: 1 }], 5_000)).toBeUndefined(); // a download's reading is not by regions
    expect(unevenWords([{ key: 1, boxes: box(0) }, { key: 2, boxes: box(0.6) }], null)).toMatch(/^60% of the records read under GBIF's key 2/);
  });
  it('every page named at the end', () => {
    const p = (name: string) => ({ name, key: 'k1', why: 'why' });
    expect(keptEnd([], [])).toEqual([]);
    expect(keptEnd([p('A b'), p('C d')], [p('E f')]).map((l) => l.slice(0, 30))).toEqual(['2 pages NOT READ AGAIN: a sour', '  A b [k1]: why', '  C d [k1]: why', '1 page HELD, not written: read', '  E f [k1]: why']);
  });
});

const ROOT = resolve('.'), PAGE = 'k361567', GK = 4159264;
const DOS = JSON.parse(readFileSync('tests/unit/fixtures/r86r-dossiers.json', 'utf8')).dossiers[PAGE];
const NAMES = 'plant_name_id|ipni_id|taxon_rank|taxon_status|family|genus_hybrid|genus|species_hybrid|species|infraspecific_rank|infraspecies|parenthetical_author|primary_author|publication_author|place_of_publication|volume_and_page|first_published|nomenclatural_remarks|geographic_area|lifeform_description|climate_description|taxon_name|taxon_authors|accepted_plant_name_id|basionym_plant_name_id|replaced_synonym_author|homotypic_synonym|parent_plant_name_id|powo_id|hybrid_formula|reviewed\n361567|319366-2|Species|Accepted|Begoniaceae||Begonia||faustinoi||||Burt-Utley & Utley||Novon| 9: 486|(1999)||Mexico (Chiapas)||wet tropical|Begonia faustinoi|Burt-Utley & Utley|361567||||360866|319366-2||Y\n';

describe('r382b 3: the real builder', () => {
  it('holds the page, says so, and the reading on disk stays', () => {
    const dir = mkdtempSync(join(tmpdir(), 'r382b-'));
    for (const d of ['scripts', 'static/s/v3', 'bulk']) mkdirSync(join(dir, d), { recursive: true });
    copyFileSync('scripts/tdwg3-shapes.json', join(dir, 'scripts/tdwg3-shapes.json'));
    const at = join(dir, `static/s/v3/${PAGE}.json`);
    writeFileSync(at, JSON.stringify(DOS));
    writeFileSync(join(dir, 'bulk/wcvp_names.csv'), NAMES);
    // Two native regions, Mexico Southeast and Bolivia.
    writeFileSync(join(dir, 'bulk/wcvp_distribution.csv'), 'plant_locality_id|plant_name_id|continent_code_l1|continent|region_code_l2|region|area_code_l3|area|introduced|extinct|location_doubtful\n1|361567|7|NORTHERN AMERICA|79|Mexico|MXT|Mexico Southeast|0|0|0\n2|361567|8|SOUTHERN AMERICA|83|Western South America|BOL|Bolivia|0|0|0\n');
    writeFileSync(join(dir, 'bulk/api-path.txt'), `${GK}\t283700\n`);
    writeFileSync(join(dir, 'list.txt'), `${PAGE} Begonia faustinoi\n`);
    // GBIF's search: 300 anywhere and 300 of 280,000 in Mexico Southeast, 300 of 1,000 in Bolivia. Nothing else is answered.
    writeFileSync(join(dir, 'gbif.mjs'), `globalThis.fetch = async (u) => {
      const q = new URL(String(u.url ?? u)), lat = q.searchParams.get('decimalLatitude');
      if (!q.pathname.endsWith('/occurrence/search') || !q.searchParams.has('hasCoordinate')) return new Response('', { status: 404 });
      const south = lat && +lat.split(',')[0] < 0, count = !lat ? 281000 : south ? 1000 : 280000, from = !lat ? 0 : south ? 2000 : 1000;
      const results = Array.from({ length: 300 }, (_, i) => ({ key: from + i + 1, taxonKey: ${GK}, speciesKey: ${GK}, acceptedTaxonKey: ${GK}, decimalLatitude: (south ? -17 : 16) + (i % 20) * 0.05, decimalLongitude: (south ? -65 : -92.5) + (i % 13) * 0.05, countryCode: south ? 'BO' : 'MX', basisOfRecord: 'HUMAN_OBSERVATION', license: 'http://creativecommons.org/publicdomain/zero/1.0/legalcode', datasetKey: 'd', coordinateUncertaintyInMeters: 10 }));
      return new Response(JSON.stringify({ results, endOfRecords: false, count }), { status: 200, headers: { 'content-type': 'application/json' } });
    };\n`);
    const r = spawnSync(process.execPath, ['--import', pathToFileURL(join(dir, 'gbif.mjs')).href, '--import', pathToFileURL(join(ROOT, 'node_modules/tsx/dist/loader.mjs')).href, join(ROOT, 'scripts/build-dossiers.ts'), '--offline', '--offline-ask=gbif', '--bulk', 'bulk', '--keys', 'list.txt'], { cwd: dir, encoding: 'utf8', env: { ...process.env, TSX_TSCONFIG_PATH: join(ROOT, 'tsconfig.json') } });
    expect(r.stdout, r.stdout + r.stderr).toMatch(/HELD Begonia faustinoi \[k361567\]: not written, the page stays as it was: 3\d% of the records read under GBIF's key 4159264 stand in the wrong region/);
    expect(r.stdout).toMatch(/1 page HELD, not written: [^\n]*\n +Begonia faustinoi \[k361567\]: /);
    const d = JSON.parse(readFileSync(at, 'utf8'));
    expect([d.built, d.occurrences, d.climate]).toEqual([DOS.built, DOS.occurrences, DOS.climate]);
    expect(existsSync(join(dir, 'drops.txt')) && readFileSync(join(dir, 'drops.txt'), 'utf8')).toMatch(/^Begonia faustinoi \[k361567\]: held, not written: /);
    expect(r.status).toBe(1);
  }, 180_000);
});
