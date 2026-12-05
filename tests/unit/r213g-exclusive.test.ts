/**
 * Round 213: the browser suite's lock (tests/e2e/helpers/exclusive.ts), by which each engine's run of a file that walks a
 * shared species through exact states takes its turn on the one test server (r141b, 5 December).
 *
 * Proves: of two takers the second waits until the first releases; a release frees the lock; a lock older than its stale
 * time is broken, and the breaking is logged with whose it was; a release never removes another's lock; a taker that waits
 * past its time fails, naming the lock.
 *
 * On 8ebe979: FAILED (no such module).
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { mkdtemp, writeFile, utimes, readFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { exclusive } from '../e2e/helpers/exclusive';

let dir: string;
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'r213g-')); });
const opts = (owner: string, more: Partial<Parameters<typeof exclusive>[1]> = {}) => ({ dir, owner, waitMs: 5000, staleMs: 60_000, pollMs: 20, ...more });

describe('r213g exclusive', () => {
  it('the second taker waits until the first releases; the release frees it', async () => {
    const order: string[] = [];
    const a = await exclusive('species-x', opts('chromium'));
    order.push('a took');
    const b = exclusive('species-x', opts('webkit')).then((h) => { order.push('b took'); return h; });
    await new Promise((done) => setTimeout(done, 200));
    expect(order).toEqual(['a took']); // b is still waiting
    order.push('a released');
    await a.release();
    const hb = await b;
    expect(order).toEqual(['a took', 'a released', 'b took']);
    await hb.release();
    expect(await readdir(dir)).toEqual([]); // freed: no lock left
  });

  it('a lock past its stale time is broken, and said with whose it was', async () => {
    const path = join(dir, 'species-y.lock');
    await writeFile(path, JSON.stringify({ token: 'old', owner: 'firefox (died)', at: '2026-12-05T00:00:00.000Z' }));
    const past = (Date.now() - 120_000) / 1000;
    await utimes(path, past, past);
    const said: string[] = [];
    const h = await exclusive('species-y', opts('phone', { staleMs: 60_000, log: (l) => said.push(l) }));
    expect(said).toHaveLength(1);
    expect(said[0]).toMatch(/the lock species-y was 1[12]\d s old, past 60 s, and was broken for phone; it was .*firefox \(died\)/);
    expect(await readFile(path, 'utf8')).toContain('"owner":"phone"');
    await h.release();
  });

  it('a fresh lock is not broken, and a waiter past its time fails naming the lock', async () => {
    const h = await exclusive('species-z', opts('chromium'));
    const said: string[] = [];
    await expect(exclusive('species-z', opts('webkit', { waitMs: 150, log: (l) => said.push(l) }))).rejects.toThrow('webkit waited 0 s for the lock species-z and did not get it');
    expect(said).toEqual([]);
    await h.release();
  });

  it('a release never removes another\'s lock', async () => {
    const a = await exclusive('species-w', opts('chromium'));
    // a's lock broken as stale and taken by another: a's late release leaves the other's in place.
    const path = join(dir, 'species-w.lock');
    const past = (Date.now() - 120_000) / 1000;
    await utimes(path, past, past);
    const b = await exclusive('species-w', opts('webkit', { log: () => undefined }));
    await a.release();
    expect(await readFile(path, 'utf8')).toContain('"owner":"webkit"');
    await b.release();
    expect(await readdir(dir)).toEqual([]);
  });
});
