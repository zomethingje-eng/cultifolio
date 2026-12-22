/**
 * Round 353, part 2 (the reviewer's reply 74): a page of the second rule takes the iNaturalist taxon the rule counted.
 * The trial page of Zygophyllum orientale said that iNaturalist held two observations of it and that iNaturalist has no
 * taxon of its name: the queue had matched iNaturalist's Fagonia orientalis by Kew's older name (the name it was first
 * published under), and the page's fill searched iNaturalist for the accepted name alone. Proves:
 *
 * 1. The match is the list's rule on Kew's own rows: Fagonia orientalis leads to Zygophyllum orientale and to nothing else.
 * 2. The queue keeps the taxa it counted, the page's first (Kew's own name, else the most observed); every species of the
 *    queue as committed names its taxon; the additions keep it, and a reason without it stops the build.
 * 3. No page of the second rule says iNaturalist has no taxon for it: both builders take the counted one, with iNaturalist
 *    asked by the build or left to the fill; the fill, run, reads its photographs and searches no name; the check of ids and
 *    a rebuild keep it.
 * 4. The page's line names iNaturalist's name where it is another one, and is unchanged where it is not.
 *
 * On e72d097c nine of the twelve FAILED. The three that passed: 1 (the match was right), the one marked "guard", which
 * holds the fault itself, and the last of 4, the line as approved.
 */
import { describe, it, expect } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { render } from 'svelte/server';
import * as lib from '../../scripts/select-species-lib';
import { buildKewDossier, type KewSpecies } from '$dossier/build-kew';
import { buildDossier } from '$dossier/build';
import { fillInatIds } from '$dossier/corpus-fills';
import { keptInatId } from '$dossier/rederive';
import { fixtureFetcher, type JsonFetcher } from '$dossier/fetch';
import * as open from '$dossier/inat-open';
import * as inat from '$dossier/sources/inat';
import type { Dossier } from '$dossier/schema';
import Provenance from '$lib/ui/Provenance.svelte';
import { welwitschia } from '../../fixtures/upstream';

const DAY = '2026-09-27';
const COUNTED = { id: 1109707, name: 'Fagonia orientalis', day: DAY };
const LISTED = { n: 2, open: DAY, counts: '2026-11-22', as: ['Fagonia orientalis'] };

/** Kew's rows of the two names, as its file of 2026-06-04 holds them. */
const KEW = [
  'plant_name_id|taxon_rank|taxon_status|family|genus|taxon_name|taxon_authors|accepted_plant_name_id|parent_plant_name_id|powo_id|homotypic_synonym',
  '3225872|Species|Accepted|Zygophyllaceae|Zygophyllum|Zygophyllum orientale|(C.Presl) Christenh. & Byng|3225872|2469651|77184963-1|',
  '2807248|Species|Synonym|Zygophyllaceae|Fagonia|Fagonia orientalis|C.Presl|3225872||873207-1|T'
];

it('r353b 1: Kew\'s one row of iNaturalist\'s name leads to the species, and to no other', () => {
  expect(lib.matchInat(lib.loadKew(KEW), { id: 1109707, name: 'Fagonia orientalis', rank: 'species' }, null)).toEqual({ id: '3225872', how: 'strict' });
});

