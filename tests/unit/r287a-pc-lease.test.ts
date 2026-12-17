/**
 * Round 287: one heavy run on the PC at a time, by a lease (scripts/pc-lease.mjs), and the pre-push hook holds it.
 *
 * What it proves: a lease is taken only where none is held; a second run is told who holds it and waits, and takes it
 * when the first gives it back; a holder whose process has gone holds nothing and the line says its lease was taken
 * over; a run gives back only its own lease; a wait that runs out says held false and runs nothing; a command under
 * `run` that asks for the lease has it, and does not give its parent's back; `run` holds the
 * lease for exactly as long as its command runs and exits with the command's code; and the hook itself, run where the
 * PC is held, waits, refuses (never passes) the push it could not check, runs none of its checks, leaves the other
 * run's lease alone and ends its part of the log.
 *
 * On bc1867af: no lease. Two hooks started two seconds apart on 16 December (23:41 UTC), each having looked for the
 * other; a push at 23:19 was refused on two tests that ran out of time beside another session's build. Every test
 * here FAILED on the missing module.
 */
import { describe, it, expect } from 'vitest';
import { mkdtempSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { tryTake, take, release, holder, heldFor } from '../../scripts/pc-lease.mjs';

const dir = () => mkdtempSync(join(tmpdir(), 'r287a-'));

describe('the PC lease (round 287)', () => {
  it('1. is taken where none is held, and a second run is told who holds it', () => {
    const path = join(dir(), 'lease.json');
    const a = tryTake('the unit suite', { path, pid: 111, cwd: 'C:\\a', alive: () => true });
    expect(a.held).toBe(true);
    expect(holder(path)).toMatchObject({ pid: 111, what: 'the unit suite', cwd: 'C:\\a' });
    const b = tryTake('a build', { path, pid: 222, alive: () => true });
    expect(b.held).toBe(false);
    expect((b as { by: { pid: number } }).by.pid).toBe(111);
    expect(holder(path)?.pid).toBe(111);
  });

  it('2. a run gives back only its own lease', () => {
    const path = join(dir(), 'lease.json');
    const a = tryTake('one', { path, pid: 111, alive: () => true }) as { held: true; mine: { pid: number; since: string } };
    expect(release({ pid: 222, since: a.mine.since }, path)).toBe(false);
    expect(release({ pid: 111, since: '2020-01-01T00:00:00.000Z' }, path)).toBe(false);
    expect(existsSync(path)).toBe(true);
    expect(release(a.mine, path)).toBe(true);
    expect(existsSync(path)).toBe(false);
    expect(release(a.mine, path)).toBe(false);
  });

  it('3. a holder that has gone holds nothing: its lease is taken over and the line says so', async () => {
    const path = join(dir(), 'lease.json');
    tryTake('a suite that was stopped', { path, pid: 111, alive: () => true });
    const said: string[] = [];
    const b = await take('the next run', { path, pid: 222, alive: (pid: number) => pid !== 111, say: (s: string) => said.push(s), sleep: async () => {} });
    expect(b.held).toBe(true);
    expect(holder(path)?.pid).toBe(222);
    expect(said.join('\n')).toContain('pid 111, a suite that was stopped');
    expect(said.join('\n')).toContain('taken over');
  });

  it('4. a waiting run takes the lease when it is given back, having said whom it waited for, once', async () => {
    const path = join(dir(), 'lease.json');
    const a = tryTake('the pre-push checks of C:\\r271', { path, pid: 111, cwd: 'C:\\r271', alive: () => true }) as { held: true; mine: { pid: number; since: string } };
    const said: string[] = [];
    let looks = 0;
    const b = await take('the pre-push checks of C:\\r286', {
      path, pid: 222, alive: () => true, say: (s: string) => said.push(s), everyMs: 10_000,
      sleep: async () => { looks++; if (looks === 3) release(a.mine, path); },
    });
    expect(b.held).toBe(true);
    expect(looks).toBe(3);
    expect(holder(path)?.pid).toBe(222);
    expect(said).toHaveLength(1);
    expect(said[0]).toContain('held by pid 111 (the pre-push checks of C:\\r271, in C:\\r271');
    expect(b.release()).toBe(true);
    expect(existsSync(path)).toBe(false);
  });

  it('5. a wait that runs out says held false, names the holder and leaves the lease alone', async () => {
    const path = join(dir(), 'lease.json');
    tryTake('a gate', { path, pid: 111, alive: () => true });
    const b = await take('a push', { path, pid: 222, alive: () => true, forMs: 0, sleep: async () => {} });
    expect(b.held).toBe(false);
    expect((b as { by: { what: string } }).by.what).toBe('a gate');
    expect(b.release()).toBe(false);
    expect(holder(path)?.pid).toBe(111);
  });

  it("5b. under `run` the lease is already held: a hook that asks has it at once and leaves its parent's alone", async () => {
    const path = join(dir(), 'lease.json');
    tryTake('a push wrapped in run', { path, pid: 111, alive: () => true });
    const child = await take('the pre-push checks', { path, pid: 333, alive: () => true, env: { PC_LEASE_PID: '111' }, forMs: 0, sleep: async () => {} });
    expect(child.held).toBe(true);
    expect((child as { inherited?: boolean }).inherited).toBe(true);
    expect(child.release()).toBe(false);
    expect(holder(path)?.pid).toBe(111);
    // Another run's PC_LEASE_PID, or one whose holder has changed, inherits nothing.
    const other = await take('a stranger', { path, pid: 444, alive: () => true, env: { PC_LEASE_PID: '999' }, forMs: 0, sleep: async () => {} });
    expect(other.held).toBe(false);
  });

  it('6. a file half written is no holder and is not removed', () => {
    const path = join(dir(), 'lease.json');
    writeFileSync(path, '{"pid": 1');
    expect(holder(path)).toBeNull();
    expect(tryTake('a run', { path, pid: 222, alive: () => false }).held).toBe(false);
    expect(readFileSync(path, 'utf8')).toBe('{"pid": 1');
    expect(heldFor({ since: '2026-12-16T23:41:00.000Z' }, new Date('2026-12-16T23:41:42.000Z'))).toBe('42 s');
    expect(heldFor({ since: '2026-12-16T23:19:00.000Z' }, new Date('2026-12-16T23:41:00.000Z'))).toBe('22 min');
  });

  it("7. `run` holds the real lease while its command runs, gives it back, and exits with the command's code", () => {
    // The command reads the lease it runs under and prints the holder's `what`; then exits 7.
    const script = join(dir(), 'held.mjs');
    writeFileSync(script, "import { holder } from " + JSON.stringify(new URL('../../scripts/pc-lease.mjs', import.meta.url).href) + "; const h = holder(); console.log('HELD:' + (h ? h.what : 'none')); process.exit(7);\n");
    const tmp = dir(); // a temporary folder of this test's own, so the PC's real lease is neither read nor taken
    const r = spawnSync(process.execPath, ['scripts/pc-lease.mjs', 'run', 'r287a test 7', '--', process.execPath, script], { encoding: 'utf8', env: { ...process.env, TEMP: tmp, TMP: tmp, TMPDIR: tmp } });
    expect(r.stdout).toContain('HELD:r287a test 7');
    expect(r.status).toBe(7);
    expect(existsSync(join(tmp, 'cultifolio-pc-lease.json'))).toBe(false);
    const who = spawnSync(process.execPath, ['scripts/pc-lease.mjs', 'who'], { encoding: 'utf8', env: { ...process.env, TEMP: tmp, TMP: tmp, TMPDIR: tmp } });
    expect(who.stdout).toContain('no one holds the PC');
  });

  it('8. the hook, finding the PC held, waits, then refuses the push unchecked and ends its part of the log', () => {
    // The real hook, in a folder of its own (no corpus lock beside it) with a temporary folder of its own, where this
    // test's own process holds the lease. It may wait 0.01 minutes.
    const tmp = dir();
    const cwd = dir();
    const lease = join(tmp, 'cultifolio-pc-lease.json');
    writeFileSync(lease, JSON.stringify({ pid: process.pid, what: 'a browser run of another session', cwd: 'C:\\elsewhere', since: new Date().toISOString() }));
    const env: Record<string, string | undefined> = { ...process.env, TEMP: tmp, TMP: tmp, TMPDIR: tmp, PC_LEASE_WAIT_MIN: '0.01' };
    delete env.CULTIFOLIO_PUSH_UNCHECKED;
    delete env.PC_LEASE_PID;
    const r = spawnSync(process.execPath, [join(process.cwd(), 'scripts', 'pre-push.mjs')], { cwd, encoding: 'utf8', env });
    const out = `${r.stdout}${r.stderr}`;
    // Beside a gate on this PC the hook runs nothing and says so before it asks for the lease (r281 and the hook's own
    // rule); that way out is not this test's.
    if (out.includes('a gate is running on this PC')) return;
    expect(out).toContain(`the PC is held by pid ${process.pid} (a browser run of another session`);
    expect(out).toContain('push refused: the PC was still held');
    expect(out).toContain('nothing was checked');
    expect(out).not.toContain('svelte-check');
    expect(r.status).toBe(1);
    // The other run's lease is as it was, and the hook's part of the log has its end.
    expect(holder(lease)?.pid).toBe(process.pid);
    const log = readFileSync(join(tmp, 'cultifolio-pre-push.log'), 'utf8');
    expect(log.trimEnd().split('\n').pop()).toMatch(/^=== end \S+ .*: refused$/);
  }, 60_000);
});
