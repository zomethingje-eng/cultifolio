/**
 * Rounds 151 to 153 (the search hand-off's 45 to 47), on the running Worker: the home page's HTML holds one WebSite block
 * (a species page none, its Taxon block kept); IndexNow's key file answers at the root with the key; no sitemap file
 * dates an address with the build day where the address has no day of its own (the about pages carry none).
 *
 * On 3ca5a0f: FAILED (no block, no key file).
 */
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const KEY = (JSON.parse(readFileSync('src/lib/indexnow.json', 'utf8')) as { key: string }).key;

test('r151b 1: the home page names the site; a species page keeps its Taxon block', async ({ request }) => {
  const home = await (await request.get('/')).text();
  const blocks = [...home.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  expect(blocks.filter((b) => b['@type'] === 'WebSite')).toEqual([{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Cultifolio', url: 'https://cultifolio.com/' }]);
  const sp = await (await request.get('/species/copiapoa-cinerea')).text();
  expect(sp).not.toContain('"WebSite"');
  expect(sp).toContain('"Taxon"');
});

test('r151b 2: the key file answers with the key; the about pages carry no date in the sitemap', async ({ request }) => {
  const k = await request.get(`/${KEY}.txt`);
  expect(k.status()).toBe(200);
  expect((await k.text()).trim()).toBe(KEY);
  const index = await (await request.get('/sitemap.xml')).text();
  for (const m of index.matchAll(/<loc>[^<]*?(\/sitemap-[^<]+\.xml)<\/loc>/g)) {
    const xml = await (await request.get(m[1])).text();
    for (const u of ['/', '/about/how', '/about/formats', '/about/corrections']) expect(xml).not.toContain(`<loc>https://cultifolio.com${u}</loc><lastmod>`);
  }
});
