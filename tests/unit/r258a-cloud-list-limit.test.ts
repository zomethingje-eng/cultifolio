/**
 * Round 258: the limit on addresses robots.txt keeps out, asked from a cloud provider's network.
 *
 * On 12 December 2026 a sample of live requests found 56% from one scraper on Alibaba Cloud (AS45102), 112 addresses,
 * walking filtered views robots.txt keeps out; each new address was a full render no held copy answered. The limit is
 * per network and applies only where the address is kept out, the network is a listed cloud provider's and no held copy
 * answered. This proves: the matcher and the file are one (robots.txt is served from the same text); a cloud network
 * over thirty a minute of kept-out addresses is answered 429, said plainly and kept by nothing; its own open pages
 * (a species, a genus at its own address) are never refused; a reader's network (no listed ASN) and a privacy relay's
 * (Cloudflare's) are never counted, however many filtered views they ask; /api/ is left to its own limits.
 * On 7d372c9d: no limit existed, and a cloud network's 303rd filtered view was rendered (3, FAILED).
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { handle } from '../../src/hooks.server';
import { resetRateLimits, RATE } from '$lib/server/sync';
import { cloudListKey, ROBOTS_TXT, LIMIT_TXT, CRAWLER_ONLY, CLOUD_NETWORKS } from '$lib/server/crawl-limit';
import { GET } from '../../src/routes/robots.txt/+server';
import { atWindowStart } from './helpers/window-start';
import { readFileSync } from 'node:fs';

function world(asn?: number) {
  let renders = 0;
  const platform = { cf: asn === undefined ? {} : { asn }, context: { waitUntil: () => {} } };
  const event = (path: string) => ({
    url: new URL('http://x' + path),
    request: new Request('http://x' + path),
    cookies: { get: () => undefined },
    platform,
    fetch: async () => new Response('', { status: 404 }),
    isDataRequest: false,
    getClientAddress: () => '198.51.100.' + (renders % 200),
    locals: {} as App.Locals
  });
  const page = async () => { renders++; return new Response('<p>page</p>', { headers: { 'content-type': 'text/html' } }); };
  return { event, page, renders: () => renders };
}
beforeEach(() => resetRateLimits());

describe('r258a', () => {
  it('1: robots.txt is served from the text the limit reads', async () => {
    expect(await (await GET({} as never)).text()).toBe(ROBOTS_TXT);
    // round 295: the limit reads that text less the lines for crawlers alone, and nothing else differs (r295a)
    expect(LIMIT_TXT.split('\n')).toEqual(ROBOTS_TXT.split('\n').filter((l) => !(CRAWLER_ONLY as readonly string[]).includes(l)));
  });
  it('2: the key: kept-out addresses from a listed cloud network only', () => {
    expect(cloudListKey('/browse?r=ALA,ALU&view=map', 45102)).toBe('as45102');
    expect(cloudListKey('/genus/dudleya?sort=az&in=8', 16509)).toBe('as16509');
    expect(cloudListKey('/search?q=aloe', 31898)).toBe('as31898');
    // open addresses, from the same network
    expect(cloudListKey('/browse', 45102)).toBeNull();
    expect(cloudListKey('/genus/dudleya', 45102)).toBeNull();
    expect(cloudListKey('/species/aloe-vera', 45102)).toBeNull();
    // a reader's network, a privacy relay's (Cloudflare's), no network said
    expect(cloudListKey('/browse?r=ALA', 7922)).toBeNull();
    expect(cloudListKey('/browse?r=ALA', 13335)).toBeNull();
    expect(cloudListKey('/browse?r=ALA', undefined)).toBeNull();
    // /api/ keeps its own limits
    expect(cloudListKey('/api/names?q=al', 45102)).toBeNull();
    expect(CLOUD_NETWORKS[13335]).toBeUndefined();
  });
  it('3: a cloud network past thirty a minute of kept-out addresses is answered 429, plainly, kept by nothing; its open pages are not', async () => {
    atWindowStart();
    const w = world(45102);
    let refused = 0;
    let last: Response | null = null;
    for (let i = 0; i < RATE.cloudlist.limit + 3; i++) {
      const r = await handle({ event: w.event(`/browse?r=R${i}&view=map`), resolve: () => w.page() } as never);
      if (r.status === 429) { refused++; last = r; }
    }
    expect(refused).toBe(3);
    expect(w.renders()).toBe(RATE.cloudlist.limit);
    expect(last!.headers.get('cache-control')).toBe('no-store');
    expect(last!.headers.get('retry-after')).toBeTruthy();
    expect(last!.headers.get('x-robots-tag')).toBe('noindex');
    expect(await last!.text()).toMatch(/robots\.txt keeps out/);
    const open = await handle({ event: w.event('/genus/dudleya'), resolve: () => w.page() } as never);
    expect(open.status).toBe(200);
  });
  it('4: a reader\'s network and a privacy relay\'s are never counted', async () => {
    atWindowStart();
    for (const asn of [7922, 13335, undefined]) {
      const w = world(asn);
      for (let i = 0; i < RATE.cloudlist.limit + 20; i++) {
        const r = await handle({ event: w.event(`/browse?r=R${i}`), resolve: () => w.page() } as never);
        expect(r.status).toBe(200);
      }
    }
  });
  it('5: /about/how says the limit as the code holds it (rule 5)', () => {
    const how = (readFileSync('src/routes/about/how/+page.svelte', 'utf8') + '\n' + readFileSync('src/routes/about/privacy/+page.svelte', 'utf8'));
    const li = /<li id="cloud-limit">([^<]*)<\/li>/.exec(how)?.[1] ?? '';
    expect(RATE.cloudlist.windowMs).toBe(600_000);
    expect(li).toContain(`${RATE.cloudlist.limit} per ten minutes, then 429`);
    expect(li).toMatch(/Homes and privacy relays are not/);
  });
});
