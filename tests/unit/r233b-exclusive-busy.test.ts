/**
 * Round 233 (docs/REVIEW-ROUND-233.md): the browser suite's lock (tests/e2e/helpers/exclusive.ts) reads EPERM and EBUSY on
 * creating its file as "still being deleted", as Windows answers while the last holder's copy is going, and looks again,
 * for a bounded time. r213g 1 failed so in round 231's first whole unit run (7 December): "EPERM: operation not permitted,
 * open '…\species-x.lock'".
 *
 * Proves, with an open that answers as Windows did and then as the file system does:
 * 1. EPERM once, then the create: the lock is taken, and released as any other.
 * 2. EBUSY twice, then the create: the same.
 * 3. EPERM that never ends: the taker fails within its bound (`busyMs`), naming the code and the lock.
 * 4. Any other error (EACCES) is thrown at once, as before.
 *
 * On a7b0df7 (its exclusive.ts with these tests): 4 of 4 FAILED. That helper takes no stand-in open, so 1 and 2 found it
 * never called ("expected +0 to be 2", "… to be 3") and 3 and 4 found the lock taken instead of a failure. Its code threw
 * on any code but EEXIST, so the first EPERM or EBUSY failed the taker, as r213g 1 did in the whole run.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { mkdtemp, open, readdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { exclusive } from '../e2e/helpers/exclusive';

let dir: string;
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'r233b-')); });

/** An open that answers `code` for its first `times` calls, then opens as node does; counts its calls. */
function answering(code: string, times: number) {
  const calls = { n: 0 };
  const openFile = (async (path: string, flags: string) => {
    calls.n++;
    if (calls.n <= times) throw Object.assign(new Error(`${code}: operation not permitted, open '${path}'`), { code, errno: -1, syscall: 'open', path });
    return open(path, flags);
  }) as unknown as typeof open;
  return { openFile, calls };
}
const opts = (owner: string, openFile: typeof open, more: Record<string, unknown> = {}) => ({ dir, owner, waitMs: 5000, staleMs: 60_000, pollMs: 10, openFile, ...more });

describe('r233b: a lock file still being deleted', () => {
  it('1. EPERM once, then the create: the lock is taken and released', async () => {
    const { openFile, calls } = answering('EPERM', 1);
    const h = await exclusive('species-x', opts('chromium', openFile));
    expect(calls.n).toBe(2);
    expect(await readFile(join(dir, 'species-x.lock'), 'utf8')).toContain('"owner":"chromium"');
    await h.release();
    expect(await readdir(dir)).toEqual([]);
  });

  it('2. EBUSY twice, then the create: the same', async () => {
    const { openFile, calls } = answering('EBUSY', 2);
    const h = await exclusive('species-x', opts('webkit', openFile));
    expect(calls.n).toBe(3);
    await h.release();
    expect(await readdir(dir)).toEqual([]);
  });

  it('3. EPERM that never ends: the taker fails within its bound, naming the code and the lock', async () => {
    const { openFile, calls } = answering('EPERM', Infinity);
    const t = Date.now();
    await expect(exclusive('species-x', opts('firefox', openFile, { busyMs: 150 }))).rejects.toThrow(/^exclusive: firefox could not create the lock species-x: EPERM for 0\.\d s \(the file still being deleted/);
    const took = Date.now() - t;
    expect(took).toBeGreaterThanOrEqual(150);
    expect(took).toBeLessThan(2000);
    expect(calls.n).toBeGreaterThan(1); // looked again before failing
  });

  it('4. any other error is thrown at once, as before', async () => {
    const { openFile, calls } = answering('EACCES', Infinity);
    await expect(exclusive('species-x', opts('phone', openFile))).rejects.toThrow(/^EACCES/);
    expect(calls.n).toBe(1);
  });
});
