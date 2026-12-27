/**
 * Round 426: a script that is missing for a moment no longer leaves My plants empty for a year.
 *
 * On ba8b8312: the server answered a missing build file with the year's keeping its header rule gives every build file; the
 * service worker asked for a file through the browser's cache only, and was given the kept "not found" at every install.
 * That every build is wrapped in it is the build's own check (scripts/attach-do.mjs stops it).
 * Every test here FAILED there (the modules it imports did not exist). The page's own second try is a browser's:
 * tests/e2e/r426a-missing-script.spec.ts.
 */
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { keptError, neverKeepMissing } from '../../src/lib/server/missing';
import { askPastCache, precacheAll } from '../../src/lib/core/sw-keep';

const YEAR = 'public, immutable, max-age=31536000';
const answer = (status: number, cache: string | null) => new Response(status === 204 ? null : 'x', { status, headers: { 'x-kept': 'yes', ...(cache ? { 'cache-control': cache } : {}) } });

describe('1. the server', () => {
  it('a missing file is never answered with a year; a file that is there still is', async () => {
    const gone = await neverKeepMissing({ fetch: async () => answer(404, YEAR) }).fetch();
    expect([gone.status, gone.headers.get('cache-control'), gone.headers.get('x-kept')]).toEqual([404, 'no-store', 'yes']);
    const there = await neverKeepMissing({ fetch: async () => answer(200, YEAR) }).fetch();
    expect([there.status, there.headers.get('cache-control')]).toEqual([200, YEAR]);
  });
  it("an error page's own short keeping, or none, is left as it is", () => {
    expect(keptError(answer(404, 'public, max-age=60'))).toBe(false);
    expect(keptError(answer(404, null))).toBe(false);
    expect(keptError(answer(500, YEAR))).toBe(true);
  });
  it('what the worker is given is passed on whole, and its other parts are kept', async () => {
    const fetch = vi.fn(async (_r: string, _e: object, _c: object) => answer(200, null));
    const w = neverKeepMissing({ fetch, scheduled: 1 });
    await w.fetch('r', { a: 1 }, { b: 2 });
    expect(fetch).toHaveBeenCalledWith('r', { a: 1 }, { b: 2 });
    expect(w.scheduled).toBe(1);
  });
});

describe('1b. the placeholder', () => {
  // On ba8b8312 the rule read `+#shell`, "the element next to the page's box", with its own <style> between the two: it
  // matched nothing, so "Opening your plants…" was never shown and a page waiting for its scripts was blank.
  it('its rule reaches it past the style that stands between', () => {
    const html = readFileSync('src/app.html', 'utf8');
    expect(html).toContain('body>div:first-child:not(:has(>:not(script)))~#shell{display:block}');
    expect(html).toMatch(/%sveltekit\.body%<\/div>\s*<style>/);
    // Round 428: in the system's letters. In the site's, the placeholder asked for the web face before the page did, and in Firefox
    // the next page's bar was first set in the stand-in face and moved 2 px (r331a 1).
    expect(html).toContain('<div id="shell" style="font-family: system-ui, sans-serif;');
  });
});

describe('2. the service worker', () => {
  it('asks again past the cache where the answer is "not found", and once only', async () => {
    const asked: Array<RequestInit | undefined> = [];
    const r = await askPastCache(async (init) => { asked.push(init); return answer(init ? 200 : 404, YEAR); });
    expect([r.status, asked]).toEqual([200, [undefined, { cache: 'reload' }]]);
    let n = 0;
    expect((await askPastCache(async () => { n++; return answer(404, null); })).status).toBe(404);
    expect(n).toBe(2);
  });
  it('asks once where the file is there, or the server fails', async () => {
    for (const s of [200, 503]) { let n = 0; await askPastCache(async () => { n++; return answer(s, null); }); expect(n).toBe(1); }
  });
  it('an install after a kept "not found" has the file', async () => {
    const kept: string[] = [];
    const failed = await precacheAll({ put: async (p) => { kept.push(p); } }, ['/_app/immutable/a.js'], (_p, signal) => askPastCache(async (init) => answer({ signal, ...init }.cache === 'reload' ? 200 : 404, YEAR)));
    expect([kept, failed]).toEqual([['/_app/immutable/a.js'], []]);
  });
  it('the worker asks so for its own files, an older build’s, the maps and the pages carried over', () => {
    const sw = readFileSync('src/service-worker.ts', 'utf8');
    expect(sw.match(/askPastCache\(\(init\)/g)).toHaveLength(5);
  });
});
