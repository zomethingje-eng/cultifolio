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

/** The rules for every crawler that the cloud networks' limit also reads: each keeps out an address no reader needs. */
const EVERYONE =
  'User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /browse/csv\nDisallow: /browse?\nDisallow: /region/*?\nDisallow: /genus/*?\nDisallow: /family/*?\nDisallow: /group/*?\nDisallow: /search?\n';

/**
 * Round 295 (17 December 2026): rules for crawlers alone, in the first group of the file as served, and never read by
 * the cloud networks' limit (`cloudListKey`) or the check in front of the site (`edgeChecked`, `EDGE_CHECK_EXPRESSION`).
 *
 * Search Console's export of that day listed 6,932 pages "Excluded by noindex"; its first 1,000 were all the forms for
 * adding a plant or a batch from a species page (`/plants/new?species=…&key=…`, `/propagation/new?species=…`), crawled
 * from 27 October to 15 December. Every species page links to them, two addresses a species, about 145,000 in all; each
 * answers 200 with `X-Robots-Tag: noindex` (the page hook's PRIVATE), so a crawler had to fetch each to learn it was not
 * wanted, while 50,809 real pages waited at "Discovered - currently not indexed". The bare forms stay open, as /browse
 * does.
 *
 * They are kept apart because a grower adds a plant from these very addresses, and some do so through a VPN on one of
 * CLOUD_NETWORKS: under the limit's rules they would be counted with every scraper on that network. The owner's
 * condition: a reader is never affected. So the limit reads `LIMIT_TXT`, the file less these lines.
 *
 * Round 451: a region's plants in flower by month (`/flowering/<region>?month=april`), twelve views of one page. A reader
 * presses the months, so the line is here and not above: the limit and the check in front of the site do not read it.
 */
export const CRAWLER_ONLY = ['Disallow: /plants/new?', 'Disallow: /propagation/new?', 'Disallow: /flowering/*?'] as const;

/** The file's last groups: one crawler kept out of everything, and the sitemap. */
const REST =
  '\n' +
  // Round 285 (the owner's decision of 16 December 2026, D25): Semrush's crawler, which reads pages for its customers'
  // marketing reports and sends no reader, is kept out of everything. It keeps to robots.txt. Search engines and link
  // previews are under the group above.
  'User-agent: SemrushBot\nDisallow: /\n\n' +
  'Sitemap: https://cultifolio.com/sitemap.xml\n';

/** The file, as served at /robots.txt: every crawler's rules, the crawler-only lines in the same group, then the rest. */
export const ROBOTS_TXT = EVERYONE + CRAWLER_ONLY.map((l) => l + '\n').join('') + REST;

/** What the cloud networks' limit reads: the file as served, less the crawler-only lines (round 295). */
export const LIMIT_TXT = EVERYONE + REST;

/** RFC 9309, section 2.2.2: the most specific (longest) matching rule decides; on a tie Allow wins; none matching allows. */
export function allowed(txt: string, address: string): boolean {
  const rules: { allow: boolean; pat: string }[] = [];
  // Only the rules of the group for every crawler (`User-agent: *`) are read: a group that names one crawler (round 285)
  // says nothing of anyone else. Rules before any User-agent line are read as that group's, as the file was before.
  let everyone = true;
  let inAgents = false;
  for (const line of txt.split('\n')) {
    const ua = /^User-agent:\s*(\S+)\s*$/i.exec(line.trim());
    if (ua) { everyone = inAgents ? everyone || ua[1] === '*' : ua[1] === '*'; inAgents = true; continue; }
    inAgents = false;
    const m = /^(Allow|Disallow):\s*(\S*)\s*$/i.exec(line.trim());
    if (m && m[2] && everyone) rules.push({ allow: m[1].toLowerCase() === 'allow', pat: m[2] });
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
  // LIMIT_TXT, not ROBOTS_TXT: a grower adding a plant from a species page through a VPN is never counted (round 295).
  return allowed(LIMIT_TXT, pathAndQuery) ? null : `as${asn}`;
}

/** The answer once a network is over: said plainly, kept by nothing, and not for indexing. */
export function cloudListRefusal(retryAfter: number): Response {
  return new Response('Too many requests from this network for addresses robots.txt keeps out (https://cultifolio.com/robots.txt). The pages themselves are open: each species, genus, family and region at its own address, and the sitemap names them all.\n', {
    status: 429,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'retry-after': String(retryAfter), 'x-robots-tag': 'noindex' }
  });
}

/**
 * Round 285 (D25, 16 December 2026): the check Cloudflare makes in front of this site, as its rule is written there.
 *
 * Three samples of the live requests on 16 December found one scraper taking six tenths of the Worker's CPU time: real
 * browsers driven through home connections (198 networks in 59 countries in five minutes), each asking a filtered view
 * as a page of its own, sending every header a browser sends. The limit above does not see it (no cloud network), and
 * nothing in a request tells it from a reader. So a page load of a filtered view is given Cloudflare's managed
 * challenge: a WAF custom rule in the zone, made by the owner, not code in this Worker. This holds the rule's own words
 * so that /about/privacy and the tests read them from one place: the paths are the list routes robots.txt keeps out
 * with a query, less /search (a reader's first search is a page load) and less a move inside the app (a data request).
 */
export const EDGE_CHECK = {
  /** The whole path. */
  exact: ['/browse'],
  /** A path under one of these. */
  under: ['/genus/', '/family/', '/region/', '/group/'],
  /** Never: a move inside the app asks the page's data at this address, and a script cannot answer a challenge. */
  notEnding: '/__data.json',
  /** The cookie Cloudflare sets in a browser that has passed. */
  cookie: 'cf_clearance'
} as const;

/** The rule's expression, in Cloudflare's rules language, as it is entered in the zone (action: Managed Challenge). */
export const EDGE_CHECK_EXPRESSION =
  '(http.request.uri.query ne "" and (' +
  [...EDGE_CHECK.exact.map((p) => `http.request.uri.path eq "${p}"`), ...EDGE_CHECK.under.map((p) => `starts_with(http.request.uri.path, "${p}")`)].join(' or ') +
  `) and not ends_with(http.request.uri.path, "${EDGE_CHECK.notEnding}") and not cf.client.bot)`;

/** Whether the rule above asks its check of this address (a verified crawler aside): the same test, for this site's tests. */
export function edgeChecked(pathAndQuery: string): boolean {
  const q = pathAndQuery.indexOf('?');
  if (q < 0 || q === pathAndQuery.length - 1) return false;
  const path = pathAndQuery.slice(0, q);
  if (path.endsWith(EDGE_CHECK.notEnding)) return false;
  return EDGE_CHECK.exact.some((p) => path === p) || EDGE_CHECK.under.some((p) => path.startsWith(p));
}
