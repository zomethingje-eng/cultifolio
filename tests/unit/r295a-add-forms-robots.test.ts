/**
 * Round 295 (17 December 2026, from the owner's Search Console exports): crawlers are kept off the forms for adding a
 * plant or a batch that every species page links to, and no grower is touched by it.
 *
 * Google listed 6,932 pages "Excluded by noindex"; the export's first 1,000 were all `/plants/new?species=…&key=…` (498),
 * `/propagation/new?species=…&key=…` (476) and the same with the species alone (26), crawled 27 October to 15 December.
 * Each answers 200 with `X-Robots-Tag: noindex`, so Google fetched each of about 145,000 to learn it was not wanted.
 *
 * This proves:
 * 1. robots.txt as served keeps every crawler off both forms with a query, in the first group, and leaves the bare forms,
 *    the front page and every species, genus, family and region page open (every TDWG region, the fixture corpus).
 * 2. A grower who adds a plant or a batch from a species page through a VPN on a listed cloud provider's network is never
 *    counted by round 258's limit: `cloudListKey` is null for both shapes, and 300 + 20 such requests from one cloud
 *    network through the page hook are all answered 200.
 * 3. Cloudflare's check in front of the site (round 285) neither asks its check of these addresses nor changes: its
 *    expression is the one in the zone.
 *
 * On 27396b7d, run with that commit's crawl-limit.ts in place: 1 FAILED (robots.txt's first group held no
 * `Disallow: /plants/new?`); 2 FAILED only because that file has no CRAWLER_ONLY to read; 3 passed (the forms were kept
 * out of nothing, so nothing counted or checked them). 4 was not run on the old page; its sentence is new in this round.
 * 2 and 3 stand against the plain way of doing 1, the two lines added to the text the limit reads. Measured in a probe
 * of that change: 2 FAILED (`cloudListKey` gave 'as8075' for the Copiapoa cinerea form from Microsoft's network), and
 * through the page hook one cloud network's 301st request for these forms was answered 429; with this round's split,
 * none of 320 was.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { ROBOTS_TXT, LIMIT_TXT, CRAWLER_ONLY, allowed, cloudListKey, edgeChecked, EDGE_CHECK_EXPRESSION, CLOUD_NETWORKS } from '$lib/server/crawl-limit';
import { GET } from '../../src/routes/robots.txt/+server';
import { REGIONS } from '$lib/browse/tdwg';
import { handle } from '../../src/hooks.server';
import { resetRateLimits, RATE } from '$lib/server/sync';
import { atWindowStart } from './helpers/window-start';
import { readdirSync, readFileSync } from 'node:fs';

const served = async () => (await (GET as unknown as () => Promise<Response>)()).text();
const FORMS = ['/plants/new?species=Copiapoa%20cinerea&key=2735933', '/plants/new?species=x&key=1', '/plants/new?species=x', '/plants/new?species=x&key=1&then=report',
  '/propagation/new?species=Copiapoa%20cinerea&key=2735933', '/propagation/new?species=x&key=1', '/propagation/new?species=x', '/plants/new?kept=1', '/propagation/new?kept=1'];
const FIX = 'fixtures/dossiers/s/v3';
const fixtures = readdirSync(FIX).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(`${FIX}/${f}`, 'utf8')) as { slug: string; name: { genus?: string; family?: string } });
const low = (s: string) => s.toLowerCase();

beforeEach(() => resetRateLimits());

describe('r295a: crawlers kept off the add forms, growers untouched', () => {
  it('1: robots.txt keeps both forms with a query out and every page a reader reads open', async () => {
    const t = await served();
    const first = t.split(/\n\s*\n/)[0].split('\n');
    expect(first[0]).toBe('User-agent: *');
    for (const l of ['Disallow: /plants/new?', 'Disallow: /propagation/new?']) expect(first, l).toContain(l);
    expect(FORMS.filter((a) => allowed(t, a))).toEqual([]);
    const open = ['/', '/plants/new', '/propagation/new', '/plants', '/propagation', '/browse', '/region', '/genus', '/family', '/search', '/about/privacy',
      '/species/welwitschia-mirabilis', '/plants/new-arrivals'];
    for (const d of fixtures) {
      open.push(`/species/${d.slug}`);
      if (d.name.genus) open.push(`/genus/${low(d.name.genus)}`);
      if (d.name.family) open.push(`/family/${low(d.name.family)}`);
    }
    for (const r of REGIONS.values()) open.push(`/region/${r.slug}`);
    expect(open.length).toBeGreaterThan(300);
    expect(open.filter((a) => !allowed(t, a))).toEqual([]);
  });

  it('2: the cloud networks\' limit does not read those lines, so a grower on a VPN is never counted', async () => {
    for (const l of CRAWLER_ONLY) expect(LIMIT_TXT.split('\n'), l).not.toContain(l);
    // round 451: a reader pressing a month on /flowering/<region> is neither counted nor checked
    expect([allowed(ROBOTS_TXT, '/flowering/pennsylvania?month=april'), allowed(ROBOTS_TXT, '/flowering/pennsylvania'), cloudListKey('/flowering/pennsylvania?month=april', 16509), edgeChecked('/flowering/pennsylvania?month=april')]).toEqual([false, true, null, false]);
    for (const asn of Object.keys(CLOUD_NETWORKS).map(Number)) for (const a of FORMS) expect(cloudListKey(a, asn), `${a} from as${asn}`).toBeNull();
    // the limit still counts what it counted
    expect(cloudListKey('/browse?r=CLN', 16509)).toBe('as16509');
    // through the page hook: one cloud network, past the limit's count of these addresses, every answer a page
    atWindowStart();
    const platform = { cf: { asn: 45102 }, context: { waitUntil: () => {} } };
    let renders = 0;
    for (let i = 0; i < RATE.cloudlist.limit + 20; i++) {
      const path = i % 2 ? `/plants/new?species=s${i}&key=${i}` : `/propagation/new?species=s${i}`;
      const r = await handle({
        event: { url: new URL('http://x' + path), request: new Request('http://x' + path), cookies: { get: () => undefined }, platform, fetch: async () => new Response('', { status: 404 }), isDataRequest: false, getClientAddress: () => '198.51.100.' + (i % 200), locals: {} as App.Locals },
        resolve: async () => { renders++; return new Response('<p>form</p>', { headers: { 'content-type': 'text/html' } }); }
      } as never);
      expect(r.status, path).toBe(200);
    }
    expect(renders).toBe(RATE.cloudlist.limit + 20);
  });

  it('3: the check in front of the site neither covers these forms nor changes', () => {
    for (const a of FORMS) expect(edgeChecked(a), a).toBe(false);
    expect(EDGE_CHECK_EXPRESSION).toBe('(http.request.uri.query ne "" and (http.request.uri.path eq "/browse" or starts_with(http.request.uri.path, "/genus/") or starts_with(http.request.uri.path, "/family/") or starts_with(http.request.uri.path, "/region/") or starts_with(http.request.uri.path, "/group/")) and not ends_with(http.request.uri.path, "/__data.json") and not cf.client.bot)');
    expect(ROBOTS_TXT).not.toBe(LIMIT_TXT);
  });

  it('4: /about/privacy says the limit leaves the forms alone (rule 5)', () => {
    const page = readFileSync('src/routes/about/privacy/+page.svelte', 'utf8');
    const li = /<li id="cloud-limit">([^<]*)<\/li>/.exec(page)?.[1] ?? '';
    expect(li).toContain('neither are the forms for adding a plant or a batch, which robots.txt keeps from crawlers alone');
  });
});
