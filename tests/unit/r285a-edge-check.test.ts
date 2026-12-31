/**
 * Round 285 (the owner's decision of 16 December 2026, D25; ux-handoff's traffic report of that day): Semrush's crawler
 * kept out in robots.txt, and the check Cloudflare makes in front of the site said on /about/privacy before its rule is
 * switched on. The rule itself is a WAF custom rule in the zone, the owner's to make; this file holds this site's side.
 *
 * What it proves:
 * 1. robots.txt keeps SemrushBot out of everything, in a group of its own, and says of every other crawler what it said.
 * 2. `allowed` reads the group for every crawler alone, so a group that names one crawler changes no one else's rules
 *    and the cloud networks' limit (round 258) counts the same addresses as before.
 * 3. The rule's expression names the list routes robots.txt keeps out with a query, never /search, an /api/ call or a
 *    move inside the app, and `edgeChecked` answers as the expression reads.
 * 4. /about/privacy names the cookie and each kind of page the rule covers, and says what a reader without JavaScript
 *    loses, in sentences of at most 60 words.
 *
 * On 42f5d9d8: 1 FAILED (no SemrushBot group); 2 FAILED (`allowed` read every group's rules as everyone's: a group
 * keeping one crawler out of /species/ kept the limit's list from allowing a species page); 3 and 4 FAILED (no rule's
 * words in the code, no `cf_clearance` on the page).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { LIMIT_TXT, ROBOTS_TXT, allowed, cloudListKey, EDGE_CHECK, EDGE_CHECK_EXPRESSION, edgeChecked } from '$lib/server/crawl-limit';

const groups = (txt: string) => txt.split(/\n\s*\n/).map((g) => g.trim().split('\n')).filter((g) => /^User-agent:/i.test(g[0] ?? ''));

describe('robots.txt (round 285)', () => {
  it('1. keeps SemrushBot out of everything in a group of its own, and every other crawler as before', () => {
    const gs = groups(ROBOTS_TXT);
    expect(gs.map((g) => g[0])).toEqual(['User-agent: *', 'User-agent: SemrushBot']);
    expect(gs[1]).toEqual(['User-agent: SemrushBot', 'Disallow: /']);
    expect(gs[0]).toEqual(['User-agent: *', 'Allow: /', 'Disallow: /api/', 'Disallow: /browse/csv', 'Disallow: /browse?', 'Disallow: /region/*?', 'Disallow: /genus/*?', 'Disallow: /family/*?', 'Disallow: /group/*?', 'Disallow: /search?',
      // round 295: the forms for adding a plant or a batch with a query, for crawlers alone (r295a)
      'Disallow: /plants/new?', 'Disallow: /propagation/new?',
      // round 451: a region's plants in flower by month, for crawlers alone
      'Disallow: /flowering/*?']);
    expect(ROBOTS_TXT.trimEnd().split('\n').at(-1)).toBe('Sitemap: https://cultifolio.com/sitemap.xml');
  });

  it('2. a group naming one crawler changes no one else: `allowed` and the cloud networks\' limit read the group for every crawler', () => {
    for (const open of ['/', '/species/copiapoa-cinerea', '/browse', '/genus/copiapoa', '/search', '/about/privacy', '/sitemap.xml']) expect(allowed(ROBOTS_TXT, open), open).toBe(true);
    for (const kept of ['/browse?r=CLN', '/genus/copiapoa?sort=low', '/family/cactaceae?in=x', '/region/CLN?at=2', '/group/x?in=y', '/search?q=a&at=2', '/api/search?q=a', '/browse/csv?r=CLN']) expect(allowed(ROBOTS_TXT, kept), kept).toBe(false);
    // a group for one crawler that keeps it out of the species pages says nothing of the others
    const other = 'User-agent: *\nAllow: /\nDisallow: /browse?\n\nUser-agent: SomeBot\nDisallow: /species/\n';
    expect(allowed(other, '/species/copiapoa-cinerea')).toBe(true);
    expect(allowed(other, '/browse?r=CLN')).toBe(false);
    // two agent lines over one group are one group, and rules with no agent line before them are everyone's
    expect(allowed('User-agent: SomeBot\nUser-agent: *\nDisallow: /x\n', '/x')).toBe(false);
    expect(allowed('Disallow: /x\n', '/x')).toBe(false);
    // the limit of round 258 as it was: a kept-out address from a cloud network is counted, a species page is not
    expect(cloudListKey('/browse?r=CLN', 16509)).toBe('as16509');
    expect(cloudListKey('/species/copiapoa-cinerea', 16509)).toBeNull();
    expect(cloudListKey('/', 16509)).toBeNull();
  });
});

describe('the check in front of the site (round 285)', () => {
  it('3. the rule covers a page load of a filtered view and nothing else', () => {
    for (const a of ['/browse?r=CLN', '/browse?view=map&r=CLN', '/genus/copiapoa?sort=low', '/family/cactaceae?in=x', '/region/CLN?at=2', '/group/x?in=y']) {
      expect(edgeChecked(a), a).toBe(true);
      expect(allowed(ROBOTS_TXT, a), `${a} is an address robots.txt keeps out`).toBe(false);
    }
    for (const a of ['/', '/?by=genus&open=copiapoa', '/browse', '/browse?', '/genus/copiapoa', '/species/copiapoa-cinerea', '/species/copiapoa-cinerea?check=1', '/search?q=copiapoa', '/about/privacy',
      '/api/search?q=a', '/browse/data?r=CLN', '/browse/csv?r=CLN', '/browse/__data.json?r=CLN', '/genus/copiapoa/__data.json?sort=low&x-sveltekit-invalidated=01', '/plants?space=1', '/compare?a=x&b=y']) expect(edgeChecked(a), a).toBe(false);
    expect(EDGE_CHECK_EXPRESSION).toBe('(http.request.uri.query ne "" and (http.request.uri.path eq "/browse" or starts_with(http.request.uri.path, "/genus/") or starts_with(http.request.uri.path, "/family/") or starts_with(http.request.uri.path, "/region/") or starts_with(http.request.uri.path, "/group/")) and not ends_with(http.request.uri.path, "/__data.json") and not cf.client.bot)');
    // every list route robots.txt keeps out with a query is covered, less /search and the lines for crawlers alone (round 451)
    const keptWithQuery = LIMIT_TXT.split('\n').map((l) => /^Disallow:\s*(\/[a-z]+)(?:\/\*)?\?$/.exec(l)?.[1]).filter((x): x is string => !!x);
    expect(keptWithQuery.sort()).toEqual(['/browse', '/family', '/genus', '/group', '/region', '/search']);
    const covered = [...EDGE_CHECK.exact, ...EDGE_CHECK.under.map((p) => p.slice(0, -1))].sort();
    expect(covered).toEqual(keptWithQuery.filter((p) => p !== '/search').sort());
  });

  it('4. /about/privacy names the cookie, each kind of page and what a reader without JavaScript loses', () => {
    const page = readFileSync('src/routes/about/privacy/+page.svelte', 'utf8');
    const li = /<li id="edge-check">(.*?)<\/li>/s.exec(page)?.[1] ?? '';
    const text = li.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    expect(text).toContain(EDGE_CHECK.cookie);
    for (const said of ['/browse', "genus's", "family's", "region's", "plant group's", 'with a filter in its address']) expect(text, said).toContain(said);
    expect(text).toContain('may first be checked by Cloudflare');
    // Round 396: said as what this site asks for, since Cloudflare may check a browser it takes for a program anywhere.
    expect(text).toContain('This site asks for the check on those views alone, and not for a filter chosen inside the app');
    expect(text).toContain('Cloudflare may also check a browser it takes for a program on another page');
    expect(text).not.toMatch(/No species page|every other page can still be read/);
    expect(text).toContain('Without JavaScript the check cannot pass');
    expect(text).toContain("This site's code does not read the cookie.");
    for (const s of text.split(/(?<=[.:])\s+(?=[A-Z])/)) expect(s.split(/\s+/).length, s).toBeLessThanOrEqual(60);
    // the sentence that counts this site's own cookies is as it was: the third is not this site's
    expect(page).toContain('Two small cookies: your units');
    // and this site's code reads no cookie of that name
    const hooks = readFileSync('src/hooks.server.ts', 'utf8');
    expect(hooks).not.toContain(EDGE_CHECK.cookie);
  });
});
