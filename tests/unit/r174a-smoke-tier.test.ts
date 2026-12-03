/**
 * Round 174 (the review hand-off's 79a; docs/REVIEW-ROUND-174.md): a safety net that does not depend on one PC, first part.
 *
 * - The smoke tier: every line of tests/e2e/smoke-tier.txt starts the title of at least one test, the filter Playwright is
 *   given picks no test whose title does not start with a line, and the list holds the hand-off's paths (add a plant,
 *   restore a backup, sync two devices, a species page offline, post a report, round 63's corpus read through its files).
 * - `--tier=smoke` is the gate only in every engine: its scope, its last line, its stamp (svelte-check and the unit tests).
 * - The live check fails with its own line when the site does not answer (it crashed with a stack), and the hourly
 *   workflow runs it, twice before it fails; the checks run on every push; the whole suite every night, blocking nothing.
 * - The deploy says the last night's result first.
 *
 * On 57331f5: FAILED (no smoke tier, no list, no workflows; the live check against a closed port ended in an uncaught
 * TypeError, not "live-check FAILED").
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { readSmoke, smokeGrep, smokeLines } from '../../scripts/smoke-tier.mjs';
import { runScope, closingLine } from '../../scripts/predeploy-scope.mjs';
import { stampFor, deploySteps } from '../../scripts/deploy-stamp.mjs';
import { nightlyWords, repoOf } from '../../scripts/nightly-note.mjs';

const E2E = 'tests/e2e';
/** Every test title in the specs, as written: a template's text up to its first `${`. */
const titles = readdirSync(E2E).filter((f) => f.endsWith('.spec.ts')).flatMap((f) => {
  const src = readFileSync(join(E2E, f), 'utf8');
  return [...src.matchAll(/\btest(?:\.(?:only|skip|fixme|fail))?\(\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`([^`]*)`)/g)].map((m) => ({
    file: f,
    title: (m[1] ?? m[2] ?? m[3].split('${')[0]).replace(/\\(.)/g, '$1')
  }));
});
const lines = readSmoke('.');

describe('the smoke tier\'s list', () => {
  it('reads the specs (the reader works)', () => expect(titles.length).toBeGreaterThan(800));
  it('every line starts the title of at least one test', () => {
    expect(lines.length).toBeGreaterThanOrEqual(20);
    expect(lines.filter((l) => !titles.some((t) => t.title.startsWith(l)))).toEqual([]);
  });
  it('the filter picks no test whose title does not start with a line', () => {
    const re = new RegExp(smokeGrep(lines));
    const stray = titles.filter((t) => re.test(` ${t.title}`) && !lines.some((l) => t.title.startsWith(l)));
    expect(stray.map((t) => `${t.file}: ${t.title}`)).toEqual([]);
  });
  it('holds the paths the hand-off names', () => {
    const picked = titles.filter((t) => lines.some((l) => t.title.startsWith(l))).map((t) => `${t.file} ${t.title}`);
    for (const path of [/add a plant/, /backup: export a zip, wipe the device, restore it/, /round-eighty backup restores/, /sync: two devices/, /species page read by a link inside the app opens/, /r172b-post-end-to-end\.spec\.ts r172b 2/, /Write from memory/])
      expect(picked.some((p) => path.test(p)), String(path)).toBe(true);
  });
  it('notes and blank lines are not tests; the filter escapes what it is given', () => {
    expect(smokeLines('# a note\n\nadd a plant\r\n  r60 1: x  \n')).toEqual(['add a plant', 'r60 1: x']);
    const re = new RegExp(smokeGrep(['a "b" (c) [d]?']));
    expect(re.test('chromium x.spec.ts a "b" (c) [d]? more')).toBe(true);
    expect(re.test('chromium x.spec.ts a "b" c [d]? more')).toBe(false);
    expect(() => smokeGrep([])).toThrow(/names no test/);
  });
});

describe('--tier=smoke', () => {
  it('is the gate in every engine only, and says the deploy may go ahead', () => {
    expect(runScope({ engines: ['webkit', 'firefox'], smoke: true }).scope).toBe('smoke');
    expect(runScope({ engines: [], smoke: true }).scope).toBe('part');
    expect(runScope({ engines: ['webkit', 'firefox'], smoke: true, extra: ['-g', 'x'] }).scope).toBe('part');
    expect(closingLine(0, { scope: 'smoke', what: '' })).toMatch(/svelte-check, the unit tests and every smoke tier test passed first time in every engine; the deploy may go ahead/);
    expect(closingLine(1, { scope: 'smoke', what: '' })).toMatch(/do not deploy/);
  });
  it('stamps svelte-check and the unit tests, so the deploy leaves both out for that code', () => {
    const s = stampFor({ tier: 'smoke', status: 0, scope: 'smoke', markBefore: 'm', markAfter: 'm' });
    expect(s.stamp).toMatchObject({ mark: 'm', unit: true, check: true, tier: 'smoke' });
    expect(deploySteps({ ...s.stamp!, at: 'now' }, 'm')).toMatchObject({ check: false, unit: false });
    expect(stampFor({ tier: 'smoke', status: 0, scope: 'part', markBefore: 'm', markAfter: 'm' }).stamp).toBeNull();
  });
});

describe('away from the PC', () => {
  const wf = (n: string) => readFileSync(join('.github/workflows', n), 'utf8');
  it('the live check runs every hour from GitHub, and again two minutes after a failure before it fails', () => {
    const y = wf('live-check.yml');
    expect(y).toMatch(/cron: '17 \* \* \* \*'/);
    expect(y.match(/node scripts\/live-check\.mjs "\$ORIGIN"/g)).toHaveLength(2);
    expect(y).toMatch(/sleep 120/);
    expect(y).toMatch(/workflow_dispatch/);
    expect(y).not.toMatch(/@[a-z0-9-]+\.[a-z]{2,}/i); // no address of anyone's
  });
  it('the type check and the unit tests run on every push; the whole suite every night', () => {
    const c = wf('checks.yml');
    expect(c).toMatch(/on:\n {2}push:\n {2}pull_request:/);
    expect(c).toMatch(/run: npm run check -- --threshold error/);
    expect(c).toMatch(/run: npm test/);
    expect(c).toMatch(/libarchive-tools/);
    const n = wf('nightly.yml');
    expect(n).toMatch(/schedule:/);
    expect(n).toMatch(/node scripts\/predeploy\.mjs --tier=app/);
  });
  it('the live check fails with its own line when the site does not answer', async () => {
    // A port this machine just held and let go: nothing answers on it.
    const port = await new Promise<number>((done) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = (s.address() as { port: number }).port; s.close(() => done(p)); }); });
    const r = spawnSync(process.execPath, ['scripts/live-check.mjs', `http://127.0.0.1:${port}`], { encoding: 'utf8', env: { ...process.env, LIVE_CHECK_BUILD: 'x' }, timeout: 60_000 });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain(`live-check FAILED: http://127.0.0.1:${port} did not answer (ECONNREFUSED`);
    expect(r.stderr).not.toMatch(/triggerUncaughtException/);
  });
});

