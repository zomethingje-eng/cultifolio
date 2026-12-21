/**
 * Round 350t, part 1: the PC's lease goes first come, first served (scripts/pc-lease.mjs).
 *
 * What it proves: a waiter writes a ticket beside the lease; only the oldest live ticket may take a free lease, so a
 * run that comes later waits behind it even when the lease is free at its first look; a holder that gives the lease
 * back and asks again goes behind the waiter, so long holds one after another cannot starve a short run; tickets of
 * gone pids, and tickets untouched for five minutes, are dropped; a waiter that takes the lease, or gives up, leaves no
 * ticket; a run under `run` (PC_LEASE_PID) takes no ticket; `who` lists the queue under the holder; and the take-over
 * of a dead holder still works from the head of the queue.
 *
 * On b1cd2a69: no queue. Tests 1, 3, 4 and 7 FAILED: the later run took the free lease at its first look, batch 2 took
 * the lease ahead of the waiter (starved), and the module exports no enqueue or queue. Tests 2, 5 and 6 passed there
 * and are kept: the head of the queue takes a free lease, a long wait is not dropped as stale, and a dead holder's
 * lease is still taken over.
 */
import { describe, it, expect } from 'vitest';
import { mkdtempSync, existsSync, readdirSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import * as lease from '../../scripts/pc-lease.mjs';

const dir = () => mkdtempSync(join(tmpdir(), 'r350ta-'));
const L = lease as unknown as Record<string, (...a: unknown[]) => any>;
const tickets = (path: string) => { try { return readdirSync(join(path, '..', 'cultifolio-pc-queue')); } catch { return []; } };

describe('the PC lease goes first come, first served (round 350t)', () => {
  it('1. a run that comes later waits behind an older ticket, though the lease is free', async () => {
    const path = join(dir(), 'lease.json');
    L.enqueue('a short run of session 1', { path, pid: 222, now: () => new Date(Date.now() - 1000) });
    const said: string[] = [];
    const c = await lease.take('a long loop of session 2', { path, pid: 333, alive: () => true, forMs: 0, say: (s: string) => said.push(s), sleep: async () => {} });
    expect(c.held).toBe(false);
    expect(existsSync(path)).toBe(false);
    expect(said.join('\n')).toContain('first come, first served');
    expect(said.join('\n')).toContain('1 ahead in the queue (first pid 222, a short run of session 1)');
    // It gave up: its own ticket is gone, the older one stays.
    expect(tickets(path)).toHaveLength(1);
  });

  it('2. the head of the queue takes the lease, and leaves no ticket', async () => {
    const path = join(dir(), 'lease.json');
    const b = await lease.take('the head', { path, pid: 222, alive: () => true, forMs: 0, sleep: async () => {} });
    expect(b.held).toBe(true);
    expect(lease.holder(path)?.pid).toBe(222);
    expect(tickets(path)).toHaveLength(0);
    expect(b.release()).toBe(true);
  });

  it('3. long holds one after another do not starve a waiter: a holder that asks again goes behind it', async () => {
    const path = join(dir(), 'lease.json');
    // A clock of its own, a millisecond on at each reading: a ticket is ordered by its millisecond, then its pid, and on
    // GitHub's runner both tickets were written within one (round 351's first gate, 21 December 2026), so the pid decided.
    let t = Date.now();
    const now = () => new Date(++t);
    const first = await lease.take('long batch 1', { path, now, pid: 111, alive: () => true, forMs: 0, sleep: async () => {} });
    expect(first.held).toBe(true);
    // The short run comes while batch 1 holds, and waits.
    let looks = 0;
    let second: Awaited<ReturnType<typeof lease.take>> | undefined;
    const short = lease.take('a short run', {
      path, now, pid: 222, alive: () => true, everyMs: 10_000,
      sleep: async () => {
        looks++;
        if (looks > 5) throw new Error('starved: batch 2 took the lease ahead of the waiter'); // a stub sleep never lets time pass
        if (looks === 1) {
          // Batch 1 ends and its session asks at once for batch 2, before the short run's next look.
          first.release();
          second = await lease.take('long batch 2', { path, now, pid: 111, alive: () => true, forMs: 0, sleep: async () => {} });
        }
      },
    });
    const s = await short;
    expect(second?.held).toBe(false);
    expect(s.held).toBe(true);
    expect(lease.holder(path)?.what).toBe('a short run');
    expect(tickets(path)).toHaveLength(0);
  });

  it('4. a ticket whose pid has gone, or untouched for five minutes, is dropped', () => {
    const path = join(dir(), 'lease.json');
    L.enqueue('a waiter that was stopped', { path, pid: 111 });
    const old = L.enqueue('a pid used again', { path, pid: 222 });
    L.enqueue('a live waiter', { path, pid: 333 });
    const past = new Date(Date.now() - (L.STALE_MS as unknown as number) - 60_000);
    utimesSync(old.file, past, past);
    const q = L.queue({ path, alive: (pid: number) => pid !== 111 });
    expect(q.map((x: { pid: number }) => x.pid)).toEqual([333]);
    expect(tickets(path)).toHaveLength(1);
  });

  it('5. a waiter touches its ticket at each look, so a long wait is not taken for a stale one', async () => {
    const path = join(dir(), 'lease.json');
    lease.tryTake('a long gate', { path, pid: 111, alive: () => true });
    let t = Date.now();
    let looks = 0;
    const b = await lease.take('a push', {
      path, pid: 222, alive: () => true, now: () => new Date(t), forMs: null,
      sleep: async () => {
        looks++;
        t += 4 * 60_000; // four minutes a look: twelve minutes in all, past STALE_MS were the ticket not touched
        if (looks === 3) lease.release(lease.holder(path)!, path);
      },
    });
    expect(b.held).toBe(true);
    expect(looks).toBe(3);
  });

  it('6. the head of the queue still takes over the lease of a holder that has gone', async () => {
    const path = join(dir(), 'lease.json');
    lease.tryTake('a run that was stopped', { path, pid: 111, alive: () => true });
    const said: string[] = [];
    const b = await lease.take('the next run', { path, pid: 222, alive: (pid: number) => pid !== 111, say: (s: string) => said.push(s), forMs: 0, sleep: async () => {} });
    expect(b.held).toBe(true);
    expect(said.join('\n')).toContain('taken over');
  });

  it('7. a run under `run` takes no ticket; `who` lists the queue under the holder', async () => {
    const path = join(dir(), 'lease.json');
    lease.tryTake('a push wrapped in run', { path, pid: 111, alive: () => true });
    const child = await lease.take('its hook', { path, pid: 333, alive: () => true, env: { PC_LEASE_PID: '111' }, forMs: 0, sleep: async () => {} });
    expect(child.held).toBe(true);
    expect(tickets(path)).toHaveLength(0);

    // `who`, in a temporary folder of its own: this test's own process holds, and itself waits in the queue.
    const tmp = dir();
    writeFileSync(join(tmp, 'cultifolio-pc-lease.json'), JSON.stringify({ pid: process.pid, what: 'a gate', cwd: 'C:\\g', since: new Date().toISOString() }));
    L.enqueue('a short run', { path: join(tmp, 'cultifolio-pc-lease.json'), pid: process.pid, cwd: 'C:\\s' });
    const env = { ...process.env, TEMP: tmp, TMP: tmp, TMPDIR: tmp };
    const who = spawnSync(process.execPath, ['scripts/pc-lease.mjs', 'who'], { encoding: 'utf8', env });
    expect(who.stdout).toContain(`held by pid ${process.pid}: a gate`);
    expect(who.stdout).toContain(`1. pid ${process.pid}: a short run, in C:\\s, waiting for`);
  });
});
