/**
 * Round 254 (the owner, 11 December 2026): robots.txt kept crawlers out of the filtered views of /browse, /region, /genus
 * and /family (round 169), but not of /group, added in round 202 with the same filter and page links on its own path
 * (/group/carnivorous-plants: `?in=1` to `?in=9`, `?at=48`, read live the same day), nor of /search, whose results pages
 * link each to the next (`?q=aloe&at=30`). This test finds every list route that draws query links on its own path, and
 * fails on one that robots.txt does not keep out or whose page does not say "noindex, nofollow", so the next such route
 * cannot be missed the way /group was.
 *
 * A route draws query links on its own path when its server load builds the browse engine's view (`browseView`, whose
 * filters, sorts and pages link back to the route) or when its page writes a link to its own address with a query. Each
 * is checked with an address of its own plus a query, read by RFC 9309's rules (r169d's matcher).
 *
 * Left open, with the reason: the front page, whose `?by=…&open=…` addresses are one a family or genus with no filter
 * links onward (round 169), and `?view=mine` the visitor's own collection, drawn on the device; and /genus, whose
 * `?from=B` addresses are the 26 letters of the A to Z of genera, each its own canonical page. A route's own segment in a
 * link is read only as a template (`/group/{slug}?`), so /plants/new?species= is not /plants/<id>'s own query.
 *
 * On 932c88e5: FAILED (/group/x?in=1 and /search?q=x&at=30 allowed; /search said "noindex, follow").
 */
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { GET } from '../../src/routes/robots.txt/+server';
import { allowed } from './helpers/robots-match';

const ROUTES = 'src/routes';
const OPEN: Record<string, string> = {
  '/': 'one address a family or genus, no filter links onward; ?view=mine is drawn on the device',
  '/genus': 'the A to Z of genera: 26 letters, each its own canonical page meant to be found, no filter links onward',
};

/** Every page route under src/routes: its path, with `[param]` as `*`, and its folder. */
function pageRoutes(dir = ROUTES, at = ''): Array<{ path: string; dir: string }> {
  const out: Array<{ path: string; dir: string }> = [];
  if (existsSync(join(dir, '+page.svelte'))) out.push({ path: at || '/', dir });
  for (const f of readdirSync(dir)) {
    const d = join(dir, f);
    if (!statSync(d).isDirectory()) continue;
    const seg = /^\(.*\)$/.test(f) ? '' : /^\[.*\]$/.test(f) ? '/*' : `/${f}`;
    out.push(...pageRoutes(d, at + seg));
  }
  return out;
}

/** Whether a page's markup links to its own path with a query: `href="/search?…"`, `href="/group/{slug}?…"`, `href="/?…"`. */
export function linksOwnQuery(svelte: string, path: string): boolean {
  const own = path === '/' ? '/' : path.split('/').map((s) => (s === '*' ? String.raw`\{[^}]+\}` : s.replace(/[.+^$()|[\]\\]/g, '\\$&'))).join('/');
  return new RegExp(String.raw`href=(?:"|\{\`)${own}\?`).test(svelte);
}

/** The list routes that draw query links on their own path. */
function listRoutes(): Array<{ path: string; dir: string; why: string }> {
  return pageRoutes().flatMap((r) => {
    const server = join(r.dir, '+page.server.ts');
    if (existsSync(server) && /\bbrowseView\(/.test(readFileSync(server, 'utf8'))) return [{ ...r, why: 'the browse engine\'s view' }];
    if (linksOwnQuery(readFileSync(join(r.dir, '+page.svelte'), 'utf8'), r.path)) return [{ ...r, why: 'links to its own path with a query' }];
    return [];
  });
}

const robots = async () => (await (GET as unknown as () => Promise<Response>)()).text();
const sample = (path: string) => `${path.replace(/\*/g, 'x')}?in=1&at=30`;

describe('r254b: every list route with query links on its own path is kept from crawlers', () => {
  it('the finder, on samples and on the routes known today', () => {
    expect(linksOwnQuery('<a href="/search?q={q}&at={n}">', '/search')).toBe(true);
    expect(linksOwnQuery('<a href="/group/{g.slug}?in=2">', '/group/*')).toBe(true);
    expect(linksOwnQuery('<a href={`/search?q=${q}`}>', '/search')).toBe(true);
    expect(linksOwnQuery('<a href="/species/{s}">', '/search')).toBe(false);
    expect(linksOwnQuery('<a href="/browse?g=x">', '/search')).toBe(false);
    expect(linksOwnQuery('<a href="/?by=origin&open={id}">', '/')).toBe(true);
    expect(linksOwnQuery('<a href="/plants/new?species={q}">', '/plants/*')).toBe(false); // another route, not the plant's own
    const found = listRoutes().map((r) => r.path).sort();
    for (const p of ['/', '/genus', '/browse', '/family/*', '/genus/*', '/group/*', '/region/*', '/search']) expect(found).toContain(p);
  });

  it('robots.txt keeps each one\'s queries out, and leaves its own address open', async () => {
    const t = await robots();
    const lists = listRoutes().filter((r) => !(r.path in OPEN));
    expect(lists.filter((r) => allowed(t, sample(r.path))).map((r) => `${r.path} (${r.why}): ${sample(r.path)} is allowed`)).toEqual([]);
    expect(lists.filter((r) => !allowed(t, r.path.replace(/\*/g, 'x'))).map((r) => r.path)).toEqual([]);
  });

  it('each one says "noindex, nofollow" on a view with a query, as round 169 asked of the first four', () => {
    const lists = listRoutes().filter((r) => !(r.path in OPEN));
    expect(lists.filter((r) => !readFileSync(join(r.dir, '+page.svelte'), 'utf8').includes('content="noindex, nofollow"')).map((r) => r.path)).toEqual([]);
  });

  it('the routes left open are still list routes, each with its reason (an entry for a route gone is removed)', () => {
    const found = new Set(listRoutes().map((r) => r.path));
    for (const [p, why] of Object.entries(OPEN)) { expect(found.has(p), p).toBe(true); expect(why.length).toBeGreaterThan(20); }
  });
});
