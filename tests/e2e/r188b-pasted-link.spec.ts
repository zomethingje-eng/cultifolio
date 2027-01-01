/**
 * Round 188 (docs/REVIEW-ROUND-188.md; the review hand-off's 73, the pasted link and search engines), in the browser. Proves:
 *
 * 1. The species page's structured data is a graph of the Taxon and its trail: the genus as parent (the family its
 *    parent), the identifiers, the registers the page links as sameAs, the preview's image, and the description the
 *    meta tag gives; the BreadcrumbList is the page's trail. The preview's image is the lead's own file, at quality 80.
 * 2. Every public page has a canonical address, a description and a preview image.
 * 3. /plants and /today are served with a title, before any script runs.
 * 4. /favicon.ico answers with an icon; a genus or family address in capitals moves to its lower case with a 301.
 * 5. The sitemap's files hold every species page once.
 * 6. /about/data carries a Dataset with each source's licence.
 *
 * On ac7a199: 1 FAILED (one Taxon with the family as parent and no trail; og:image the original photograph); 2 FAILED
 * (the about, changes, growers and guides pages had no canonical, description or preview); 3 FAILED (no title in the
 * shell); 4 FAILED (/favicon.ico 404; /genus/Copiapoa answered 404); 6 FAILED (no structured data on /about/data).
 */
import { test, expect, type Page } from '@playwright/test';

const ready = async (p: Page) => p.locator('html[data-ready]').waitFor({ state: 'attached' });
type Node = Record<string, unknown> & { '@type': string };
const graphOf = async (p: Page): Promise<Node[]> => JSON.parse((await p.locator('script[type="application/ld+json"]').first().textContent())!)['@graph'];

test('r188b 1: the Taxon, its parents, its registers and its trail, as the page shows them', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  const g = await graphOf(page);
  const taxon = g.find((x) => x['@type'] === 'Taxon')!;
  const crumbs = g.find((x) => x['@type'] === 'BreadcrumbList')! as unknown as { itemListElement: Array<{ position: number; name: string; item: string }> };
  expect(taxon.name).toBe('Copiapoa cinerea');
  expect(taxon.description).toBe(await page.locator('meta[name="description"]').getAttribute('content'));
  const genus = taxon.parentTaxon as Node;
  expect([genus.name, genus.taxonRank, genus.url]).toEqual(['Copiapoa', 'genus', 'https://cultifolio.com/genus/copiapoa']);
  expect((genus.parentTaxon as Node).name).toBe('Cactaceae');
  // the trail: the page's own links, then the page
  const trail = await page.locator('.spcrumb .trail a').evaluateAll((as) => as.map((a) => [a.textContent!.trim().replace(/^[\d,]+ species here in /, ''), new URL((a as HTMLAnchorElement).href).pathname]));
  expect(crumbs.itemListElement.map((c) => [c.name, new URL(c.item).pathname])).toEqual([...trail, ['Copiapoa cinerea', '/species/copiapoa-cinerea']]);
  // every sameAs is a register link the page shows
  const shown = await page.locator('[data-fold="s-registers"] .namecols .links a').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
  for (const u of (taxon.sameAs as string[] | undefined) ?? []) expect(shown).toContain(u);
  // the preview's image is the lead's large file, as the page draws it, and the structured data's
  const og = await page.locator('meta[property="og:image"]').getAttribute('content');
  // (the lead's preload for a wide screen names it; the tests cannot reach the image host, so the img may have failed)
  expect(og).toBe(await page.locator('link[rel="preload"][as="image"][media="(min-width: 641px)"]').getAttribute('href'));
  expect(taxon.image).toBe(og);
});

test('r188b 2: every public page has a canonical, a description and a preview image', async ({ page }) => {
  test.setTimeout(90_000); // about twenty pages: 11.8 s alone in Firefox, past 30 s twice under load (round 241's runs; docs/GATE-FAILURES.md)
  for (const path of ['/', '/browse', '/genus', '/genus/copiapoa', '/family', '/family/cactaceae', '/region', '/about', '/about/how', '/about/data', '/about/formats', '/about/corrections', '/about/posting', '/changes', '/growers', '/guides', '/species/copiapoa-cinerea', '/species/refusia-testii']) {
    await page.goto(path); // the server's HTML, on purpose: what is read is in the page as sent, before any script
    await expect(page.locator('link[rel="canonical"]'), path).toHaveCount(1);
    expect(await page.locator('link[rel="canonical"]').getAttribute('href'), path).toMatch(/^https:\/\/cultifolio\.com\//);
    const d = await page.locator('meta[name="description"]').getAttribute('content');
    expect(d?.length ?? 0, path).toBeGreaterThan(40);
    expect(await page.locator('meta[property="og:image"]').getAttribute('content'), path).toMatch(/^https:\/\//);
    expect((await page.title()).length, path).toBeGreaterThan(3);
  }
});

test('r188b 3: the collection\'s shell pages are served with their title', async ({ request }) => {
  for (const [path, t] of [['/plants', 'My plants · Cultifolio'], ['/today', 'Today · Cultifolio']]) {
    const html = await (await request.get(path)).text();
    expect(html, path).toContain(`<title>${t}</title>`);
    expect(html.match(/<title>/g)?.length, path).toBe(1);
  }
});

test('r188b 4: /favicon.ico answers, and capitals move for good', async ({ request }) => {
  const ico = await request.get('/favicon.ico');
  expect(ico.status()).toBe(200);
  expect((await ico.body()).readUInt16LE(2)).toBe(1); // an icon
  for (const [from, to] of [['/genus/Copiapoa', '/genus/copiapoa'], ['/family/Cactaceae', '/family/cactaceae']]) {
    const r = await request.get(from, { maxRedirects: 0 });
    expect(r.status(), from).toBe(301);
    expect(new URL(r.headers()['location'], 'http://x').pathname, from).toBe(to);
  }
});

test('r188b 5: the sitemap\'s files hold every species page once', async ({ request }) => {
  const index = await (await request.get('/sitemap.xml')).text();
  const files = [...index.matchAll(/<loc>https:\/\/cultifolio\.com\/([^<]+)<\/loc>/g)].map((m) => `/${m[1]}`);
  const species: string[] = [];
  for (const f of files) species.push(...[...(await (await request.get(f)).text()).matchAll(/<loc>https:\/\/cultifolio\.com(\/species\/[^<]+)<\/loc>/g)].map((m) => m[1]));
  expect(new Set(species).size).toBe(species.length);
  const idx = (await (await request.get('/api/index')).json()) as Array<{ slug: string }>;
  expect([...species].sort()).toEqual(idx.map((e) => `/species/${e.slug}`).sort());
});

test('r188b 6: /about/data is a Dataset, each source with its licence', async ({ page }) => {
  await page.goto('/about/data'); // the server's HTML, on purpose: what is read is in the page as sent, before any script
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!);
  expect(ld['@type']).toBe('Dataset');
  expect(ld.license).toBeUndefined();
  const based = ld.isBasedOn as Array<{ name: string; license?: string }>;
  expect(based.find((b) => b.name === 'Wikipedia')!.license).toBe('https://creativecommons.org/licenses/by-sa/4.0/');
  expect(based.find((b) => b.name === 'CHELSA V2.1')!.license).toBe('https://creativecommons.org/publicdomain/zero/1.0/');
  expect(ld.distribution[0].contentUrl).toBe('https://cultifolio.com/api/index');
});
