/**
 * Round 267 (the owner's decision of 14 December 2026): the gate on GitHub.
 * 1. The workflow keeps the owner's terms: a branch per round, never main; standard runners only; no secret; strict
 *    (--fail-on-flaky-tests); every engine and the files project, desktop and phone; a failed shard's results kept 7
 *    days and a passing shard's not at all; one job that passes only when every shard did.
 * 2. The deploy reads it: the newest run of gate.yml and of checks.yml on the very commit must have passed; a tree that
 *    differs from the commit where the build reads is refused; GitHub not answering deploys nothing; --pc-gate needs the
 *    app or launch tier's stamp on this very code.
 * 3. /about says what runs before a deploy as it now is (it said "Every browser test runs each night", a nightly round
 *    243 removed).
 * On 5cdbef7f: no gate.yml, no scripts/github-gate.mjs, the deploy read no gate, /about named a nightly: every test FAILED.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, writeFileSync, existsSync, mkdtempSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync, spawnSync } from 'node:child_process';
import { judge, drift, repoOf, gateOfHead, ghHeaders, GATES } from '../../scripts/github-gate.mjs';

const wf = existsSync('.github/workflows/gate.yml') ? readFileSync('.github/workflows/gate.yml', 'utf8') : '';
const SHA = 'a'.repeat(40);
const run = (path: string, o: Record<string, unknown> = {}) => ({ path, head_sha: SHA, status: 'completed', conclusion: 'success', created_at: '2026-12-15T01:00:00Z', html_url: 'https://github.com/x/y/actions/runs/1', ...o });

describe('r267a 1: the workflow keeps the owner\'s terms', () => {
  it('runs on a round\'s branch, never on main', () => {
    expect(wf).toMatch(/push:\s*\n\s*branches: \['round-\*'\]/);
    expect(wf).not.toMatch(/branches:[^\n]*\bmain\b/);
  });
  it('standard runners only, and no secret of any kind', () => {
    const runners = [...wf.matchAll(/runs-on:\s*(\S+)/g)].map((m) => m[1]);
    expect(runners.length).toBeGreaterThan(1);
    expect(new Set(runners)).toEqual(new Set(['ubuntu-latest']));
    // The strip's own word list (round 330c) names the words it removes; it is held to its task in r267a 4.
    expect(wf.replace(/# r330c-strip-begin[\s\S]*?# r330c-strip-end/, '')).not.toMatch(/secrets\.|GITHUB_TOKEN|\btoken\b/i);
    expect(wf).toMatch(/permissions:\s*\n\s*contents: read/);
  });
  it('strict, in every engine and the files project, sharded, each shard to the end', () => {
    expect(wf).toContain('--fail-on-flaky-tests');
    for (const p of ['chromium', 'phone', 'files', 'webkit', 'phone-webkit', 'firefox']) expect(wf).toMatch(new RegExp(`project: ${p},`));
    expect(wf).toContain('fail-fast: false');
    // Every shard of a project is listed, 1 to N, once.
    const rows = [...wf.matchAll(/project: ([\w-]+), [^}]*shard: (\d+), of: (\d+)/g)].map((m) => [m[1], +m[2], +m[3]] as const);
    const by = new Map<string, number[]>();
    for (const [p, s] of rows) by.set(p, [...(by.get(p) ?? []), s]);
    for (const [p, s, of] of rows) expect(by.get(p)!.slice().sort((a, b) => a - b), p).toEqual(Array.from({ length: of }, (_, i) => i + 1));
  });
  it('keeps a failed shard\'s results for 7 days, and nothing of a passing one', () => {
    const keep = /- name: Keep a failed shard's results[\s\S]*?(?=\n\s{2}\w|\n\s{6}- |$)/.exec(wf)?.[0] ?? '';
    expect(keep).toMatch(/if: failure\(\)/);
    expect(keep).toMatch(/retention-days: 7/);
    expect((wf.match(/upload-artifact/g) ?? []).length).toBe(1);
  });
  it('one job passes only when every shard did, and the PC\'s zone is kept', () => {
    expect(wf).toMatch(/gate:\s*\n\s*needs: shard\s*\n\s*if: always\(\)/);
    expect(wf).toMatch(/needs\.shard\.result }}" != "success"/);
    expect(wf).toContain('TZ: America/New_York');
  });  it('the heartbeat lives through a refused answer, and its count cannot end the step (round 330\'s proof, 18 December)', () => {
    // GitHub runs a step's script as `bash -eo pipefail`; a subshell keeps -e, so a curl refused before the server was up
    // (exit 7) ended the loop at its first beat and no line was written; an assignment from `wc` of the missing file then
    // ended the step itself in every shard (run 50293940215).
    const loop = /\(\s*\n\s*set \+e\s*\n\s*while kill -0 \$\$/.exec(wf);
    expect(loop, 'the heartbeat\'s subshell turns -e off before its loop').not.toBeNull();
    const counts = [...wf.matchAll(/\$\(wc -l < server-logs\/heartbeat\.log[^)]*\)/g)].map((m) => m[0]);
    expect(counts.length).toBeGreaterThan(0);
    for (const c of counts) expect(c, 'a missing heartbeat file is said, not an exit').toMatch(/2>\/dev\/null \|\| echo no\)$/);
  });
});

describe('r267a 4: what a failed shard keeps (round 330c, the completed proof read on 18 December)', () => {
  it('the heartbeat asks for a file the asset server holds', () => {
    // svelte.config.js serves static/app/ at the site's root; round 330 asked /app/favicon.svg and every answer was 404.
    expect(readFileSync('svelte.config.js', 'utf8')).toContain("files: { assets: 'static/app' }");
    const paths = [...wf.matchAll(/http:\/\/127\.0\.0\.1:\d+(\/[^\s)'"]+)/g)].map((m) => m[1]);
    expect(paths.length).toBeGreaterThanOrEqual(2);
    for (const p of paths) expect(existsSync(join('static/app', p)), `${p} under static/app`).toBe(true);
  });
  it('the config\'s now-reporter is named with the command line\'s reporters, which replace the config\'s', () => {
    expect(wf).toMatch(/--reporter=[^\s]*\.\/tests\/e2e\/helpers\/now-reporter\.ts/);
    expect(existsSync('tests/e2e/helpers/now-reporter.ts')).toBe(true);
  });
  it('every line naming a credential is dropped from the server\'s logs before the upload, and only the count is said: the step\'s own lines, run', () => {
    const block = /# r330c-strip-begin\n([\s\S]*?)\n\s*# r330c-strip-end/.exec(wf)?.[1];
    expect(block, 'the strip, marked in the suite step').toBeTruthy();
    const shell = block!.split('\n').map((l) => l.replace(/^ {10}/, '')).join('\n');
    // Git's own bash on Windows (never WSL's): from git --exec-path, .../mingw64/libexec/git-core -> .../bin/bash.exe.
    const bash = process.platform === 'win32' ? join(execFileSync('git', ['--exec-path'], { encoding: 'utf8' }).trim(), '../../../bin/bash.exe') : 'bash';
    const dir = mkdtempSync(join(tmpdir(), 'r267a-strip-'));
    try {
      mkdirSync(join(dir, 'server-logs'));
      const lines = ['--- 2026-12-18T13:53:19Z debug', 'Starting local server...', '"headers": { "X-R330-Proxy-Shared-Secret": "made-up" }', 'a TOKEN read', 'Authorization: Basic made-up', 'bearer made-up', 'Set-Cookie: made-up', 'api_key=made-up', 'API-Key: made-up', 'apikey made-up', '---', 'GET /favicon.svg 200'];
      const kept = ['--- 2026-12-18T13:53:19Z debug', 'Starting local server...', '---', 'GET /favicon.svg 200'];
      writeFileSync(join(dir, 'server-logs', 'wrangler-a.log'), lines.join('\n') + '\n');
      writeFileSync(join(dir, 'server-logs', 'wrangler-b.log'), 'nothing to drop\n');
      writeFileSync(join(dir, 'server-logs', 'heartbeat.log'), 'secret stays: not a wrangler log\n');
      const r = spawnSync(bash, ['--noprofile', '--norc', '-eo', 'pipefail', '-c', `${shell}\necho "dropped=$dropped"`], { cwd: dir, encoding: 'utf8' });
      expect(r.status, r.stderr).toBe(0);
      expect(r.stdout.trim()).toBe(`dropped=${lines.length - kept.length}`);
      expect(readFileSync(join(dir, 'server-logs', 'wrangler-a.log'), 'utf8')).toBe(kept.join('\n') + '\n');
      expect(readFileSync(join(dir, 'server-logs', 'wrangler-b.log'), 'utf8')).toBe('nothing to drop\n');
    } finally { rmSync(dir, { recursive: true, force: true }); }
    // the count goes into the notice, a number only
    expect(wf).toMatch(/kept="[^"\n]*, \$dropped dropped"/);
  });
});

describe('r267a 5: a failed shard uploads nothing of a passed test (round 330c, the owner\'s rule)', () => {
  it('the step\'s own lines, run on a made-up test-results, keep only the failed tries\' folders and failures-now.txt', () => {
    const block = /# r330c-narrow-begin\n([\s\S]*?)\n\s*# r330c-narrow-end/.exec(wf)?.[1];
    expect(block, 'the narrowing, marked').toBeTruthy();
    const shell = block!.split('\n').map((l) => l.replace(/^ {10}/, '')).join('\n');
    const bash = process.platform === 'win32' ? join(execFileSync('git', ['--exec-path'], { encoding: 'utf8' }).trim(), '../../../bin/bash.exe') : 'bash';
    const dir = mkdtempSync(join(tmpdir(), 'r267a-narrow-'));
    const put = (p: string) => { mkdirSync(join(dir, p, '..'), { recursive: true }); writeFileSync(join(dir, p), 'x'); };
    try {
      const kept = ['test-results/failures-now.txt', 'test-results/a-failed-chromium/error-context.md', 'test-results/a-failed-chromium-retry1/error-context.md',
        'test-results/b-webkit/trace.zip', 'test-results/b-webkit/r316-own-picture.png', 'test-results/c-shot/test-failed-1.png'];
      const gone = ['test-results/r291c-what-390-light.png', 'test-results/notice-r63u.txt', 'test-results/.last-run.json',
        'test-results/r316a-sheet-held-passed-chromium/r316-plant-page-wait-390.png', 'test-results/empty-passed/sub/deep.txt'];
      for (const p of [...kept, ...gone]) put(p);
      put('server-logs/heartbeat.log');
      const r = spawnSync(bash, ['--noprofile', '--norc', '-eo', 'pipefail', '-c', shell], { cwd: dir, encoding: 'utf8' });
      expect(r.status, r.stderr).toBe(0);
      for (const p of kept) expect(existsSync(join(dir, p)), `${p} kept`).toBe(true);
      for (const p of gone) expect(existsSync(join(dir, p)), `${p} gone`).toBe(false);
      expect(existsSync(join(dir, 'test-results/r316a-sheet-held-passed-chromium')), 'a passed test\'s folder').toBe(false);
      expect(existsSync(join(dir, 'server-logs/heartbeat.log'))).toBe(true);
      // with no test-results at all (a server that never started) it does not fail the step
      rmSync(join(dir, 'test-results'), { recursive: true });
      expect(spawnSync(bash, ['--noprofile', '--norc', '-eo', 'pipefail', '-c', shell], { cwd: dir, encoding: 'utf8' }).status).toBe(0);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
  it('it runs before the upload, after the measurements are read, and only on a failure', () => {
    const narrow = wf.indexOf('- name: Keep only what failed'), upload = wf.indexOf("- name: Keep a failed shard's results"), notices = wf.indexOf('- name: The measurements, where anyone can read them');
    expect(notices).toBeGreaterThan(0);
    expect(narrow).toBeGreaterThan(notices);
    expect(upload).toBeGreaterThan(narrow);
    expect(wf.slice(narrow, upload)).toContain('if: failure()');
  });
});

describe('r267a 2: the deploy reads the gate on the very commit', () => {
  it('both workflows passed: go ahead', () => {
    expect(GATES).toEqual(['.github/workflows/gate.yml', '.github/workflows/checks.yml']);
    expect(judge(GATES.map((p) => run(p)), SHA).ok).toBe(true);
  });
  it('one missing, running, failed or on another commit: no', () => {
    expect(judge([run(GATES[0])], SHA).ok).toBe(false);
    expect(judge([run(GATES[0]), run(GATES[1], { status: 'in_progress', conclusion: null })], SHA).ok).toBe(false);
    expect(judge([run(GATES[0], { conclusion: 'failure' }), run(GATES[1])], SHA).ok).toBe(false);
    expect(judge(GATES.map((p) => run(p, { head_sha: 'b'.repeat(40) })), SHA).ok).toBe(false);
  });
  it('the newest run decides: a pass after a failure passes, a failure after a pass does not', () => {
    const older = run(GATES[0], { conclusion: 'failure', created_at: '2026-12-15T00:00:00Z' });
    expect(judge([older, run(GATES[0]), run(GATES[1])], SHA).ok).toBe(true);
    const newer = run(GATES[0], { conclusion: 'failure', created_at: '2026-12-15T02:00:00Z' });
    expect(judge([run(GATES[0]), newer, run(GATES[1])], SHA).ok).toBe(false);
  });
  it('a tree that differs from the commit where the build reads is refused; wrangler.jsonc and the corpus are not code', () => {
    const git = (diff: string, others: string) => (args: string[]) => (args[0] === 'diff' ? diff : args[0] === 'ls-files' ? others : '');
    expect(drift(git('wrangler.jsonc\n', 'static/s/v3/index.json\nnotes.txt\n'))).toEqual([]);
    expect(drift(git('src/app.html\n', ''))).toEqual(['src/app.html']);
    expect(drift(git('', 'src/lib/new.ts\nstatic/robots2.txt\n'))).toEqual(['src/lib/new.ts', 'static/robots2.txt']);
  });
  it('the repository is read from origin; GitHub not answering deploys nothing', async () => {
    expect(repoOf('https://github.com/zomethingje-eng/cultifolio.git')).toBe('zomethingje-eng/cultifolio');
    expect(repoOf('git@github.com:zomethingje-eng/cultifolio.git')).toBe('zomethingje-eng/cultifolio');
    expect(repoOf('https://example.org/x/y.git')).toBeNull();
    const git = (args: string[]) => (args[0] === 'rev-parse' ? SHA : args[0] === 'remote' ? 'https://github.com/zomethingje-eng/cultifolio.git' : '');
    const down = await gateOfHead('.', { git, get: (async () => { throw new Error('ENOTFOUND'); }) as unknown as typeof fetch });
    expect(down.ok).toBe(false);
    const asked: string[] = [];
    const up = await gateOfHead('.', { git, get: (async (u: string, init: RequestInit) => { asked.push(u, JSON.stringify(init.headers)); return { ok: true, json: async () => ({ workflow_runs: GATES.map((p) => run(p)) }) }; }) as unknown as typeof fetch, env: {} });
    expect(up.ok).toBe(true);
    expect(asked[0]).toBe(`https://api.github.com/repos/zomethingje-eng/cultifolio/actions/runs?head_sha=${SHA}&per_page=100`);
    // A generic client name; no token where the shell holds none (GitHub's own runners: no secret in any workflow), no address of anyone's.
    expect(asked[1]).toContain('cultifolio-deploy');
    expect(asked[1]).not.toMatch(/authorization|@/i);
    // Round 286: where the shell holds the owner's read-only token it is sent, to api.github.com alone, and no line says it.
    const signed: string[] = [];
    const withToken = await gateOfHead('.', { git, get: (async (u: string, init: RequestInit) => { signed.push(u, JSON.stringify(init.headers)); return { ok: true, status: 200, json: async () => ({ workflow_runs: GATES.map((p) => run(p)) }) }; }) as unknown as typeof fetch, env: { GH_READ_TOKEN: 'not-a-real-token' } });
    expect(withToken.ok).toBe(true);
    expect(JSON.parse(signed[1]).authorization).toBe('Bearer not-a-real-token');
    expect(withToken.lines.join(' ')).not.toContain('not-a-real-token');
    expect(ghHeaders('https://example.com/x', { GH_READ_TOKEN: 'not-a-real-token' }).authorization).toBeUndefined();
    expect(ghHeaders('https://api.github.com.example.com/x', { GH_READ_TOKEN: 'not-a-real-token' }).authorization).toBeUndefined();
    // A token GitHub refuses (401) is read again unsigned, and the line says so without the token.
    const tries: string[] = [];
    const refused = await gateOfHead('.', { git, get: (async (_u: string, init: RequestInit) => { const h = init.headers as Record<string, string>; tries.push(h.authorization ? 'signed' : 'unsigned'); return h.authorization ? { ok: false, status: 401, json: async () => ({}) } : { ok: true, status: 200, json: async () => ({ workflow_runs: GATES.map((p) => run(p)) }) }; }) as unknown as typeof fetch, env: { GH_READ_TOKEN: 'not-a-real-token' } });
    expect(tries).toEqual(['signed', 'unsigned']);
    expect(refused.ok).toBe(true);
    expect(refused.lines[0]).toBe('GitHub refused the read token (401): read again unsigned');
    expect(refused.lines.join(' ')).not.toContain('not-a-real-token');
  });
  it('deploy.mjs, run, stops before the build: a gate it cannot read, and --pc-gate with no stamp', () => {
    // A scratch repository whose origin is not GitHub: the deploy must refuse at the gate and never reach the build.
    const dir = mkdtempSync(join(tmpdir(), 'r267a-'));
    try {
      mkdirSync(join(dir, 'scripts'));
      for (const f of ['deploy.mjs', 'deploy-stamp.mjs', 'deploy-versions.mjs', 'github-gate.mjs']) copyFileSync(join('scripts', f), join(dir, 'scripts', f));
      const git = (...a: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...a], { cwd: dir, encoding: 'utf8' });
      git('init', '-q'); git('add', '.'); git('commit', '-q', '-m', 'x'); git('remote', 'add', 'origin', 'https://example.org/x/y.git');
      const go = (...a: string[]) => spawnSync(process.execPath, ['scripts/deploy.mjs', ...a], { cwd: dir, encoding: 'utf8' });
      const plain = go();
      expect(plain.status).toBe(1);
      expect(plain.stdout).toContain('origin is not a GitHub repository');
      expect(plain.stdout).toContain('nothing deployed');
      expect(plain.stdout).not.toContain('deploy: the build (npm run build)');
      const pc = go('--pc-gate');
      expect(pc.status).toBe(1);
      expect(pc.stdout).toContain('--pc-gate needs a passing node scripts/predeploy.mjs --tier=app');
      expect(pc.stdout).not.toContain('deploy: the build (npm run build)');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('r267a 3: /about says what runs before a deploy', () => {
  const about = readFileSync('src/routes/about/+page.svelte', 'utf8');
  it('the gate on GitHub, strict, and no nightly', () => {
    expect(about).toContain("it must pass all of them on GitHub's machines");
    expect(about).toContain('A test that passes only on a second try fails it');
    expect(about).not.toMatch(/each night/);
  });
});
