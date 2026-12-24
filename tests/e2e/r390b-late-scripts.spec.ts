/**
 * r390b (round 390): as served, a page the server drew names its scripts after its text, whole and before the script that
 * starts it; a page drawn on the device names them in the header, as before. Every script the first names is one the page asks for.
 * On b377e6a1 FAILED: the header named them all, and the head of a page built ahead.
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

const hrefs = (html: string) => [...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map((m) => ({ at: m.index, href: m[1] }));

const BUILT = new Set(['/about', '/changes']);

test('r390b 1: a drawn page names its scripts after its text, before its start', async ({ request, page }) => {
  for (const path of ['/', '/species/copiapoa-cinerea', '/genus/copiapoa', '/about/data', ...BUILT]) {
    const res = await request.get(path);
    const html = await res.text(), links = hrefs(html);
    // A page drawn as it is asked for keeps its faces first in the header; one built ahead (/about, /changes) is a file, with no header of ours.
    if (!BUILT.has(path)) expect(res.headers()['link'], path).toMatch(/^<[^>]+\.woff2>; rel="preload"; as="font"/);
    expect(res.headers()['link'] ?? '', path).not.toContain('modulepreload');
    expect(html.match(/rel="?modulepreload/g), path).toHaveLength(links.length);
    expect(links.length, path).toBeGreaterThan(5);
    expect(new Set(links.map((l) => l.href)).size, path).toBe(links.length);
    expect(links[0].at, path).toBeGreaterThan(html.indexOf('</main>'));
    expect(links.at(-1)!.at, path).toBeLessThan(html.indexOf('node_ids:'));
  }
  const asked = new Set<string>(), failed: string[] = [];
  page.on('request', (r) => asked.add(new URL(r.url()).pathname));
  page.on('response', (r) => { if (r.status() >= 400 && r.url().endsWith('.js')) failed.push(r.url()); });
  const res = await page.goto('/species/copiapoa-cinerea'); await ready(page);
  for (const l of hrefs(await res!.text())) expect(asked, l.href).toContain(l.href);
  expect(failed).toEqual([]);
});

test('r390b 2: a page drawn on the device names them in the header', async ({ request }) => {
  for (const path of ['/plants', '/today']) {
    const res = await request.get(path);
    expect(res.headers()['link'], path).toContain('modulepreload');
    expect(hrefs(await res.text()), path).toEqual([]);
  }
});
