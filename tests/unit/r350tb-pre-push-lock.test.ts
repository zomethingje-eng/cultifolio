/**
 * Round 350t, part 2: the pre-push hook refuses a push while corpus-step.lock is held (scripts/pre-push.mjs).
 *
 * What it proves: run where corpus-step.lock is held, the hook exits 1 with a line that says why and to push after the
 * lock clears, names PUSH_UNDER_LOCK=1, runs none of its checks, takes no lease and ends its part of the log; with
 * PUSH_UNDER_LOCK=1 it lets the push go unchecked (exit 0) and its line names the variable.
 *
 * On b1cd2a69: test 1 FAILED. The hook printed "corpus-step.lock is held: nothing run" and exited 0, so the push went up
 * with none of its checks run. Test 2 FAILED too: its line did not name PUSH_UNDER_LOCK.
 */
import { describe, it, expect } from 'vitest';
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const dir = () => mkdtempSync(join(tmpdir(), 'r350tb-'));

/** The real hook, in a folder holding a corpus lock, with a temporary folder of its own (no real lease or log touched). */
function hook(extra: Record<string, string>) {
  const tmp = dir();
  const cwd = dir();
  writeFileSync(join(cwd, 'corpus-step.lock'), JSON.stringify({ pid: process.pid, step: 'a daily run' }));
  const env: Record<string, string | undefined> = { ...process.env, TEMP: tmp, TMP: tmp, TMPDIR: tmp, ...extra };
  delete env.CULTIFOLIO_PUSH_UNCHECKED;
  delete env.PC_LEASE_PID;
  if (!('PUSH_UNDER_LOCK' in extra)) delete env.PUSH_UNDER_LOCK;
  const r = spawnSync(process.execPath, [join(process.cwd(), 'scripts', 'pre-push.mjs')], { cwd, encoding: 'utf8', env });
  return { r, out: `${r.stdout}${r.stderr}`, tmp };
}

describe('the pre-push hook under corpus-step.lock (round 350t)', () => {
  it('1. refuses the push, says why and how, and runs nothing', () => {
    const { r, out, tmp } = hook({});
    // Beside a gate on this PC the hook runs nothing and says so before it looks for the lock; that way out is not this test's.
    if (out.includes('a gate is running on this PC')) return;
    expect(r.status).toBe(1);
    expect(out).toContain('push refused: corpus-step.lock is held');
    expect(out).toContain('Push again after the lock clears');
    expect(out).toContain('PUSH_UNDER_LOCK=1');
    expect(out).not.toContain('svelte-check');
    expect(existsSync(join(tmp, 'cultifolio-pc-lease.json'))).toBe(false);
    const log = readFileSync(join(tmp, 'cultifolio-pre-push.log'), 'utf8');
    expect(log.trimEnd().split('\n').pop()).toMatch(/^=== end \S+ .*: refused$/);
  }, 60_000);

  it('2. with PUSH_UNDER_LOCK=1 lets the push go unchecked, and names the variable', () => {
    const { r, out } = hook({ PUSH_UNDER_LOCK: '1' });
    if (out.includes('a gate is running on this PC')) return;
    expect(r.status).toBe(0);
    expect(out).toContain('corpus-step.lock is held: nothing run (PUSH_UNDER_LOCK=1)');
    expect(out).not.toContain('svelte-check');
  }, 60_000);
});
