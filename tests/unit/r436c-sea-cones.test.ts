/**
 * Round 436, part C (an outside review), the plants a rule did not fit. Proves:
 *
 * 1. Which plants are seagrasses, by family and genus: not Ruppia, nor a Hydrocharitaceae of fresh water, nor a mangrove.
 * 2. A seagrass has no habitat climate, zone or class, on its page, in its JSON and in the export's step, with one sentence that says
 *    why; the list cards of rock and soil are not on its page. The daily plan's fill writes the same.
 * 3. A plant that bears cones has no flowering section and no flowering count in the JSON, whatever its count, and "Sow seed" stays.
 *
 * On b40a0736: 1 to 3, and the How page's words, FAILED (no such module; the climate, and the Flowering section, were on both pages).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { render } from 'svelte/server';
import { load } from '../../src/routes/species/[slug]/+page.server';
import { GET } from '../../src/routes/api/dossier/[key]/+server';
import { _forgetIndex } from '$lib/server/dossiers';
import Species from '../../src/routes/species/[slug]/+page.svelte';
import { isSeagrass, SEAGRASS_WHY, withoutSeaClimate } from '../../src/lib/core/seagrass';
import { CONE_FAMILIES, isConePlant } from '../../src/lib/core/cone-plant';
import { buildBundle } from '../../scripts/export-corpus-lib';
import { isSporePlant } from '../../src/lib/core/spore-plant';

type D = Record<string, any>;
const stored = () => JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8')) as D;
/** The fixture's files, its first plant given as a plant of another family. */
const fetching = (family?: string) => (async (u: string | URL) => {
  const p = new URL(String(u), 'http://x').pathname, f = p === '/s/v3/index.json' ? 'fixtures/dossiers/index.json' : p.startsWith('/s/v3/') ? `fixtures/dossiers${p}` : '';
  if (!f || !existsSync(f)) return new Response('{}', { status: 404 });
  const d = stored();
  return new Response(family && f.endsWith('/k2735933.json') ? JSON.stringify({ ...d, name: { ...d.name, family }, flowering: { source: 'gbif', keys: [d.ids.gbif], months: Array(12).fill(4), doi: 'x', made: '2026-01-01', read: '2026-01-01' } }) : readFileSync(f), { headers: { 'content-type': 'application/json' } });
}) as typeof fetch;
const slug = 'copiapoa-cinerea';
async function page(family?: string): Promise<{ data: D; html: string; text: string }> {
  _forgetIndex();
  const url = new URL(`http://x/species/${slug}`);
  const data = JSON.parse(JSON.stringify(await load({ params: { slug }, platform: undefined, fetch: fetching(family), setHeaders: () => {}, cookies: { get: () => undefined }, request: new Request(url), url, getClientAddress: () => '192.0.2.1', locals: {} } as never))) as D;
  const html = render(Species as never, { props: { data } as never }).body.replace(/<!--[\s\S]*?-->/g, '');
  return { data, html, text: html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ') };
}
const json = async (family?: string) => { _forgetIndex(); return (await GET({ params: { key: 'k2735933' }, platform: undefined, fetch: fetching(family), url: new URL('https://x/api/dossier/k2735933'), getClientAddress: () => '192.0.2.1' } as never)).json() as Promise<D>; };
const SLOW = 120_000;

describe('r436c 1: which are seagrasses', () => {
  it('by family and genus', () => {
    for (const [f, n] of [['Zosteraceae', 'Zostera marina'], ['Posidoniaceae', 'Posidonia oceanica'], ['Cymodoceaceae', 'Thalassodendron ciliatum'], ['Hydrocharitaceae', 'Halophila ovalis'], ['Hydrocharitaceae', 'Thalassia testudinum'], ['Hydrocharitaceae', 'Enhalus acoroides']]) expect(isSeagrass(f, n), n).toBe(true);
    for (const [f, n] of [['Ruppiaceae', 'Ruppia maritima'], ['Hydrocharitaceae', 'Vallisneria spiralis'], ['Hydrocharitaceae', 'Stratiotes aloides'], ['Rhizophoraceae', 'Rhizophora mangle'], ['Potamogetonaceae', 'Potamogeton natans'], [undefined, 'Halophila ovalis']] as const) expect(isSeagrass(f, n), n).toBe(false);
  });
});

describe('r436c 2: a seagrass', () => {
  it('its page: no figure read from the land, and why', async () => {
    const was = await page(), sea = await page('Zosteraceae');
    expect(was.data.d.climate.status).toBe('ok');
    expect(sea.data.d.climate).toEqual({ status: 'none', detail: SEAGRASS_WHY });
    for (const k of ['hardiness', 'koppen']) expect(sea.data.d, k).not.toHaveProperty(k);
    expect(sea.text).toContain('None can be derived: this is a seagrass, which grows under the sea, and the habitat climates here are read from maps of the air over land.');
    expect(was.html).toContain('id="set-beside"');
    expect(sea.html).not.toContain('id="set-beside"');
    expect(sea.text).toContain('Where it grows wild'); // its records and Kew's regions stay
    expect(sea.data.d.distribution.native).toEqual(was.data.d.distribution.native);
  }, SLOW);
  it('the JSON says the same', async () => {
    const j = await json('Zosteraceae');
    expect(j.climate).toEqual({ status: 'none', detail: SEAGRASS_WHY });
    expect([j.hardiness, j.koppen, j.upstream['climate.extremes']]).toEqual([undefined, undefined, undefined]);
    expect((await json()).climate.status).toBe('ok');
  });
  it('the export, and the step that writes the files, once', () => {
    const d: D = { ...stored(), name: { scientific: 'Zostera marina', family: 'Zosteraceae' } }, at = '2026-12-28T00:00:00.000Z', to = withoutSeaClimate(d, at) as D;
    const out = JSON.parse(buildBundle({ index: [{ key: d.key, slug: d.slug, name: d.name.scientific }] as never, dossiers: new Map([[d.key, d]]) as never }, { version: 't', homepage: 'h', repo: 'r', today: '2026-12-28' }).files[`species/${d.slug}.json`]);
    expect(out.climate).toEqual({ status: 'none', detail: SEAGRASS_WHY });
    expect(to.upstream.climate).toEqual({ status: 'none', at, detail: SEAGRASS_WHY });
    expect(withoutSeaClimate(to, 'later')).toBe(to);
    const other = stored();
    expect(withoutSeaClimate(other)).toBe(other);
    const plan = readFileSync('scripts/corpus-plan-daily.txt', 'utf8').split('\n').filter((l) => /^dossier --(fill seagrass|index)/.test(l));
    expect(plan[0]).toBe('dossier --fill seagrass');
    expect(plan[1]).toMatch(/^dossier --index/);
  });
});

describe('r436c: the How page says both', () => {
  it('and what each leaves out', () => {
    const how = readFileSync('src/routes/about/how/+page.svelte', 'utf8');
    expect(how).toContain('A seagrass grows under the sea, so it has no habitat climate, zone, elevation or rock.');
    expect(how).toContain('Ferns and plants that bear cones show none.');
  });
});

describe('r436c 3: a plant that bears cones', () => {
  it('the fourteen families, and none of ferns or of flowers', () => {
    expect(CONE_FAMILIES.size).toBe(14);
    for (const f of ['Pinaceae', 'Welwitschiaceae', 'Zamiaceae', 'Ginkgoaceae', 'Ephedraceae']) expect([isConePlant(f), isSporePlant(f)], f).toEqual([true, false]);
    for (const f of ['Cactaceae', 'Casuarinaceae', 'Aspleniaceae', '', null, undefined]) expect(isConePlant(f), String(f)).toBe(false);
  });
  it('no flowering on its page or in its JSON; seed stays', async () => {
    const flower = await page('Cactaceae'), cone = await page('Welwitschiaceae');
    expect(flower.text).toContain('Flowering');
    expect(cone.html).not.toMatch(/id="s-flowering"|id="flowering/);
    expect(cone.text).not.toMatch(/Flowering|in flower/);
    expect(cone.text).toContain('Sow seed');
    expect(cone.data.d.climate.status).toBe('ok');
    expect(await json('Cactaceae')).toHaveProperty('flowering');
    expect(await json('Welwitschiaceae')).not.toHaveProperty('flowering');
  }, SLOW);
});