describe('r353b 2: the taxon goes with the queue and the additions', () => {
  it('the page\'s taxon first: Kew\'s own name, else the most observed', () => {
    const t = (id: number, name: string, n: number) => ({ id, name, n });
    expect(lib.countedTaxa('Rubus setosus', [t(3, 'Rubus fulleri', 15), t(2, 'Rubus setosus', 10)]).map((x) => x.id)).toEqual([2, 3]);
    expect(lib.countedTaxa('Zygophyllum madagascariense', [t(5, 'Zygophyllum depauperatum', 1), t(4, 'Tetraena madagascariensis', 2)]).map((x) => x.id)).toEqual([4, 5]);
    expect(lib.countedTaxa('Primula × pumila', [t(9, 'Primula altera', 30), t(8, 'Primula pumila', 1)]).map((x) => x.id)).toEqual([8, 9]); // the hybrid sign apart
  });
  const text = readFileSync(lib.SECOND_FILE, 'utf8');
  const pagesOf = () => {
    const first = lib.formatQueue(['test'], []), none = lib.formatSpeciesList(['test'], []);
    return lib.secondRulePages(lib.growList(none, null, first, () => false, 100_000, '2027-01-02', text).addedText);
  };
  it('every species of the queue as committed carries its taxon to its page', () => {
    const q = lib.parseQueue(text, true), pages = pagesOf();
    expect(q.length).toBeGreaterThan(26_000);
    expect(q.filter((e) => !(pages.get(`k${e.kewId}`)?.inat.id ?? 0))).toEqual([]);
    expect(q.filter((e) => e.gbifKey != null && pages.get(`g${e.gbifKey}`) !== pages.get(`k${e.kewId}`))).toEqual([]);
    expect(pages.get('k3225872')).toEqual({ listed: LISTED, inat: COUNTED });
    expect(pages.get('k2661155')!.listed).not.toHaveProperty('as'); // Astragalus miser, iNaturalist's name too
    expect(pages.get('k2564288')!.listed.as).toEqual(['Protea dracomontana', 'Protea inyanganiensis']);
  });
  it('a reason or a queue line without its taxon stops, never a page without one', () => {
    expect(() => lib.secondRuleOf('open 2 of 2026-09-27, counts of 2026-11-22; queued, added 2027-01-02')).toThrow(/iNaturalist's taxon/);
    expect(() => lib.parseQueue(text.replace(' as 1109707 Fagonia orientalis', ''), true)).toThrow(/species queue line/);
  });
});

const orientale: KewSpecies = {
  id: '3225872', name: 'Zygophyllum orientale', authors: '(C.Presl) Christenh. & Byng', family: 'Zygophyllaceae', genus: 'Zygophyllum', ipni: '77184963-1', powo: '77184963-1',
  synonyms: [{ name: 'Fagonia orientalis', authors: 'C.Presl', status: 'Synonym', rank: 'Species', homotypic: true }],
  range: [{ locationId: 'TDWG:EGY', locality: 'Egypt', establishmentMeans: 'NATIVE', source: 'World Checklist of Vascular Plants (WCVP), RBG Kew' }] as KewSpecies['range'], file: '2026-06-04'
};
/** The two observations' photographs, one each, of those the open data holds. */
const photo = (n: number) => ({ id: `obs-${n}`, uuid: `obs-${n}`, quality_grade: 'research', taxon: { id: 1109707, name: 'Fagonia orientalis', rank: 'species' }, user: { id: 1, login: 'ann', name: 'Ann Observer' }, photos: [{ id: n, license_code: 'cc-by', url: `${open.OPEN_DATA}/photos/${n}/square.jpg`, attribution: '(c) Ann Observer, some rights reserved (CC BY)', original_dimensions: { width: 780, height: 1040 } }] });
/** iNaturalist's search finds nothing for the accepted name, as on the trial's day; every address asked is kept. */
const world = (asked: string[]): JsonFetcher => (async (url: string) => {
  asked.push(url);
  if (url === inat.wildUrl(1109707, 24)) return { status: 'ok', data: { results: [photo(1), photo(2)] } };
  if (url.startsWith(`${inat.INAT}/`)) return { status: 'ok', data: { results: [] } };
  return { status: 'none' };
}) as unknown as JsonFetcher;
const kew = async (asked: string[], o: object) => {
  const r = await buildKewDossier(orientale, { fetcher: world(asked), builtBy: 'node', ...o });
  if (!r.ok) throw new Error('not built');
  return r.dossier;
};
const noTaxon = (d: Dossier) => d.upstream['inat.taxon']?.status !== 'ok' || /no iNaturalist taxon/.test(JSON.stringify(d.upstream));

describe('r353b 3: the page takes the taxon counted', () => {
  it('a page without a GBIF key: its photographs, and no name searched', async () => {
    const asked: string[] = [];
    const d = await kew(asked, { inatListed: COUNTED });
    expect(noTaxon(d)).toBe(false);
    expect(d.ids.inat).toBe(1109707);
    expect(d.photos.filter((p) => p.src === 'inat')).toHaveLength(2);
    expect(d.upstream['inat.taxon']).toMatchObject({ status: 'ok', asOf: DAY });
    expect(d.upstream['inat.taxon'].detail).toContain("iNaturalist's taxon 1109707 (Fagonia orientalis)");
    expect(asked.filter((u) => u.includes('/taxa'))).toEqual([]);
    expect(noTaxon(await kew([], { inatListed: COUNTED, skip: ['inat'] }))).toBe(false);
  });
  it('a page with one, before the taxon its Wikidata item gives', async () => {
    for (const skip of [['inat'], []] as Array<['inat'] | []>) {
      const asked: string[] = [], f = fixtureFetcher(welwitschia());
      const r = await buildDossier('Welwitschia', { fetcher: (async (u: string) => { asked.push(u); return f(u); }) as JsonFetcher, builtBy: 'node', skip: [...skip], inatListed: { id: 999, name: 'Tumboa bainesii', day: DAY } });
      const d = (r as { ok: true; dossier: Dossier }).dossier;
      expect(d.ids.inat).toBe(999);
      expect(d.upstream['inat.taxon'].status).toBe('ok');
      expect(asked.filter((u) => u.startsWith(`${inat.INAT}/taxa`))).toEqual([]);
    }
  });

  const root = resolve('.');
  /** `--fill inat` run on one page, iNaturalist answering every search with nothing; the page after it, and what was asked. */
  function filled(d: Dossier) {
    const dir = mkdtempSync(join(tmpdir(), 'r353b-')), v3 = join(dir, 'static/s/v3');
    mkdirSync(v3, { recursive: true });
    writeFileSync(join(v3, 'k3225872.json'), JSON.stringify(d));
    writeFileSync(join(dir, 'inat-wild.jsonl'), [{ inatOpenWild: 1, day: DAY, read: '2026-10-20T00:00:00.000Z', files: {}, keep: 24, rule: open.openWildDetail(DAY), counts: {} }, { t: 1109707, n: 2, results: [photo(1), photo(2)] }].map((l) => JSON.stringify(l)).join('\n') + '\n');
    writeFileSync(join(dir, 'fake.mjs'), `import { appendFileSync } from 'node:fs';\nglobalThis.fetch = async (u) => { appendFileSync(${JSON.stringify(join(dir, 'asked.txt'))}, String(u) + '\\n'); return new Response(JSON.stringify({ total_results: 0, results: [] }), { status: 200, headers: { 'content-type': 'application/json' } }); };\n`);
    const r = spawnSync(process.execPath, ['--import', pathToFileURL(join(dir, 'fake.mjs')).href, '--import', pathToFileURL(join(root, 'node_modules/tsx/dist/loader.mjs')).href, join(root, 'scripts/build-dossiers.ts'), '--fill', 'inat', '--inat-open', join(dir, 'inat-wild.jsonl'), '--no-cache'], { cwd: dir, encoding: 'utf8', env: { ...process.env, TSX_TSCONFIG_PATH: join(root, 'tsconfig.json'), CULTIFOLIO_SLOW_RETRY_MS: '5', CULTIFOLIO_INAT_WAITS: '0' } });
    const after = JSON.parse(readFileSync(join(v3, 'k3225872.json'), 'utf8')) as Dossier;
    const asked = existsSync(join(dir, 'asked.txt')) ? readFileSync(join(dir, 'asked.txt'), 'utf8').trim().split('\n') : [];
    rmSync(dir, { recursive: true, force: true });
    return { after, asked, err: r.stderr };
  }
  it('the fill, run, reads the counted taxon\'s photographs and searches no name', async () => {
    const { after, asked, err } = filled({ ...(await kew([], { inatListed: COUNTED, skip: ['inat'] })), listed: LISTED });
    expect(err).not.toMatch(/Error/);
    expect(noTaxon(after)).toBe(false);
    expect(after.photos.filter((p) => p.src === 'inat')).toHaveLength(2);
    expect(asked.filter((u) => u.includes('/taxa?q='))).toEqual([]);
  }, 180_000);
  it('guard: the same page without it is the fault, "no iNaturalist taxon of exactly this name"', async () => {
    const { after } = filled(await kew([], { skip: ['inat'] }));
    expect(after.upstream['inat.photos.wild'].detail).toBe('no iNaturalist taxon of exactly this name');
  }, 180_000);

  it('the check of ids keeps it under iNaturalist\'s name, and a rebuild does not put an older id back', async () => {
    const page = (listed?: object) => ({ key: 'k1', ids: { gbif: 5, inat: 1109707 }, links: {}, photos: [], name: { scientific: 'Zygophyllum orientale', synonyms: [] }, upstream: { 'inat.taxon': { status: 'ok', at: 'x', detail: 'counted' } }, ...(listed ? { listed } : {}) });
    const asked: string[] = [];
    const f = (async (u: string) => { asked.push(u); return u.includes('/v1/taxa/') ? { status: 'ok', data: { results: [{ id: 1109707, name: 'Fagonia orientalis', rank: 'species', is_active: true }] } } : { status: 'error', detail: 'not asked here' }; }) as unknown as JsonFetcher;
    const d = page(LISTED);
    const c = await fillInatIds({ files: () => ['k1.json'], read: () => d, write: () => {} } as never, f);
    expect(c.failed).toBeUndefined();
    expect(d.ids.inat).toBe(1109707);
    expect(asked).toHaveLength(1); // GBIF is not asked to judge a name Kew's file has matched
    const now = { ids: { inat: 1109707 }, links: {}, upstream: { 'inat.taxon': { status: 'ok', at: 'x' } } };
    expect(keptInatId({ ...now, ids: { inat: 7 } } as never, now as never, true)).toBe(false);
    expect(now.ids.inat).toBe(1109707);
  });
  it('the build gives each page its own by both ids', () => {
    const src = readFileSync('scripts/build-dossiers.ts', 'utf8');
    expect(src).toContain('...listedInat(`k${kew}`)');
    expect(src).toContain('listedInat(`g${j.key}`)');
  });
});

describe('r353b 4: the line', () => {
  const line = (as?: string[]) => {
    const { as: _, ...own } = LISTED;
    const body = render(Provenance, { props: { dossier: { built: '2027-01-02T00:00:00Z', upstream: {}, listed: { ...own, ...(as ? { as } : {}) } } as never, datasets: 0 } }).body;
    return /<p[^>]*id="listed"[^>]*>(.*?)<\/p>/s.exec(body)![1].replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '');
  };
  const rest = ' not marked cultivated. The list counted no cultivated record of it on 2026-11-22; genebank records are not counted.';
  const start = 'Here by the second rule: on 2026-09-27, iNaturalist held 2 open-licence, research-grade observations of it';
  it('says iNaturalist\'s name where it is another one', () => {
    expect(line(['Fagonia orientalis'])).toBe(`${start}, as Fagonia orientalis,${rest}`);
    expect(line(['Protea dracomontana', 'Protea inyanganiensis'])).toBe(`${start}, as Protea dracomontana and Protea inyanganiensis,${rest}`);
    expect(line(['A b', 'C d', 'E f'])).toBe(`${start}, as A b, C d and E f,${rest}`);
  });
  it('is as approved where it is not', () => expect(line()).toBe(`${start}${rest}`));
});
