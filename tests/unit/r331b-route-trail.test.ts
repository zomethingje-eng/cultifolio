/**
 * Round 331: the header's trail from the route, which the server draws (src/lib/ui/crumb.svelte.ts).
 * - Every fixed trail's route exists, and its page no longer sets a trail of its own (one place, so the server's and the
 *   started page's trails cannot differ).
 * - Every page that still sets a trail is a held route's (the device's name for its last part) or the species page (session
 *   1's, round 331's record).
 * - A held trail has its first part, an empty last label and the back link's target; a plant's report says "Loss report"
 *   from ?kind=loss; a photo round names its space's place only when it has one.
 */
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { routeCrumb, FIXED_TRAIL_ROUTES } from '../../src/lib/ui/crumb.svelte';

const pageOf = (id: string) => join('src/routes', id, '+page.svelte');
const pages = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? pages(p) : f === '+page.svelte' ? [p] : []; });
const routeOf = (p: string) => '/' + p.replace(/\\/g, '/').replace(/^src\/routes\/?/, '').replace(/\/?\+page\.svelte$/, '');
const u = (s: string) => new URL(s, 'https://cultifolio.test');

describe('r331b: the trail from the route', () => {
  it('each fixed trail is a real route\'s, two parts or more, and its page sets no trail of its own', () => {
    expect(FIXED_TRAIL_ROUTES.length).toBe(21);
    for (const id of FIXED_TRAIL_ROUTES) {
      expect(existsSync(pageOf(id)), id).toBe(true);
      expect(readFileSync(pageOf(id), 'utf8'), id).not.toMatch(/setCrumb/);
      const { parts, held } = routeCrumb(id, {}, u(id));
      expect(parts.length, id).toBeGreaterThanOrEqual(2);
      expect(held, id).toBe(false);
      expect(parts.at(-1)!.label, id).not.toBe('');
      for (const p of parts.slice(0, -1)) expect(p.href, id).toMatch(/^\//);
    }
  });
  it('the pages that still set a trail are the held routes\' and the species page', () => {
    const setting = pages('src/routes').filter((p) => /setCrumb\(/.test(readFileSync(p, 'utf8'))).map(routeOf).sort();
    expect(setting).toEqual(['/places/[id]', '/plants/[acc]', '/plants/[acc]/report', '/plants/round', '/propagation/[id]', '/propagation/[id]/report', '/species/[slug]']);
    for (const id of setting.filter((s) => s !== '/species/[slug]' && s !== '/plants/round')) expect(routeCrumb(id, { acc: 'x', id: 'x' }, u('/')).held, id).toBe(true);
    expect(routeCrumb('/species/[slug]', { slug: 'x' }, u('/')).parts).toEqual([]);
  });
  it('a held trail: the first part, an empty last label, the back link\'s target', () => {
    expect(routeCrumb('/plants/[acc]', { acc: 'a1' }, u('/plants/a1'))).toEqual({ parts: [{ label: 'My plants', href: '/plants' }, { label: '' }], held: true });
    expect(routeCrumb('/propagation/[id]', { id: 's1' }, u('/propagation/s1')).parts[0]).toEqual({ label: 'Propagation', href: '/propagation' });
    expect(routeCrumb('/places/[id]', { id: 'l1' }, u('/places/l1')).parts[0]).toEqual({ label: 'Spaces', href: '/places' });
    const rep = routeCrumb('/plants/[acc]/report', { acc: 'a b' }, u('/plants/a%20b/report'));
    expect(rep.parts.map((p) => p.label)).toEqual(['My plants', '', 'Report']);
    expect(rep.parts[1].href).toBe('/plants/a%20b');
    expect(routeCrumb('/plants/[acc]/report', { acc: 'a' }, u('/plants/a/report?kind=loss')).parts[2].label).toBe('Loss report');
    expect(routeCrumb('/propagation/[id]/report', { id: 's' }, u('/propagation/s/report?kind=loss')).parts.map((p) => p.label)).toEqual(['Propagation', '', 'Loss report']);
  });
  it('a photo round is held only with a space', () => {
    expect(routeCrumb('/plants/round', {}, u('/plants/round'))).toEqual({ parts: [{ label: 'My plants', href: '/plants' }, { label: 'Photo round' }], held: false });
    const r = routeCrumb('/plants/round', {}, u('/plants/round?space=s%201'));
    expect(r.held).toBe(true);
    expect(r.parts.map((p) => p.href ?? null)).toEqual(['/plants', '/places/s%201', null]);
  });
  it('a fixed or untrailed route never reads the query, which a prerendered page may not (the build refused /about once)', () => {
    const guarded = (path: string) => { const url = u(path); Object.defineProperty(url, 'searchParams', { get() { throw new Error('the query read on ' + path); } }); return url; };
    for (const id of [...FIXED_TRAIL_ROUTES, '/about', '/', '/settings']) expect(() => routeCrumb(id, {}, guarded(id)), id).not.toThrow();
  });
  it('any other route has no trail here', () => {
    for (const id of ['/', '/plants', '/about', '/settings', '/family/[slug]', null]) expect(routeCrumb(id, {}, u('/'))).toEqual({ parts: [], held: false });
  });
});
