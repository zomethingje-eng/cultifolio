/**
 * Round 243 (docs/REVIEW-ROUND-243.md, its gate a; docs/GATE-FAILURES.md): r64f 7 in WebKit, a second sighting (round
 * 242's gate a the first): the first service worker still "installing" 65 s after the page asked for it under the full
 * run's load, its retry 2.4 s. The install waited on each of its two hundred files with no limit, so one request that
 * never answered held it open, and a visitor out of offline use until a later visit. Each file is now let go after
 * `PRECACHE_FILE_MS` and said, as a file that failed always was; the next install asks it again.
 *
 * The worker's install calls it (src/service-worker.ts); r64f 7 drives that install in every engine.
 *
 * On c33ad10: FAILED (no `precacheAll`; the worker's install was `Promise.all` of `cache.add` with no limit).
 *
 * Gate g, a third sighting with the file limit in place: the install still open at 65 s. The whole install now ends at
 * `PRECACHE_ALL_MS` whatever is open, whether an abort ends a request or not, or a cache write returns. On 95417826 the
 * last two tests here FAILED (the install waited on a request deaf to its abort, and on a write that never returned).
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { precacheAll, PRECACHE_FILE_MS, PRECACHE_ALL_MS } from '../../src/lib/core/sw-keep';

afterEach(() => { vi.useRealTimers(); });

const cache = () => {
  const kept = new Map<string, Response>();
  return { kept, put: async (p: string, r: Response) => { kept.set(p, r); } };
};

describe('r243b: the install lets a file go that does not answer in time', () => {
  it('a request that never answers is let go at the limit; the others are kept', async () => {
    vi.useFakeTimers();
    const c = cache();
    const seen: string[] = [];
    const get = (p: string, signal?: AbortSignal) => {
      seen.push(p);
      if (p !== '/stuck.js') return Promise.resolve(new Response('ok'));
      return new Promise<Response>((_, rej) => signal?.addEventListener('abort', () => rej(new Error('aborted'))));
    };
    const done = precacheAll(c, ['/a.js', '/stuck.js', '/b.css'], get);
    let failed: string[] | undefined;
    void done.then((f) => (failed = f));
    await vi.advanceTimersByTimeAsync(PRECACHE_FILE_MS - 1);
    expect(failed).toBeUndefined(); // not before the limit
    await vi.advanceTimersByTimeAsync(1);
    expect(failed).toEqual(['/stuck.js']);
    expect([...c.kept.keys()].sort()).toEqual(['/a.js', '/b.css']);
    expect(seen.sort()).toEqual(['/a.js', '/b.css', '/stuck.js']);
  });

  it('an answer with an error, or a request that fails, is said as failed and not kept', async () => {
    const c = cache();
    const failed = await precacheAll(c, ['/ok', '/500', '/gone'], async (p) => {
      if (p === '/gone') throw new TypeError('network');
      return new Response('x', { status: p === '/500' ? 500 : 200 });
    });
    expect(failed.sort()).toEqual(['/500', '/gone']);
    expect([...c.kept.keys()]).toEqual(['/ok']);
  });

  it('a file that answers late but within the limit is kept: 30 s a file, room for a slow phone', async () => {
    vi.useFakeTimers();
    expect(PRECACHE_FILE_MS).toBe(30_000);
    const c = cache();
    const done = precacheAll(c, ['/slow.js'], (p, signal) => new Promise<Response>((res, rej) => {
      const t = setTimeout(() => res(new Response('late')), 25_000);
      signal?.addEventListener('abort', () => { clearTimeout(t); rej(new Error('aborted')); });
    }));
    await vi.advanceTimersByTimeAsync(25_000);
    expect(await done).toEqual([]);
    expect([...c.kept.keys()]).toEqual(['/slow.js']);
  });

  it('the whole install ends at its limit even when a request ignores its abort; what is open is said as failed', async () => {
    vi.useFakeTimers();
    expect(PRECACHE_ALL_MS).toBe(40_000);
    const c = cache();
    const done = precacheAll(c, ['/a.js', '/deaf.js'], (p) => (p === '/deaf.js' ? new Promise<Response>(() => {}) : Promise.resolve(new Response('ok'))));
    let failed: string[] | undefined;
    void done.then((f) => (failed = f));
    await vi.advanceTimersByTimeAsync(PRECACHE_ALL_MS - 1);
    expect(failed).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    expect(failed).toEqual(['/deaf.js']);
    expect([...c.kept.keys()]).toEqual(['/a.js']);
  });

  it('a cache write that never returns does not hold the install past its limit', async () => {
    vi.useFakeTimers();
    const kept: string[] = [];
    const stuck = { put: async (p: string) => { if (p === '/b.css') return new Promise<void>(() => {}); kept.push(p); } };
    const done = precacheAll(stuck, ['/a.js', '/b.css'], async () => new Response('ok'));
    let failed: string[] | undefined;
    void done.then((f) => (failed = f));
    await vi.advanceTimersByTimeAsync(PRECACHE_ALL_MS);
    expect(failed).toEqual(['/b.css']);
    expect(kept).toEqual(['/a.js']);
  });
});
