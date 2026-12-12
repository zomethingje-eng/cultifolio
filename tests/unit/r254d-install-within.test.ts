/**
 * Round 254: the service worker's whole install ends within INSTALL_MS, the cache's opening included. r64f 7's fourth
 * sighting (round 254's gate a, desktop WebKit): the first worker still "installing" at 65 s, its page's requests all
 * answered within 1.5 s. Round 243's limit (PRECACHE_ALL_MS) began only once `caches.open` had answered, so a cache store
 * slow to open held the install before the limit started.
 *
 * On 170ee7bd: FAILED (no `within`; the install's waitUntil was `caches.open(...).then(...)` with no limit around it).
 */
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { within, INSTALL_MS, PRECACHE_ALL_MS } from '../../src/lib/core/sw-keep';

describe('r254d: the install within its limit, the cache opening included', () => {
  it('a work that never settles ends at the limit, and says so', async () => {
    vi.useFakeTimers();
    try {
      const late = vi.fn();
      const done = within(new Promise(() => {}), INSTALL_MS, late);
      await vi.advanceTimersByTimeAsync(INSTALL_MS - 1);
      expect(late).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);
      await done;
      expect(late).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });
  it('a work that ends, or fails, ends it at once and is not called late', async () => {
    const late = vi.fn();
    await within(Promise.resolve(), 50, late);
    await within(Promise.reject(new Error('no cache')), 50, late);
    expect(late).not.toHaveBeenCalled();
  });
  it('the limit is past the files\' own, so a slow install keeps what it fetched', () => {
    expect(INSTALL_MS).toBeGreaterThan(PRECACHE_ALL_MS);
  });
  it('the worker\'s install opens its cache inside the limit', () => {
    const sw = readFileSync('src/service-worker.ts', 'utf8');
    const install = sw.slice(sw.indexOf("addEventListener('install'"), sw.indexOf("addEventListener('message'"));
    expect(install).toMatch(/e\.waitUntil\(\s*within\(\s*caches\.open\(CACHE\)/);
  });
});
