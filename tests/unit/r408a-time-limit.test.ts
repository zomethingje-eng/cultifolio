/**
 * Round 408: a check before a push ends at its time limit (scripts/run-limited.mjs, used by scripts/pre-push.mjs).
 *
 * What it proves: a command whose own child never ends is stopped at the limit with that child, which is named; a run cut
 * short has no status, so it is never read as a pass; a command that ends in time is given back as it ended.
 *
 * On 9c0fe1ce: FAILED (no such module). The hook ran its checks with no limit; on 25 December 2026 a program that hung as
 * it closed held a push for 46 minutes.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { runLimited } from '../../scripts/run-limited.mjs';

const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };

describe('r408a: a run with a time limit', () => {
  it('stops the command and what it started, and names what was still running', async () => {
    const inner = "setInterval(()=>{},1000)/*r408a-hung*/";
    const outer = `const c=require('node:child_process').spawn(process.execPath,['-e',${JSON.stringify(inner)}],{stdio:'inherit'});console.log('child '+c.pid);setInterval(()=>{},1000)`;
    const r = await runLimited(process.execPath, ['-e', outer], { limitMs: 2_500 });
    expect(r.status).toBeNull();
    expect(r.cut?.some((l: string) => l.includes('r408a-hung'))).toBe(true);
    const pid = Number(/child (\d+)/.exec(r.out)?.[1]);
    expect(pid).toBeGreaterThan(0);
    for (let i = 0; i < 50 && alive(pid); i++) await new Promise((d) => setTimeout(d, 100));
    expect(alive(pid)).toBe(false);
  }, 60_000);

  it('gives back a command that ends in time, with its status and all it printed', async () => {
    const ok = await runLimited(process.execPath, ['-e', "console.log('out');console.error('err')"], { limitMs: 30_000 });
    expect(ok).toMatchObject({ status: 0, cut: null });
    expect(ok.out).toContain('out');
    expect(ok.out).toContain('err');
    expect(await runLimited(process.execPath, ['-e', 'process.exit(3)'], { limitMs: 30_000 })).toMatchObject({ status: 3, cut: null });
  }, 60_000);

  it('is what the hook runs its checks with', () => {
    const src = readFileSync('scripts/pre-push.mjs', 'utf8');
    expect(src.match(/!await run\('/g)).toHaveLength(3);
    expect(src).toContain('limitMs: maxMin * 60_000');
  });
});
