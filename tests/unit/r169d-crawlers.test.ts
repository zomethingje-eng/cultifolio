/**
 * Round 169, item 11 of the review hand-off's round 61 (added by the owner on 3 December 2026, from Cloudflare's figures:
 * 1.74 million requests in a day, about a third from three addresses of GPTBot, each a `GET /browse` with a query).
 * Crawlers cannot loop in the browse filters: robots.txt keeps them out of every filtered, sorted, mapped or paged view,
 * on /browse and on a region's, genus's or family's page alike (those three hold the same filter, sort and page links on
 * their own path, measured live the same day: /region/southern-america 17, /family/cactaceae 19), and leaves each
 * page's own address, the front page's family and genus lists and every species page open.
 *
 * The file is read through the route's own GET, and each address is matched as RFC 9309 matches (the longest matching
 * rule wins, Allow over Disallow on a tie, `*` any run of characters, `$` the end, path and query together).
 *
 * On fb53d01: 1 FAILED (no rule held a query on /browse, /region, /genus or /family), 2 FAILED (/browse?in=4,
 * /region/southern-america?at=48 and their kind allowed).
 */
import { describe, it, expect } from 'vitest';
import { GET } from '../../src/routes/robots.txt/+server';

async function robots(): Promise<string> {
  const r = await (GET as unknown as () => Promise<Response> | Response)();
  return (await r).text();
}

export { allowed } from './helpers/robots-match';
import { allowed } from './helpers/robots-match';

describe('r169d: crawlers cannot loop in the browse filters (61.11)', () => {
  it('1: robots.txt keeps out /browse with a query and a region, genus or family page with one, and still names the sitemap', async () => {
    const t = await robots();
    for (const l of ['Disallow: /browse?', 'Disallow: /region/*?', 'Disallow: /genus/*?', 'Disallow: /family/*?', 'Disallow: /group/*?', 'Disallow: /search?', 'Disallow: /api/', 'Disallow: /browse/csv', 'Sitemap: https://cultifolio.com/sitemap.xml'])
      expect(t.split('\n')).toContain(l);
    expect(t.startsWith('User-agent: *\n')).toBe(true);
  });

  it('2: every filtered, sorted, mapped or paged view is kept out; each page\'s own address is open', async () => {
    const t = await robots();
    const out = ['/browse?in=4', '/browse?view=map', '/browse?r=8&climate=1', '/browse?sort=cold&at=1240', '/region/southern-america?at=48',
      '/region/jamaica?view=map', '/genus/copiapoa?in=1', '/family/cactaceae?at=48&sort=name', '/browse/csv', '/browse/csv?r=8', '/api/index',
      '/group/carnivorous-plants?in=1', '/group/carnivorous-plants?at=48', '/search?q=aloe', '/search?q=aloe&at=30']; // round 254
    const open = ['/', '/browse', '/region', '/region/southern-america', '/genus/copiapoa', '/family/cactaceae',
      '/?by=family&open=cactaceae', '/?by=genus&open=copiapoa', '/?by=genus', '/species/welwitschia-mirabilis', '/about/how', '/sitemap.xml', '/sitemap-1.xml',
      '/group', '/group/carnivorous-plants', '/search', '/views', '/genus', '/genus?from=B']; // round 254
    expect(out.filter((a) => allowed(t, a))).toEqual([]);
    expect(open.filter((a) => !allowed(t, a))).toEqual([]);
  });

  it('3: the matcher reads rules as RFC 9309 does (it works)', () => {
    const t = 'User-agent: *\nAllow: /\nDisallow: /a?\nDisallow: /b/*?\nAllow: /b/keep?$\n';
    expect(allowed(t, '/a')).toBe(true);
    expect(allowed(t, '/a?x=1')).toBe(false);
    expect(allowed(t, '/b/c')).toBe(true);
    expect(allowed(t, '/b/c?x')).toBe(false);
    expect(allowed(t, '/b/keep?')).toBe(true);
  });
});
