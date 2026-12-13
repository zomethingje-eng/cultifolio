/**
 * Round 258: robots.txt's rules in one place, and the limit on the addresses it keeps out when they are asked from a
 * cloud provider's network.
 *
 * On 12 December 2026 a sample of the live requests found 56% from one scraper on Alibaba Cloud's network (AS45102):
 * 112 addresses, one Chrome user agent, walking the filtered views robots.txt keeps out (`/browse?r=…&view=map`,
 * `/genus/<g>?sort=…`). Each such address is new, so no held copy answers it: a full render and its R2 reads, and most of
 * the month's bill. A limit per address cannot stop it (two requests an address in two minutes), and one tight enough
 * would stop a reader. So the limit is per network, and only where three things hold at once: the address is one
 * robots.txt keeps out, the request comes from a listed cloud provider's network (where no reader browses from), and no
 * held copy answered it. A reader at home, on a phone or behind a privacy relay meets none of it, and a search engine
 * that keeps to robots.txt never asks such an address. Cloudflare's, Akamai's and Fastly's networks are not listed:
 * iCloud Private Relay and similar services send readers from them.
 */

/** The file, as served at /robots.txt. */
export const ROBOTS_TXT =
  'User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /browse/csv\nDisallow: /browse?\nDisallow: /region/*?\nDisallow: /genus/*?\nDisallow: /family/*?\nDisallow: /group/*?\nDisallow: /search?\nSitemap: https://cultifolio.com/sitemap.xml\n';

/** RFC 9309, section 2.2.2: the most specific (longest) matching rule decides; on a tie Allow wins; none matching allows. */
export function allowed(txt: string, address: string): boolean {
  const rules: { allow: boolean; pat: string }[] = [];
  for (const line of txt.split('\n')) {
    const m = /^(Allow|Disallow):\s*(\S*)\s*$/i.exec(line.trim());
    if (m && m[2]) rules.push({ allow: m[1].toLowerCase() === 'allow', pat: m[2] });
  }
  let best: { allow: boolean; len: number } | null = null;
  for (const r of rules) {
    const end = r.pat.endsWith('$');
    const body = (end ? r.pat.slice(0, -1) : r.pat).split('*').map((x) => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*');
    if (!new RegExp('^' + body + (end ? '$' : '')).test(address)) continue;
    if (!best || r.pat.length > best.len || (r.pat.length === best.len && r.allow)) best = { allow: r.allow, len: r.pat.length };
  }
  return best ? best.allow : true;
}

/**
 * Cloud providers' networks, by autonomous system number: servers, not homes or phones. Meta's is listed for its
 * crawler (meta-externalagent), which asked kept-out addresses in the sample; its link previews of a shared address are
 * a few a minute and stay under the limit.
 */
export const CLOUD_NETWORKS: Record<number, string> = {
  45102: 'Alibaba Cloud',
  37963: 'Alibaba Cloud (China)',
  132203: 'Tencent Cloud',
  45090: 'Tencent Cloud (China)',
  136907: 'Huawei Cloud',
  16509: 'Amazon',
  14618: 'Amazon',
  31898: 'Oracle Cloud',
  8075: 'Microsoft',
  396982: 'Google Cloud',
  14061: 'DigitalOcean',
  16276: 'OVH',
  24940: 'Hetzner',
  63949: 'Akamai Connected Cloud (Linode)',
  20473: 'Vultr',
  32934: 'Meta'
};

/** Counted in the `cloudlist` bucket ($lib/server/sync's RATE): 300 in ten minutes for a whole network, thirty a minute. */
/** The network a kept-out address asked from a cloud provider is counted under, or null when the limit does not apply. */
export function cloudListKey(pathAndQuery: string, asn: unknown): string | null {
  if (typeof asn !== 'number' || !CLOUD_NETWORKS[asn]) return null;
  // /api/ has its own limits per route; the limit here is on rendered pages.
  if (pathAndQuery.startsWith('/api/')) return null;
  return allowed(ROBOTS_TXT, pathAndQuery) ? null : `as${asn}`;
}

/** The answer once a network is over: said plainly, kept by nothing, and not for indexing. */
export function cloudListRefusal(retryAfter: number): Response {
  return new Response('Too many requests from this network for addresses robots.txt keeps out (https://cultifolio.com/robots.txt). The pages themselves are open: each species, genus, family and region at its own address, and the sitemap names them all.\n', {
    status: 429,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'retry-after': String(retryAfter), 'x-robots-tag': 'noindex' }
  });
}