describe('the deploy reads the last night first', () => {
  const run = (o: object) => ({ workflow_runs: [{ status: 'completed', conclusion: 'success', created_at: '2026-12-04T06:30:12Z', head_sha: 'abcdef1234', html_url: 'https://github.com/o/r/actions/runs/1', ...o }] });
  it('says a pass, a failure with its address, a run in progress, and none', () => {
    expect(nightlyWords(run({}))).toBe('nightly: the whole suite passed in every engine (2026-12-04 06:30 UTC, abcdef1)');
    expect(nightlyWords(run({ conclusion: 'failure' }))).toMatch(/^nightly: WARNING the whole suite did not pass \(failure; .*https:\/\/github\.com\/o\/r\/actions\/runs\/1$/);
    expect(nightlyWords(run({ status: 'in_progress', conclusion: null }))).toMatch(/is running/);
    expect(nightlyWords({ workflow_runs: [] })).toMatch(/no run of the whole suite yet/);
    expect(nightlyWords(null)).toMatch(/no run of the whole suite yet/);
  });
  it('finds the repository from either form of remote', () => {
    expect(repoOf('https://github.com/o/r.git\n')).toBe('o/r');
    expect(repoOf('git@github.com:o/r.git')).toBe('o/r');
    expect(repoOf('https://example.com/x')).toBeNull();
  });
});
