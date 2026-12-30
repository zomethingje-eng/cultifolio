/**
 * Round 443 (the reviewer, 30 December 2026, reading round 444 live): "houseplants" gave the list and, under it, Houstonia by its first
 * letters; "indoor plants" gave Artemisia absinthium by a similar spelling. Proves:
 *
 * 1. The search gives no species for those words where only fewer letters or a similar spelling would answer; a species with the words
 *    themselves in a name is still given, and other words are read as before.
 * 2. The results page then has the list alone: no species section, and no line that nothing matches.
 *
 * On 7c465cb3: both FAILED (Houstonia and Artemisia given; the section stood under the list).
 */
import { it, expect, beforeAll, beforeEach } from 'vitest';
import { render } from 'svelte/server';
import { _forgetIndex } from '$lib/server/dossiers';
import { buildProducts } from '$dossier/products';
import { manifestPath, productPath } from '$dossier/manifest';
import { resetRateLimits } from '$lib/server/sync';
import { GET } from '../../src/routes/api/search/+server';
import Results from '../../src/routes/search/+page.svelte';

const e = (n: number, name: string, common: string) => ({ key: `k${n}`, gbif: n, slug: name.toLowerCase().replace(/ /g, '-'), name, family: 'Rubiaceae', origin: ['Alps'], climate: 'ok', common });
const IDX = [e(8443001, 'Houstonia caerulea', 'Bluets'), e(8443002, 'Artemisia absinthium', 'Wormwood [plant]'), e(8443003, 'Ochna serrulata', 'Mickey Mouse plant'), e(8443004, 'Buddleja indica', 'Indoor Oak'), e(8443005, 'Aspidistra elatior', 'Cast-iron plant')].sort((a, b) => a.name.localeCompare(b.name));
let platform: App.Platform;
const kv = () => { const m = new Map<string, string>(); return { get: async (x: string) => m.get(x) ?? null, put: async (x: string, v: string) => void m.set(x, v) }; };
const obj = (body: string, etag: string) => ({ text: async () => body, json: async () => JSON.parse(body), etag });
const store = (blobs: Map<string, string>) => ({ get: async (x: string) => (blobs.has(x) ? obj(blobs.get(x)!, `"${x}"`) : null), head: async (x: string) => (blobs.has(x) ? { etag: `"${x}"` } : null) });
beforeAll(() => {
  _forgetIndex();
  const { manifest, files, stored } = buildProducts(IDX as never, JSON.stringify(IDX), () => new Map());
  const blobs = new Map<string, string>([[manifestPath(), JSON.stringify(manifest)]]);
  for (const [name, body] of files) blobs.set(productPath(manifest.files[name]), body);
  for (const [h, body] of stored) blobs.set(productPath(h), body);
  platform = { env: { QUEUE: kv(), STORE: store(blobs) } } as unknown as App.Platform;
}, 60_000);
beforeEach(() => { resetRateLimits(); _forgetIndex(); });
const noStatic = (async () => new Response('', { status: 404 })) as typeof fetch;
async function ask(raw: string) {
  const r = await GET({ url: new URL(`http://x/api/search?n=6&shape=2&q=${encodeURIComponent(raw)}`), platform, fetch: noStatic, getClientAddress: () => '1.2.3.4' } as never);
  return (await r.json()) as { hits: Array<{ name: string }>; relaxed?: { query: string }; near?: boolean; total?: number };
}

it('1: no species by fewer letters or a similar spelling; one with the word in a name, and other words, as before', async () => {
  for (const q of ['houseplants', 'houseplant', 'house plant', 'house plants', 'indoor plants']) expect(await ask(q), q).toMatchObject({ hits: [] });
  expect((await ask('indoor')).hits.map((h) => h.name)).toEqual(['Buddleja indica']);
  expect((await ask('houstona')).hits.map((h) => h.name)).toContain('Houstonia caerulea');
});
it('2: the page has the list alone', () => {
  const row = { kind: 'group', label: 'Houseplants', sub: 'called so by Wikipedia · 136 species', href: '/houseplants', n: 136 };
  const page = (browse: object[]) => render(Results as never, { props: { data: { q: 'houseplants', at: 0, page: 30, state: 'answered', browse, answer: { hits: [], total: 0 }, units: 'metric' } } as never });
  const at = page([row]);
  expect(at.body).toContain('href="/houseplants"'); expect(at.body).not.toContain('search-species-h'); expect(at.body).not.toContain('No name in the reference');
  expect(at.head).not.toContain('no species');
  expect(page([]).body).toContain('search-none');
});
