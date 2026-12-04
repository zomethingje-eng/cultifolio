/**
 * Rounds 151 to 153 (the search hand-off's 45 to 47; docs/REVIEW-ROUND-151.md):
 *
 * - 151: a sitemap address carries its own day or none, never the build day; an entrance page the newest day of the
 *   species it lists (a region its natives', a genus its own, a family its own); the indexes the newest of all.
 * - 152: the home page names the site (one WebSite block, name and address only), in the branch the bare front page draws.
 * - 153: IndexNow sends only sitemap addresses changed after the last day sent (every one on the first run), never
 *   /api/ or a reader's own page, in batches of 10,000; a refusal leaves the day where it was and fails nothing; the
 *   key file serves the key.
 *
 * On 3ca5a0f: FAILED (the build day on every address; no entranceDays, no WebSite block, no IndexNow).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { sitemapPart } from '$lib/server/sitemap';
import { browseTableOf } from '$lib/browse/table';
import { prepared } from '$lib/browse/engine';
import { entranceUrls, entranceDays } from '$lib/browse/load.server';
import { toSend, announce, BATCH } from '../../scripts/indexnow.mjs';

const D = (iso: string) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);

describe('r151: a date that means something', () => {
  it('an address with a day carries it; one without carries none, whatever the build day', () => {
    const xml = sitemapPart(['/species/a', '/species/b'], [D('2026-11-02'), null], '2026-12-01');
    expect(xml).toContain('<loc>https://cultifolio.com/species/a</loc><lastmod>2026-11-02</lastmod>');
    expect(xml).toContain('<url><loc>https://cultifolio.com/species/b</loc></url>');
    expect(xml).not.toContain('2026-12-01');
  });
  it('an entrance page carries the newest day of the species it lists, in entranceUrls\' order', () => {
    const t = browseTableOf([
      { key: 'k1', slug: 'aloe-a', name: 'Aloe a', family: 'Asphodelaceae', origin: ['Cape Provinces'], climate: 'ok', changed: D('2026-11-02') },
      { key: 'k2', slug: 'aloe-b', name: 'Aloe b', family: 'Asphodelaceae', origin: ['Cape Provinces'], climate: 'ok', changed: D('2026-11-20') },
      { key: 'k3', slug: 'yucca-c', name: 'Yucca c', family: 'Asparagaceae', origin: ['Texas'], climate: 'ok', changed: D('2026-10-05') },
      { key: 'k4', slug: 'yucca-d', name: 'Yucca d', family: 'Asparagaceae', origin: ['Texas'], climate: 'ok' }
    ] as never);
    const p = prepared(t);
    const urls = entranceUrls(p), days = entranceDays(p);
    expect(days).toHaveLength(urls.length);
    const at = (u: string) => days[urls.indexOf(u)];
    expect(at('/browse')).toBe(D('2026-11-20'));
    expect(at('/genus/aloe')).toBe(D('2026-11-20'));
    expect(at('/genus/yucca')).toBe(D('2026-10-05')); // a species without a day leaves the newest of the rest
    expect(at('/family/asparagaceae')).toBe(D('2026-10-05'));
    const cape = urls.find((u) => u.startsWith('/region/') && u.includes('cape'));
    if (cape) expect(at(cape)).toBe(D('2026-11-20'));
  });
});

describe('r152: the home page names the site', () => {
  it('one WebSite block, its name and address only, beside the home page\'s own canonical', () => {
    const page = readFileSync('src/routes/+page.svelte', 'utf8');
    const blocks = page.match(/'@type': 'WebSite'/g) ?? [];
    expect(blocks).toHaveLength(1);
    const i = page.indexOf("'@type': 'WebSite'"), canon = page.lastIndexOf('<link rel="canonical" href="https://cultifolio.com/" />', i);
    expect(canon).toBeGreaterThan(0); // in the branch whose canonical is the home page, not an opened row's
    expect(page.slice(i, page.indexOf('}', i))).toBe("'@type': 'WebSite', name: 'Cultifolio', url: 'https://cultifolio.com/' ");
    expect(readFileSync('src/routes/species/[slug]/+page.svelte', 'utf8')).not.toContain("'WebSite'");
  });
});

describe('r153: IndexNow', () => {
  const entries = [
    { url: '/species/a', day: 100 }, { url: '/species/b', day: 101 }, { url: '/species/c', day: null },
    { url: '/api/dossier/k1', day: 101 }, { url: '/plants/x', day: 101 }, { url: '/guides/copiapoa', day: 102 }
  ];
  it('the addresses changed after the last day sent, and every one once on the first run; never /api/ or a reader\'s own', () => {
    expect(toSend(entries, 100)).toEqual(['https://cultifolio.com/species/b', 'https://cultifolio.com/guides/copiapoa']);
    expect(toSend(entries, null)).toEqual(['https://cultifolio.com/species/a', 'https://cultifolio.com/species/b', 'https://cultifolio.com/species/c', 'https://cultifolio.com/guides/copiapoa']);
  });
  function corpus(n: number) {
    const root = mkdtempSync(join(tmpdir(), 'r153-'));
    mkdirSync(join(root, 'static/s/v3/p'), { recursive: true });
    mkdirSync(join(root, 'src/lib'), { recursive: true });
    writeFileSync(join(root, 'src/lib/indexnow.json'), JSON.stringify({ key: 'abcdef0123456789' }));
    writeFileSync(join(root, 'static/s/v3/manifest.json'), JSON.stringify({ files: { 'sitemap/1.json': 'h1' } }));
    writeFileSync(join(root, 'static/s/v3/p/h1.json'), JSON.stringify({ urls: Array.from({ length: n }, (_, i) => `/species/s${i}`), days: Array.from({ length: n }, () => 200) }));
    return root;
  }
  it('in batches of 10,000, each logged; the day moved once all were received', async () => {
    const root = corpus(BATCH + 5);
    const posts: Array<{ urlList: string[]; key: string; host: string }> = [];
    const lines: string[] = [];
    const r = await announce({ root, today: 300, log: (s: string) => { lines.push(s); return true; }, fetchFn: (async (_u: string, o: { body: string }) => { posts.push(JSON.parse(o.body)); return { status: 200 }; }) as never });
    expect(posts.map((p) => p.urlList.length)).toEqual([BATCH, 5]);
    expect(posts[0]).toMatchObject({ host: 'cultifolio.com', key: 'abcdef0123456789' });
    expect(r.sent).toBe(BATCH + 5);
    expect(JSON.parse(readFileSync(join(root, 'bulk/indexnow/state.json'), 'utf8')).lastDay).toBe(300);
    expect(lines.join('')).toMatch(/batch 1: 10000 addresses: answered 200/);
  });
  it('a refusal or no answer leaves the day where it was, logged, and fails nothing', async () => {
    const root = corpus(3);
    const lines: string[] = [];
    const r = await announce({ root, today: 300, log: (s: string) => { lines.push(s); return true; }, fetchFn: (async () => ({ status: 429 })) as never });
    expect(r.stopped).toBe(429);
    expect(existsSync(join(root, 'bulk/indexnow/state.json'))).toBe(false);
    expect(lines.join('')).toMatch(/answered 429[\s\S]*not answered as received/);
    const r2 = await announce({ root, today: 300, log: () => true, fetchFn: (async () => { throw new Error('offline'); }) as never });
    expect(r2.stopped).toMatch(/offline/);
  });
  it('the key is one IndexNow takes, and the daily plan announces after its live check', () => {
    const { key } = JSON.parse(readFileSync('src/lib/indexnow.json', 'utf8')) as { key: string };
    expect(key).toMatch(/^[a-zA-Z0-9-]{8,128}$/);
    // That the file at /<key>.txt answers with it is the browser test's (r151b 2), read from the running Worker.
    const plan = readFileSync('scripts/corpus-plan-daily.txt', 'utf8').split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#'));
    expect(plan.slice(-3)).toEqual(['live-check', 'announce', 'prune']); // the bucket's prune after it (4 December 2026)
  });
});
